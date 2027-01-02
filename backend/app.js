// APP: the entry point. A request passes through the middleware below, top to bottom.
// Flow: route -> middleware (login check) -> controller (logic) -> database.
import adminRoutes from "./routes/admin.js";
import bookingRoutes from "./routes/bookings.js";
import bookRoutes from "./routes/books.js";
import authRoutes from "./routes/auth.js";
import { errorHandler } from "./middleware/errors.js";
import express from "express";
import cors from "cors";

const app = express();


// CORS: the browser only lets this frontend address read our responses.
app.use(cors({ origin: process.env.CLIENT_URL }));
// Turns a JSON request body into req.body.
app.use(express.json({ limit: "5mb" })); // book covers are sent as long text

app.get("/api/health", (req, res) => {
  res.json({ message: "NatShelf API is running" });
});

// Each router handles all URLs that start with its prefix.
app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);
// Must be last: it catches errors thrown anywhere above.
app.use(errorHandler);
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));