import { Router } from "express";
import { protect } from "./auth.middleware.js";
import {
  getMyProfile,
  updateMyProfile,
  getPublicProfile,
} from "./auth.controller.js";
import { validate } from "../../middleware/validate.js";
import { updateProfileSchema } from "./auth.validation.js";

const router = Router();

router.get("/me", protect, getMyProfile);
router.patch("/me", protect, validate(updateProfileSchema), updateMyProfile);
router.get("/:userId", protect, getPublicProfile);

export default router;
