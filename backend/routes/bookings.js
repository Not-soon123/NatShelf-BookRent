// Lookup is public (reference + phone). The rest needs login.
import { Router } from "express";
import { createBooking, editBooking, myBookings, lookupBooking } from "../controllers/bookings.js";
import { requireLogin } from "../middleware/auth.js";

const router = Router();
router.get("/lookup", lookupBooking);
router.get("/mine", requireLogin, myBookings);
router.post("/", requireLogin, createBooking);
router.patch("/:id", requireLogin, editBooking);

export default router;