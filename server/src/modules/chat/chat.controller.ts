import { asyncHandler } from "../../middleware/asyncHandler.js";
import { AuthRequest } from "../auth/auth.middleware.js";
import { successResponse } from "../../utils/apiResponse.js";
import { getConversations, getMessages, sendMessage } from "./chat.service.js";

export const getConversationsHandler = asyncHandler(
  async (req: AuthRequest, res) => {
    const conversations = await getConversations(req.userId!);
    return successResponse(
      res,
      "Conversations retrieved successfully",
      conversations,
      200
    );
  }
);

export const getMessagesHandler = asyncHandler(
  async (req: AuthRequest, res) => {
    const conversationId = req.params.conversationId as string;
    const messages = await getMessages(conversationId, req.userId!);
    return successResponse(
      res,
      "Messages retrieved successfully",
      messages,
      200
    );
  }
);

export const sendMessageHandler = asyncHandler(
  async (req: AuthRequest, res) => {
    const conversationId = req.params.conversationId as string;
    const { text } = req.body;

    const message = await sendMessage(conversationId, req.userId!, text);

    return successResponse(res, "Message sent successfully", message, 201);
  }
);