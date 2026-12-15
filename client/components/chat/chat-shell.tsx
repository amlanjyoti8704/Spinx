"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";
import {
  ArrowLeft,
  LoaderCircle,
  MessageCircle,
  Send,
} from "lucide-react";

import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppNavigation } from "@/components/layout/app-navigation";

type ChatUser = {
  _id: string;
  name: string;
  avatar: string;
};

type Conversation = {
  _id: string;
  participants: ChatUser[];
  lastMessage: string;
  lastMessageAt?: string;
};

type Message = {
  _id: string;
  conversationId: string;
  senderId: string;
  text: string;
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

export function ChatShell() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.initialized);

  const [socket, setSocket] = useState<Socket | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewProfile, setPreviewProfile] = useState<any>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  const selectedConversation = useMemo(
    () =>
      conversations.find(
        (conversation) => conversation._id === selectedConversationId
      ) ?? null,
    [conversations, selectedConversationId]
  );

  const otherParticipant = selectedConversation?.participants.find(
    (participant) => participant._id !== user?._id
  );

  function addMessage(nextMessage: Message) {
    setMessages((current) => {
      const alreadyExists = current.some(
        (message) => message._id === nextMessage._id
      );

      return alreadyExists ? current : [...current, nextMessage];
    });
  }

  async function handleProfileClick() {
    if (!otherParticipant?._id) return;

    setIsLoadingProfile(true);
    setPreviewProfile(null);

    try {
      const response = await api.get<ApiResponse<any>>(
        `/profile/${otherParticipant._id}`
      );

      setPreviewProfile(response.data.data);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setIsLoadingProfile(false);
    }
  }

  useEffect(() => {
    if (!initialized) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    const socketUrl=process.env.NEXT_PUBLIC_SOCKETE_URL??(process.env.NODE_ENV==="development"?"http://localhost:5000":"https://spinx-server.onrender.com");

    const nextSocket = io(socketUrl, {
      withCredentials: true,
      auth: (callback) => {
        api
          .get<ApiResponse<{ token: string }>>("/auth/socket-token")
          .then((response) => {
            callback({ token: response.data.data.token });
          })
          .catch((error) => {
            console.error("Socket token failed:", error);
            callback({});
          });
      },
    });

    setSocket(nextSocket);

    nextSocket.on("connect_error", (error) => {
      console.error("Socket connection failed:", error.message);
    });

    return () => {
      nextSocket.disconnect();
      setSocket(null);
    };
  }, [initialized, router, user]);

  useEffect(() => {
    if (!initialized || !user) return;

    async function loadConversations() {
      try {
        const response = await api.get<ApiResponse<Conversation[]>>("/chat");

        setConversations(response.data.data);

        if (response.data.data.length > 0) {
          setSelectedConversationId(response.data.data[0]._id);
        }
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setIsLoading(false);
      }
    }

    void loadConversations();
  }, [initialized, user]);

  useEffect(() => {
    if (!selectedConversationId || !socket) return;

    socket.emit("join-conversation", selectedConversationId);

    function handleNewMessage(message: Message) {
      if (message.conversationId === selectedConversationId) {
        addMessage(message);
      }
    }

    socket.on("new-message", handleNewMessage);

    async function loadMessages() {
      setIsLoadingMessages(true);
      setError(null);

      try {
        const response = await api.get<ApiResponse<Message[]>>(
          `/chat/${selectedConversationId}/messages`
        );

        setMessages(response.data.data);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setIsLoadingMessages(false);
      }
    }

    void loadMessages();

    return () => {
      socket.emit("leave-conversation", selectedConversationId);
      socket.off("new-message", handleNewMessage);
    };
  }, [selectedConversationId, socket]);

  useEffect(() => {
    if (!socket) return;

    function handleSocketError(message: string) {
        setError(message);
    }

    socket.on("socket-error", handleSocketError);

    return () => {
        socket.off("socket-error", handleSocketError);
    };
    }, [socket]);

  async function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = draft.trim();

    if (!text || !selectedConversationId) return;

    setError(null);
    setIsSending(true);

    try {
      const response = await api.post<ApiResponse<Message>>(
        `/chat/${selectedConversationId}/messages`,
        { text }
      );

      addMessage(response.data.data);
      setDraft("");

      setConversations((current) =>
        current.map((conversation) =>
          conversation._id === selectedConversationId
            ? {
                ...conversation,
                lastMessage: response.data.data.text,
                lastMessageAt: response.data.data.createdAt,
              }
            : conversation
        )
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSending(false);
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
      <div className="mx-auto max-w-6xl">
        <AppNavigation />
        <header className="mb-6 border-b border-white/10 pb-6">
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

          <h1 className="mt-2 text-3xl font-semibold">Messages</h1>
        </header>

        {error ? (
          <p className="mb-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
            {error}
          </p>
        ) : null}

        {conversations.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/5 px-6 py-12 text-center">
            <MessageCircle className="mx-auto mb-3 size-8 text-sky-300" />

            <h2 className="text-lg font-semibold">No conversations yet</h2>

            <p className="mt-2 text-sm text-slate-400">
              Accept a connection request to start chatting.
            </p>

            <Button
              className="mt-5"
              type="button"
              onClick={() => router.push("/requests")}
            >
              View requests
            </Button>
          </div>
        ) : (
          <div className="grid min-h-[620px] overflow-hidden rounded-xl border border-white/10 bg-white/5 md:grid-cols-[280px_1fr]">
            <aside className="border-b border-white/10 md:border-r md:border-b-0">
              <div className="border-b border-white/10 px-4 py-4">
                <h2 className="font-semibold">Conversations</h2>
              </div>

              <div className="divide-y divide-white/10">
                {conversations.map((conversation) => {
                  const participant = conversation.participants.find(
                    (item) => item._id !== user._id
                  );

                  const selected =
                    conversation._id === selectedConversationId;

                  return (
                    <button
                      key={conversation._id}
                      className={`w-full px-4 py-4 text-left transition ${
                        selected
                          ? "bg-sky-300/10"
                          : "hover:bg-white/5"
                      }`}
                      type="button"
                      onClick={() =>
                        setSelectedConversationId(conversation._id)
                      }
                    >
                      <p className="font-medium">
                        {participant?.name ?? "Developer"}
                      </p>

                      <p className="mt-1 truncate text-sm text-slate-400">
                        {conversation.lastMessage || "Start a conversation"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </aside>

            <section className="flex min-h-[500px] flex-col">
              {selectedConversation ? (
                <>
                  <div className="border-b border-white/10 px-5 py-4">
                    <button
                      type="button"
                      onClick={handleProfileClick}
                      disabled={!otherParticipant || isLoadingProfile}
                      className="font-semibold transition hover:text-sky-300 disabled:cursor-not-allowed"
                    >
                      {isLoadingProfile ? "Loading profile..." : otherParticipant?.name ?? "Developer"}
                    </button>
                  </div>

                  <div className="flex-1 space-y-3 overflow-y-auto p-5">
                    {isLoadingMessages ? (
                      <LoaderCircle className="mx-auto mt-12 size-5 animate-spin text-slate-400" />
                    ) : (
                      messages.map((message) => {
                        const isMine = message.senderId === user._id;

                        return (
                          <div
                            key={message._id}
                            className={`flex ${
                              isMine ? "justify-end" : "justify-start"
                            }`}
                          >
                            <p
                              className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                                isMine
                                  ? "bg-sky-300 text-slate-950"
                                  : "bg-white/10 text-slate-100"
                              }`}
                            >
                              {message.text}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <form
                    className="flex gap-3 border-t border-white/10 p-4"
                    onSubmit={handleSendMessage}
                  >
                    <Input
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      placeholder="Write a message..."
                      maxLength={2000}
                    />

                    <Button disabled={!draft.trim() || isSending} type="submit">
                      {isSending ? (
                        <LoaderCircle className="size-4 animate-spin" />
                      ) : (
                        <Send className="size-4" />
                      )}
                      Send
                    </Button>
                  </form>
                </>
              ) : null}
            </section>
          </div>
        )}
      </div>
      {previewProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewProfile(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-semibold">
                  {previewProfile.name}
                </h2>

                <p className="mt-1 text-sm text-sky-300">
                  {previewProfile.headline || "Developer"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPreviewProfile(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="mb-6 text-sm leading-6 text-slate-300">
              {previewProfile.bio || "No bio added yet."}
            </p>

            <div className="space-y-4">
              {Object.entries(previewProfile.skills ?? {}).map(
                ([category, skills]) => {
                  const skillList = skills as string[];

                  if (!skillList.length) return null;

                  return (
                    <div key={category}>
                      <h3 className="mb-2 text-sm font-semibold capitalize text-slate-200">
                        {category}
                      </h3>

                      <div className="flex flex-wrap gap-2">
                        {skillList.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-sky-300/20 bg-sky-300/10 px-3 py-1 text-xs text-sky-200"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}