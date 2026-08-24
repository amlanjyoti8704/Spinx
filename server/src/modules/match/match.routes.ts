import { Router } from "express";
import { protect } from "../auth/auth.middleware.js";
import { getMatchesHandler } from "./match.controller.js";

const router = Router();

router.get("/", protect, getMatchesHandler);

export default router;