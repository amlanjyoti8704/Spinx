import { asyncHandler } from "../../middleware/asyncHandler.js";
import { AuthRequest } from "../auth/auth.middleware.js";
import { successResponse } from "../../utils/apiResponse.js";
import * as requestService from "./request.service.js";
import { getIO } from "../chat/socket.js";

export const sendRequestHandler = asyncHandler(async (req: AuthRequest, res) => {
  const receiverId = req.params.receiverId as string;

  const request = await requestService.sendRequest(
    req.userId!,
    receiverId
  );

  // Include sender details so the recipient can update the UI immediately.
  await request.populate("senderId", "name email avatar");

  getIO().to(receiverId).emit("request-received", request);

  return successResponse(res, "Request Sent", request, 201);
});

export const getIncomingHandler = asyncHandler(async (req: AuthRequest, res) => {
  const requests = await requestService.getIncoming(req.userId!);
  return successResponse(res, "Incoming requests retrieved successfully", requests, 200);
});

export const getOutgoingHandler = asyncHandler(async (req: AuthRequest, res) => {
  const requests = await requestService.getOutgoing(req.userId!);
  return successResponse(res, "Outgoing requests retrieved successfully", requests, 200);
});

export const acceptRequestHandler = asyncHandler(async (req: AuthRequest, res) => {
  const requestId = req.params.requestId as string;
  const request = await requestService.acceptRequest(requestId, req.userId!);

  const eventData = {
    _id: request._id.toString(),
    senderId: request.senderId.toString(),
    receiverId: request.receiverId.toString(),
    status: request.status,
  };

  getIO().to(eventData.senderId).emit("request-accepted", eventData);
  getIO().to(eventData.receiverId).emit("request-accepted", eventData);

  return successResponse(res, "Request accepted successfully", request, 200);
});

export const rejectRequestHandler = asyncHandler(async (req: AuthRequest, res) => {
  const requestId = req.params.requestId as string;
  const request = await requestService.rejectRequest(requestId, req.userId!);
  return successResponse(res, "Request rejected successfully", request, 200);
});