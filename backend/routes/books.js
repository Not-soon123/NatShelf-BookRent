// Viewing is public. Changing books needs login AND admin.
import { Router } from "express";
import { listBooks, getBook, createBook, updateBook, deleteBook, getCover } from "../controllers/books.js";
import { requireLogin, requireAdmin } from "../middleware/auth.js";

const router = Router();
router.get("/", listBooks);
router.get("/:id", getBook);
router.get("/:id/cover", getCover);
router.post("/", requireLogin, requireAdmin, createBook);
router.put("/:id", requireLogin, requireAdmin, updateBook);
router.delete("/:id", requireLogin, requireAdmin, deleteBook);

export default router;