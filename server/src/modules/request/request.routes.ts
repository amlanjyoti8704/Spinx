import { Router } from "express";
import { protect } from "../auth/auth.middleware.js";
import {
  sendRequestHandler,
  getIncomingHandler,
  acceptRequestHandler,
  rejectRequestHandler,
  getOutgoingHandler,
} from "./request.controller.js";

const router = Router();

router.post("/:receiverId", protect, sendRequestHandler);
router.post("/accept/:requestId", protect, acceptRequestHandler);
router.post("/reject/:requestId", protect, rejectRequestHandler);
router.get("/outgoing", protect, getOutgoingHandler);
router.get("/incoming", protect, getIncomingHandler);

export default router;