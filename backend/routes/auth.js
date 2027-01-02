// Routes only connect a URL to a function. The logic is in controllers.
import { Router } from "express";
import { register, login, me } from "../controllers/auth.js";
import { requireLogin } from "../middleware/auth.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.get("/me", requireLogin, me);

export default router;