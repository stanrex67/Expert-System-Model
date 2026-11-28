import User from "../models/user.js";
import { setRating, applyFeedback } from "../services/feedbackService.js";

const findMsg = async (req) => {
  const { conversationId, messageId } = req.body;
  const user = await User.findById(req.user.id);
  const msg = user?.conversations.id(conversationId)?.messages.id(messageId);
  return { user, msg };
};

export const rateMessage = async (req, res) => {
  try {
    const { rating } = req.body;                       // "up" | "down" | null
    if (!["up", "down", null].includes(rating))
      return res.status(400).json({ success: false, message: "Invalid rating" });
    const { user, msg } = await findMsg(req);
    if (!msg) return res.status(404).json({ success: false, message: "Message not found" });
    setRating(user, msg, rating);
    await user.save();
    res.json({ success: true });
  } catch (e) {
    console.error("Feedback error:", e);
    res.status(500).json({ success: false });
  }
};

export const logSignal = async (req, res) => {
  try {
    const { type } = req.body;
    if (!["copy", "open_book"].includes(type))
      return res.status(400).json({ success: false, message: "Invalid signal" });
    const { user, msg } = await findMsg(req);
    if (!msg) return res.status(404).json({ success: false });
    applyFeedback(user, msg, { signal: type });
    await user.save();
    res.json({ success: true });
  } catch (e) {
    console.error("Signal error:", e);
    res.status(500).json({ success: false });
  }
};