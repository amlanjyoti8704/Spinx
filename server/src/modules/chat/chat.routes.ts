import { Router } from "express";
import { protect } from "../auth/auth.middleware.js";
import {
  getConversationsHandler,
  getMessagesHandler,
  sendMessageHandler,
} from "./chat.controller.js";

const router = Router();

router.get("/", protect, getConversationsHandler);
router.get("/:conversationId/messages", protect, getMessagesHandler);
router.post("/:conversationId/messages", protect, sendMessageHandler);

export default router;