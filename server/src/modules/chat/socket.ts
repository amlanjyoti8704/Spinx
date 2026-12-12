import { Server, Socket } from "socket.io";
import { Server as HttpServer } from "http";

import { env } from "../../config/env.js";
import { verifyToken } from "../../utils/jwt.js";
import { Conversation } from "../../models/conversation.model.js";

let io: Server;

function getCookieValue(cookieHeader: string | undefined, name: string) {
  if (!cookieHeader) return undefined;

  const cookie = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));

  return cookie?.slice(name.length + 1);
}

export function initSocket(server: HttpServer) {
  io = new Server(server, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = getCookieValue(socket.handshake.headers.cookie, "token");

    if (!token) {
      return next(new Error("Unauthorized"));
    }

    try {
      const payload = verifyToken(token);

      socket.data.userId = payload.userId;

      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket: Socket) => {
    console.log("Connected:", socket.id);

    // Every authenticated user joins their own private room.
    socket.join(String(socket.data.userId));


    socket.on("join-conversation", async (conversationId: string) => {
      try {
        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
          socket.emit("socket-error", "Conversation not found.");
          return;
        }

        const isParticipant = conversation.participants.some(
          (participantId) =>
            participantId.toString() === socket.data.userId
        );

        if (!isParticipant) {
          socket.emit(
            "socket-error",
            "You are not allowed to join this conversation."
          );
          return;
        }

        socket.join(conversationId);
      } catch {
        socket.emit("socket-error", "Unable to join conversation.");
      }
    });

    socket.on("leave-conversation", (conversationId: string) => {
      socket.leave(conversationId);
    });

    socket.on("disconnect", () => {
      console.log("Disconnected:", socket.id);
    });
  });

  return io;
}

export function getIO() {
  return io;
}