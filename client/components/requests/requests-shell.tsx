"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Clock3,
  LoaderCircle,
  UserCheck,
  X,
} from "lucide-react";

import { AppNavigation } from "@/components/layout/app-navigation";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { io, Socket } from "socket.io-client";

type RequestStatus = "PENDING" | "ACCEPTED" | "REJECTED";

type RequestUser = {
  _id: string;
  name: string;
  email: string;
  avatar: string;
};

type ConnectionRequest = {
  _id: string;
  senderId: RequestUser;
  receiverId: RequestUser;
  status: RequestStatus;
  createdAt: string;
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
};

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error && "response" in error) {
    const response = error.response as {
      data?: { message?: string };
    };

    return response.data?.message ?? "Something went wrong. Please try again.";
  }

  return "Something went wrong. Please try again.";
}

export function RequestsShell() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.initialized);

  const [incoming, setIncoming] = useState<ConnectionRequest[]>([]);
  const [outgoing, setOutgoing] = useState<ConnectionRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialized) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    async function loadRequests() {
      try {
        const [incomingResponse, outgoingResponse] = await Promise.all([
          api.get<ApiResponse<ConnectionRequest[]>>("/requests/incoming"),
          api.get<ApiResponse<ConnectionRequest[]>>("/requests/outgoing"),
        ]);

        setIncoming(incomingResponse.data.data);
        setOutgoing(outgoingResponse.data.data);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setIsLoading(false);
      }
    }

    void loadRequests();
  }, [initialized, router, user]);

useEffect(() => {
  if (!initialized || !user) return;

  let socket: Socket | null = null;
  let cancelled = false;

  async function connectSocket() {
    try {
      const response = await api.get<ApiResponse<{ token: string }>>(
        "/auth/socket-token"
      );

      if (cancelled) return;

      socket = io("https://spinx-server.onrender.com", {
        auth: {
          token: response.data.data.token,
        },
        withCredentials: true,
      });

      function handleNewRequest(request: ConnectionRequest) {
        setIncoming((current) => {
          if (current.some((item) => item._id === request._id)) {
            return current.map((item) =>
              item._id === request._id ? request : item
            );
          }

          return [request, ...current];
        });
      }

      function handleRequestAccepted(request: {
        _id: string;
        status: RequestStatus;
      }) {
        setOutgoing((current) =>
          current.map((item) =>
            item._id === request._id
              ? { ...item, status: request.status }
              : item
          )
        );
      }

      socket.on("request-received", handleNewRequest);
      socket.on("request-accepted", handleRequestAccepted);

      socket.on("connect_error", (error) => {
        console.error("Socket connection failed:", error.message);
      });
    } catch (error) {
      console.error("Socket authentication failed:", error);
    }
  }

  void connectSocket();

  return () => {
    cancelled = true;
    socket?.disconnect();
  };
}, [initialized, user]);

  async function handleRequestAction(
    requestId: string,
    action: "accept" | "reject"
  ) {
    setError(null);
    setActionId(requestId);

    try {
      const response = await api.post<ApiResponse<ConnectionRequest>>(
        `/requests/${action}/${requestId}`
      );

      setIncoming((current) =>
        current.map((request) =>
          request._id === requestId ? response.data.data : request
        )
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setActionId(null);
    }
  }

  if (!initialized || !user || isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
        <LoaderCircle className="size-6 animate-spin" />
      </main>
    );
  }

  const pendingIncoming = incoming.filter(
    (request) => request.status === "PENDING"
  );

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <AppNavigation />
        <header className="border-b border-white/10 pb-6">
          <button
            className="mb-4 flex items-center gap-2 text-sm text-sky-300 hover:text-sky-100"
            type="button"
            onClick={() => router.push("/dashboard")}
          >
            <ArrowLeft className="size-4" />
            Back to dashboard
          </button>

          {/* <p className="text-sm uppercase tracking-[0.24em] text-sky-300">
            SPINX
          </p> */}

          <h1 className="mt-2 text-3xl font-semibold">
            Connection requests
          </h1>

          <p className="mt-1 text-slate-400">
            Review people who want to connect and track your requests.
          </p>
        </header>

        {error ? (
          <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
            {error}
          </p>
        ) : null}

        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <UserCheck className="size-5 text-sky-300" />
            <h2 className="text-xl font-semibold">Incoming</h2>

            {pendingIncoming.length ? (
              <Badge>{pendingIncoming.length}</Badge>
            ) : null}
          </div>

          {incoming.length === 0 ? (
            <Card className="border border-white/10 bg-white/5 text-slate-100">
              <CardContent className="py-8 text-sm text-slate-400">
                No incoming connection requests yet.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {incoming.map((request) => {
                const isPending = request.status === "PENDING";
                const isActing = actionId === request._id;

                return (
                  <Card
                    key={request._id}
                    className="border border-white/10 bg-white/5 text-slate-100"
                  >
                    <CardHeader>
                      <CardTitle>{request.senderId.name}</CardTitle>

                      <CardDescription>
                        {request.senderId.email}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <RequestStatusBadge status={request.status} />

                      {isPending ? (
                        <div className="flex gap-3">
                          <Button
                            className="flex-1"
                            disabled={isActing}
                            type="button"
                            onClick={() =>
                              void handleRequestAction(request._id, "accept")
                            }
                          >
                            {isActing ? (
                              <LoaderCircle className="size-4 animate-spin" />
                            ) : (
                              <Check className="size-4" />
                            )}
                            Accept
                          </Button>

                          <Button
                            className="flex-1"
                            variant="outline"
                            disabled={isActing}
                            type="button"
                            onClick={() =>
                              void handleRequestAction(request._id, "reject")
                            }
                          >
                            <X className="size-4" />
                            Reject
                          </Button>
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <Clock3 className="size-5 text-sky-300" />
            <h2 className="text-xl font-semibold">Sent</h2>
          </div>

          {outgoing.length === 0 ? (
            <Card className="border border-white/10 bg-white/5 text-slate-100">
              <CardContent className="py-8 text-sm text-slate-400">
                You have not sent any connection requests.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {outgoing.map((request) => (
                <Card
                  key={request._id}
                  className="border border-white/10 bg-white/5 text-slate-100"
                >
                  <CardHeader>
                    <CardTitle>{request.receiverId.name}</CardTitle>

                    <CardDescription>
                      {request.receiverId.email}
                    </CardDescription>
                  </CardHeader>

                  <CardContent>
                    <RequestStatusBadge status={request.status} />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function RequestStatusBadge({ status }: { status: RequestStatus }) {
  if (status === "ACCEPTED") {
    return (
      <Badge className="bg-emerald-400/15 text-emerald-200 hover:bg-emerald-400/15">
        Connected
      </Badge>
    );
  }

  if (status === "REJECTED") {
    return (
      <Badge className="bg-rose-400/15 text-rose-200 hover:bg-rose-400/15">
        Declined
      </Badge>
    );
  }

  return (
    <Badge className="bg-amber-400/15 text-amber-200 hover:bg-amber-400/15">
      Pending
    </Badge>
  );
}