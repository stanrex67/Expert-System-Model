import express from "express";
import { askAI } from "../controllers/aiController.js";
import { protect } from "../middleware/auth.js";
import { rateMessage, logSignal } from "../controllers/feedbackController.js";

const router = express.Router();


router.post("/feedback", protect, rateMessage);
router.post("/signal",   protect, logSignal);

router.post("/ask", protect, askAI);

export default router;