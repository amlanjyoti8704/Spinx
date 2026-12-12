import mongoose from "mongoose";
import { AppError } from "../../errors/AppError.js";
import { Conversation } from "../../models/conversation.model.js";
import { Message } from "../../models/message.model.js";
import { getIO } from "./socket.js";

// Extracted shared helper to avoid duplicating conversation lookup and participant checks
async function getAuthorizedConversation(conversationId: string, userId: string) {
  // Validate ObjectId up front so malformed IDs return 400 instead of a Mongoose CastError (500)
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new AppError("Invalid conversation ID", 400);
  }

  const conversation = await Conversation.findById(conversationId);

  if (!conversation) {
    throw new AppError("Conversation not found", 404);
  }

  const isParticipant = conversation.participants.some(
    (participantId) => participantId.toString() === userId
  );

  if (!isParticipant) {
    // Changed status from 401 to 403 since the user is authenticated but forbidden from this conversation
    throw new AppError("Not authorized to access this conversation", 403);
  }

  return conversation;
}

export async function getConversations(userId: string) {
  return Conversation.find({
    participants: userId,
  })
    .populate("participants", "name avatar")
    .sort({
      // Prioritize lastMessageAt (with updatedAt fallback for new conversations without messages)
      lastMessageAt: -1,
      updatedAt: -1,
    });
}

export async function getMessages(conversationId: string, userId: string) {
  await getAuthorizedConversation(conversationId, userId);

  return Message.find({
    conversationId,
  }).sort({
    createdAt: 1,
  });
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  text: string
) {
  // Validate and trim text first so empty/non-string inputs return 400 instead of a Mongoose ValidationError (500)
  const trimmedText = typeof text === "string" ? text.trim() : "";

  if (!trimmedText) {
    throw new AppError("Message text is required", 400);
  }

  const conversation = await getAuthorizedConversation(conversationId, senderId);

  const message = await Message.create({
    conversationId,
    senderId,
    text: trimmedText,
  });

  // Store the trimmed message.text so lastMessage matches the saved message
  conversation.lastMessage = message.text;
  conversation.lastMessageAt = new Date();
  await conversation.save();

  // Guard getIO() in case sendMessage is called when Socket.IO has not been initialized (e.g. in tests)
  const io = getIO();
  if (io) {
    io.to(conversationId).emit("new-message", message);
  }

  return message;
}