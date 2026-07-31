import { Router } from "express";

import { protect } from "../auth/auth.middleware.js";
import { validate } from "../../middleware/validate.js";
import { getMyProfile, updateMyProfile } from "./profile.controller.js";
import { updateProfileSchema } from "./profile.validation.js";

const router = Router();

router.use(protect);

router.get("/me", getMyProfile);
router.patch("/me", validate(updateProfileSchema), updateMyProfile);

export default router;