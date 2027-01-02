// Every admin route is protected by one router.use line.
import { Router } from "express";
import { allBookings, stats, setStatus } from "../controllers/admin.js";
import { requireLogin, requireAdmin } from "../middleware/auth.js";

const router = Router();
router.use(requireLogin, requireAdmin);
router.get("/bookings", allBookings);
router.get("/stats", stats);
router.patch("/bookings/:id/status", setStatus);

export default router;