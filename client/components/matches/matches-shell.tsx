"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  LoaderCircle,
  Send,
  Sparkles,
  Users,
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
import { io } from "socket.io-client";

type MatchUser = {
  _id: string;
  name: string;
  email: string;
  avatar: string;
  headline: string;
  bio: string;
  skills: string[];
};

type Match = {
  user: MatchUser;
  score: number;
  commonSkills: string[];
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
};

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
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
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

export function MatchesShell() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.initialized);

  const [matches, setMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const [sentRequests, setSentRequests] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialized) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    async function loadMatches() {
      try {
        // const response = await api.get<ApiResponse<Match[]>>("/matches");
        // setMatches(response.data.data);
        const [matchesResponse, requestsResponse] = await Promise.all([
          api.get<ApiResponse<Match[]>>("/matches"),
          api.get<ApiResponse<ConnectionRequest[]>>("/requests/outgoing"),
        ]);

        setMatches(matchesResponse.data.data);

        setSentRequests(
          requestsResponse.data.data
            .filter((request) => request.status === "PENDING")
            .map((request) => request.receiverId._id)
        );
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setIsLoading(false);
      }
    }

    void loadMatches();
  }, [initialized, router, user]);

  useEffect(() => {
    if (!initialized || !user) return;

    const serverUrl = (
      process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
    ).replace(/\/api$/, "");

    const socket = io(serverUrl, {
      withCredentials: true,
    });

    function handleRequestAccepted(request: {
      _id: string;
      senderId: string;
      receiverId: string;
      status: string;
    }) {
      const otherUserId =
        request.senderId === user?._id
          ? request.receiverId
          : request.senderId;

      setMatches((current) =>
        current.filter((match) => match.user._id !== otherUserId)
      );

      setSentRequests((current) =>
        current.filter((id) => id !== otherUserId)
      );
    }

    socket.on("request-accepted", handleRequestAccepted);

    return () => {
      socket.off("request-accepted", handleRequestAccepted);
      socket.disconnect();
    };
  }, [initialized, user]);

  async function handleSendRequest(receiverId: string) {
    setError(null);
    setSendingTo(receiverId);

    try {
      await api.post(`/requests/${receiverId}`);

      setSentRequests((current) => [...current, receiverId]);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSendingTo(null);
    }
  }

  if (!initialized || !user || isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
        <LoaderCircle className="size-6 animate-spin" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <AppNavigation />
        <header className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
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
              Developer matches
            </h1>

            <p className="mt-1 text-slate-400">
              People whose technical experience overlaps with yours.
            </p>
          </div>

          <Users className="size-10 text-sky-300" />
        </header>

        {error ? (
          <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
            {error}
          </p>
        ) : null}

        {matches.length === 0 ? (
          <Card className="border border-white/10 bg-white/5 text-slate-100">
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <Sparkles className="size-8 text-sky-300" />

              <h2 className="text-lg font-semibold">No matches yet</h2>

              <p className="max-w-md text-sm text-slate-400">
                Upload your resume first. Matches appear when other developers
                share skills with you.
              </p>

              <Button type="button" onClick={() => router.push("/dashboard")}>
                Complete profile
              </Button>
            </CardContent>
          </Card>
        ) : (
          <section className="grid gap-5 md:grid-cols-2">
            {matches.map((match) => {
              const developer = match.user;
              const requestSent = sentRequests.includes(developer._id);
              const isSending = sendingTo === developer._id;

              return (
                <Card
                  key={developer._id}
                  className="border border-white/10 bg-white/5 text-slate-100"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <CardTitle>{developer.name}</CardTitle>

                        <CardDescription>
                          {developer.headline || developer.email}
                        </CardDescription>
                      </div>

                      <div className="rounded-full bg-sky-300/15 px-3 py-1 text-sm font-semibold text-sky-200">
                        {match.score}% match
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-5">
                    {developer.bio ? (
                      <p className="text-sm leading-6 text-slate-300">
                        {developer.bio}
                      </p>
                    ) : null}

                    <div className="space-y-2">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Shared skills
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {match.commonSkills.map((skill) => (
                          <Badge key={skill}>{skill}</Badge>
                        ))}
                      </div>
                    </div>

                    <Button
                      className="w-full"
                      disabled={isSending || requestSent}
                      type="button"
                      onClick={() => void handleSendRequest(developer._id)}
                    >
                      {isSending ? (
                        <LoaderCircle className="size-4 animate-spin" />
                      ) : (
                        <Send className="size-4" />
                      )}

                      {requestSent ? "Request sent" : "Connect"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}