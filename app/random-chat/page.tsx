"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type RandomRoom = {
  id: string;
  user1_id: string | null;
  user2_id: string | null;
  status: string;
};

type MatchState = "idle" | "searching" | "matched";

type ChatMessage = {
  id: string;
  sender: "you" | "stranger";
  text: string;
  time: string;
};

type BroadcastPayload = {
  text: string;
  senderId: string;
  time: string;
};

const ICE_BREAKERS = [
  "Mess food or Tapri Maggi?",
  "Late night coding or early morning study?",
  "Library grind or rooftop chai sessions?",
  "Fest season or exam season vibes?",
  "Group project hero or solo warrior?",
  "Campus gym or midnight snack run?",
  "Bollywood playlists or indie lo-fi?",
  "Hostel room hangout or city exploration?",
];

function VideoBox({
  label,
  variant,
  isMatched,
  videoRef,
  hasCamera,
}: {
  label: string;
  variant: "you" | "stranger";
  isMatched: boolean;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
  hasCamera?: boolean;
}) {
  const isYou = variant === "you";

  return (
    <div
      className={`relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-2xl border bg-black/40 shadow-xl backdrop-blur-sm sm:rounded-3xl ${
        isYou
          ? "border-pink-400/30 shadow-pink-500/10"
          : "border-violet-400/30 shadow-violet-500/10"
      }`}
    >
      {isYou && hasCamera ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <>
          <div
            aria-hidden
            className={`absolute inset-0 bg-gradient-to-br ${
              isYou
                ? "from-pink-500/10 via-transparent to-fuchsia-600/5"
                : "from-violet-500/10 via-transparent to-indigo-600/5"
            }`}
          />
          <div
            className={`relative flex h-14 w-14 items-center justify-center rounded-full border sm:h-16 sm:w-16 ${
              isYou
                ? "border-pink-400/30 bg-pink-500/15"
                : "border-violet-400/30 bg-violet-500/15"
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className={`h-7 w-7 sm:h-8 sm:w-8 ${
                isYou ? "text-pink-400" : "text-violet-400"
              }`}
              aria-hidden
            >
              <path
                fillRule="evenodd"
                d="M1.5 6a3 3 0 0 1 3-3h15a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-15a3 3 0 0 1-3-3V6Zm4.5 7a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM21 18.75a.75.75 0 0 0-.75-.75H3.75a.75.75 0 0 0 0 1.5h16.5a.75.75 0 0 0 .75-.75Z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <p className="relative mt-3 text-sm font-medium text-zinc-400">
            {isYou ? "Camera off" : "Waiting for video"}
          </p>
        </>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

      <span
        className={`absolute left-3 top-3 z-10 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur-md sm:left-4 sm:top-4 sm:px-3 ${
          isYou
            ? "border border-pink-400/30 bg-pink-500/20 text-pink-300"
            : "border border-violet-400/30 bg-violet-500/20 text-violet-300"
        }`}
      >
        {label}
      </span>

      {!isYou && (
        <span
          className={`absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs backdrop-blur-md sm:right-4 sm:top-4 ${
            isMatched
              ? "border-emerald-400/30 bg-emerald-500/20 text-emerald-300"
              : "border-white/10 bg-black/40 text-zinc-400"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isMatched ? "bg-emerald-400" : "bg-zinc-500"
            }`}
          />
          {isMatched ? "Connected" : "Waiting"}
        </span>
      )}
    </div>
  );
}

export default function RandomChatPage() {
  const router = useRouter();
  const roomChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(
    null,
  );
  const broadcastChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(
    null,
  );
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasCamera, setHasCamera] = useState(false);
  const [matchState, setMatchState] = useState<MatchState>("idle");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const isSearching = matchState === "searching";
  const isConnected = matchState === "matched";

  const cleanupRoomChannel = useCallback(() => {
    if (roomChannelRef.current) {
      supabase.removeChannel(roomChannelRef.current);
      roomChannelRef.current = null;
    }
  }, []);

  const cleanupBroadcastChannel = useCallback(() => {
    if (broadcastChannelRef.current) {
      supabase.removeChannel(broadcastChannelRef.current);
      broadcastChannelRef.current = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    setHasCamera(false);
  }, []);

  const cleanupAll = useCallback(() => {
    stopCamera();
    cleanupRoomChannel();
    cleanupBroadcastChannel();
  }, [stopCamera, cleanupRoomChannel, cleanupBroadcastChannel]);

  const handleMatchFound = useCallback((id: string) => {
    setRoomId(id);
    setMatchState("matched");
    setMatchError(null);
  }, []);

  const subscribeToRoom = useCallback(
    (id: string) => {
      cleanupRoomChannel();

      const channel = supabase
        .channel(`random-room:${id}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "random_rooms",
            filter: `id=eq.${id}`,
          },
          (payload) => {
            const room = payload.new as RandomRoom;
            if (room.status === "active" && room.user2_id) {
              handleMatchFound(room.id);
            }
          },
        )
        .subscribe();

      roomChannelRef.current = channel;
    },
    [cleanupRoomChannel, handleMatchFound],
  );

  const subscribeToBroadcast = useCallback(
    (id: string, currentUserId: string) => {
      cleanupBroadcastChannel();

      const channel = supabase
        .channel(`room_${id}`)
        .on("broadcast", { event: "chat" }, ({ payload }) => {
          const data = payload as BroadcastPayload;
          if (data.senderId === currentUserId) return;

          setMessages((prev) => [
            ...prev,
            {
              id: `${Date.now()}-${data.senderId}`,
              sender: "stranger",
              text: data.text,
              time: data.time,
            },
          ]);
        })
        .subscribe();

      broadcastChannelRef.current = channel;
    },
    [cleanupBroadcastChannel],
  );

  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!isMounted) return;

      if (session?.user) {
        setUserId(session.user.id);
      } else {
        router.replace("/login");
      }

      setIsLoading(false);
    };

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      if (session?.user) {
        setUserId(session.user.id);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  useEffect(() => {
    return () => {
      cleanupAll();
    };
  }, [cleanupAll]);

  useEffect(() => {
    if (isLoading) return;

    let isMounted = true;

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });

        if (!isMounted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        setHasCamera(true);
      } catch {
        setHasCamera(false);
      }
    };

    startCamera();

    return () => {
      isMounted = false;
      stopCamera();
    };
  }, [isLoading, stopCamera]);

  useEffect(() => {
    if (!isConnected || !roomId || !userId) return;

    subscribeToBroadcast(roomId, userId);

    return () => {
      cleanupBroadcastChannel();
    };
  }, [
    isConnected,
    roomId,
    userId,
    subscribeToBroadcast,
    cleanupBroadcastChannel,
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const findWaitingRoom = async (currentUserId: string) => {
    const { data, error } = await supabase
      .from("random_rooms")
      .select("id")
      .eq("status", "waiting")
      .neq("user1_id", currentUserId)
      .is("user2_id", null)
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data;
  };

  const joinRoom = async (waitingRoomId: string, currentUserId: string) => {
    const { data, error } = await supabase
      .from("random_rooms")
      .update({ user2_id: currentUserId, status: "active" })
      .eq("id", waitingRoomId)
      .eq("status", "waiting")
      .is("user2_id", null)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data as RandomRoom | null;
  };

  const createWaitingRoom = async (currentUserId: string) => {
    const { data, error } = await supabase
      .from("random_rooms")
      .insert({ user1_id: currentUserId, status: "waiting" })
      .select()
      .single();

    if (error) throw error;
    return data as RandomRoom;
  };

  const handleFindMatch = async () => {
    if (!userId || isSearching || isConnected) return;

    setMatchState("searching");
    setMatchError(null);
    setRoomId(null);
    setMessages([]);
    cleanupRoomChannel();
    cleanupBroadcastChannel();

    try {
      const waitingRoom = await findWaitingRoom(userId);

      if (waitingRoom) {
        const joinedRoom = await joinRoom(waitingRoom.id, userId);

        if (joinedRoom) {
          handleMatchFound(joinedRoom.id);
          subscribeToRoom(joinedRoom.id);
          return;
        }
      }

      const newRoom = await createWaitingRoom(userId);
      setRoomId(newRoom.id);
      subscribeToRoom(newRoom.id);
    } catch (error) {
      setMatchState("idle");
      setMatchError(
        error instanceof Error
          ? error.message
          : "Failed to find a match. Please try again.",
      );
    }
  };

  const sendChatMessage = async (text: string) => {
    if (!isConnected || !userId || !roomId) return;

    const time = new Date().toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-you`, sender: "you", text, time },
    ]);

    await broadcastChannelRef.current?.send({
      type: "broadcast",
      event: "chat",
      payload: { text, senderId: userId, time } satisfies BroadcastPayload,
    });
  };

  const handleSendMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = messageInput.trim();
    if (!text) return;

    setMessageInput("");
    await sendChatMessage(text);
  };

  const handleIceBreaker = async () => {
    const question =
      ICE_BREAKERS[Math.floor(Math.random() * ICE_BREAKERS.length)];
    await sendChatMessage(question);
  };

  if (isLoading) {
    return (
      <div className="relative flex min-h-dvh flex-col overflow-hidden bg-gradient-to-br from-[#0a0a0f] via-[#1a1025] to-[#0d1b2a]">
        <div className="flex flex-1 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-400/30 border-t-pink-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-gradient-to-br from-[#0a0a0f] via-[#1a1025] to-[#0d1b2a]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-pink-500/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-violet-600/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 -left-24 h-56 w-56 rounded-full bg-fuchsia-600/10 blur-3xl"
      />

      <header className="relative z-10 border-b border-white/5 px-5 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              <span className="bg-gradient-to-r from-pink-400 via-rose-400 to-fuchsia-500 bg-clip-text text-transparent">
                Random Chat
              </span>
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500 sm:text-sm">
              Campus Crush · Omegle-style matching
            </p>
          </div>

          <div
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md sm:text-sm ${
              isConnected
                ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
                : isSearching
                  ? "border-amber-400/30 bg-amber-500/10 text-amber-300"
                  : "border-white/10 bg-white/5 text-zinc-400"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isConnected
                  ? "bg-emerald-400"
                  : isSearching
                    ? "animate-pulse bg-amber-400"
                    : "bg-zinc-500"
              }`}
            />
            {isConnected
              ? "Connected"
              : isSearching
                ? "Searching..."
                : "Offline"}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-4 sm:gap-5 sm:px-6 sm:py-5 lg:flex-row lg:gap-6">
        <section className="flex flex-1 flex-col gap-4 lg:min-w-0">
          {matchState === "idle" && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              onClick={handleFindMatch}
              className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-600 px-6 py-4 text-base font-semibold text-white shadow-lg shadow-pink-500/25 transition-all duration-200 hover:shadow-xl hover:shadow-pink-500/35 active:scale-[0.98] sm:rounded-3xl sm:py-5 sm:text-lg"
            >
              <span className="relative z-10 flex items-center justify-center gap-3">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-5 w-5 transition-transform group-hover:scale-110 sm:h-6 sm:w-6"
                  aria-hidden
                >
                  <path d="M4.5 6.375a4.125 4.125 0 1 1 8.25 0 4.125 4.125 0 0 1-8.25 0ZM14.25 8.625a3.375 3.375 0 1 1 6.75 0 3.375 3.375 0 0 1-6.75 0ZM1.5 19.125a7.125 7.125 0 0 1 14.25 0v.003l-.001.119a.75.75 0 0 1-.363.63 13.067 13.067 0 0 1-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 0 1-.364-.63l-.001-.122ZM17.25 19.128l-.001.144a2.25 2.25 0 0 1-.233.96 10.088 10.088 0 0 0 5.06-1.01.75.75 0 0 0 .42-.643 4.875 4.875 0 0 0-6.957-4.611 8.586 8.586 0 0 1 1.71 5.157v.003Z" />
                </svg>
                Find a Campus Match
              </span>
            </motion.button>
          )}

          {matchError && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300"
            >
              {matchError}
            </motion.p>
          )}

          {isSearching && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-center gap-3 rounded-2xl border border-amber-400/20 bg-amber-500/10 px-6 py-4 backdrop-blur-md sm:rounded-3xl sm:py-5"
            >
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-amber-400/30 border-t-amber-400" />
              <p className="text-sm font-medium text-amber-200 sm:text-base">
                Searching for match...
              </p>
            </motion.div>
          )}

          {isConnected && roomId && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35 }}
              className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-6 py-4 text-center backdrop-blur-md sm:rounded-3xl sm:py-5"
            >
              <p className="text-sm font-semibold text-emerald-300 sm:text-base">
                Match Found! ({roomId})
              </p>
            </motion.div>
          )}

          <div className="grid flex-1 grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
            <VideoBox
              label="Stranger"
              variant="stranger"
              isMatched={isConnected}
            />
            <VideoBox
              label="You"
              variant="you"
              isMatched={isConnected}
              videoRef={localVideoRef}
              hasCamera={hasCamera}
            />
          </div>
        </section>

        <section className="flex h-72 flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-2xl shadow-black/40 backdrop-blur-md sm:h-80 sm:rounded-3xl lg:h-auto lg:w-[22rem] lg:shrink-0 xl:w-96">
          <div className="border-b border-white/10 px-4 py-3 sm:px-5">
            <h2 className="text-sm font-semibold text-white sm:text-base">
              Live Chat
            </h2>
            <p className="text-xs text-zinc-500">
              {isConnected
                ? "Chat with your campus match in real time"
                : isSearching
                  ? "Waiting for a campus match to join..."
                  : "Messages appear once you're connected"}
            </p>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
            {!isConnected && messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/5">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-6 w-6 text-zinc-500"
                    aria-hidden
                  >
                    <path
                      fillRule="evenodd"
                      d="M4.848 2.771A49.144 49.144 0 0 1 12 2.25c2.43 0 4.817.178 7.152.52 1.978.292 3.348 2.024 3.348 3.97v6.286c0 1.946-1.37 3.678-3.348 3.97a48.901 48.901 0 0 1-3.476.383.39.39 0 0 0-.297.17l-2.755 4.133a.75.75 0 0 1-1.248 0l-2.755-4.133a.39.39 0 0 0-.297-.17 48.9 48.9 0 0 1-3.476-.384c-1.978-.29-3.348-2.024-3.348-3.97V6.741c0-1.946 1.37-3.68 3.348-3.97Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <p className="text-sm text-zinc-500">
                  Hit &ldquo;Find a Campus Match&rdquo; to start matching
                </p>
              </div>
            )}

            {messages.map((message) => {
              const isYou = message.sender === "you";

              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`flex flex-col ${isYou ? "items-end" : "items-start"}`}
                >
                  <span
                    className={`mb-1 text-[10px] font-medium uppercase tracking-wide ${
                      isYou ? "text-pink-400/80" : "text-violet-400/80"
                    }`}
                  >
                    {isYou ? "You" : "Stranger"}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 sm:max-w-[80%] ${
                      isYou
                        ? "rounded-br-md bg-gradient-to-br from-pink-500/90 to-fuchsia-600/90 text-white shadow-lg shadow-pink-500/20"
                        : "rounded-bl-md border border-white/10 bg-black/30 text-zinc-200"
                    }`}
                  >
                    <p className="text-sm leading-relaxed">{message.text}</p>
                    <p
                      className={`mt-1 text-[10px] ${
                        isYou ? "text-pink-100/70" : "text-zinc-500"
                      }`}
                    >
                      {message.time}
                    </p>
                  </div>
                </motion.div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSendMessage}
            className="border-t border-white/10 p-3 sm:p-4"
          >
            <button
              type="button"
              onClick={handleIceBreaker}
              disabled={!isConnected}
              className="mb-3 w-full rounded-xl border border-cyan-400/30 bg-gradient-to-r from-cyan-500/15 to-blue-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 shadow-lg shadow-cyan-500/10 transition-all duration-200 hover:border-cyan-400/50 hover:from-cyan-500/25 hover:to-blue-500/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Send Ice-breaker 🧊
            </button>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={messageInput}
                onChange={(event) => setMessageInput(event.target.value)}
                placeholder={
                  isConnected ? "Type a message..." : "Connect to chat"
                }
                disabled={!isConnected}
                className="flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none transition-all duration-200 focus:border-pink-400/60 focus:ring-4 focus:ring-pink-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!isConnected || !messageInput.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-fuchsia-600 text-white shadow-lg shadow-pink-500/25 transition-all duration-200 hover:shadow-pink-500/40 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none sm:h-11 sm:w-11"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-4 w-4 sm:h-5 sm:w-5"
                  aria-hidden
                >
                  <path d="M3.478 2.404a.75.75 0 0 0-.926.941l2.432 7.905H13.5a.75.75 0 0 1 0 1.5H4.984l-2.432 7.905a.75.75 0 0 0 .926.94 60.519 60.519 0 0 0 18.445-8.986.75.75 0 0 0 0-1.218A60.517 60.517 0 0 0 3.478 2.404Z" />
                </svg>
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
