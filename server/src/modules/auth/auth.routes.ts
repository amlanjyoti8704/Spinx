import { Router } from "express";
import {
  loginHandler,
  logoutHandler,
  meHandler,
  signupHandler,
  socketTokenHandler,
} from "./auth.controller.js";
import { validate } from "../../middleware/validate.js";
import { loginSchema, signupSchema } from "./auth.validation.js";
import { protect } from "./auth.middleware.js";

const router = Router();

router.post("/signup", validate(signupSchema), signupHandler);
router.post("/login", validate(loginSchema), loginHandler);
router.post("/logout", logoutHandler);
router.get("/me", protect, meHandler);
router.get("/socket-token", protect, socketTokenHandler);

export default router;
