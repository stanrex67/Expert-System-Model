// services/feedbackService.js
import { topicFromQuery, affKey } from "./personalizationService.js";

// How much each signal moves a topic's score (clamped to -3..+3 per topic).
const W = { up: 1, down: -1, POSITIVE: 1, NEGATIVE: -1,
            copy: 0.5, open_book: 0.5, rephrase: -0.5, repeat: -0.75, topic_shift: 0 };
const clamp = (x, lo = -3, hi = 3) => Math.max(lo, Math.min(hi, x));

export const adjustAffinity = (user, topic, delta) => {
  const key = affKey(topic || "");
  if (!key || !delta) return;
  const aff = { ...(user.topic_affinity || {}) };
  aff[key] = clamp((aff[key] || 0) + delta);
  user.topic_affinity = aff;
  user.markModified("topic_affinity");
};

// Explicit thumbs; passing the same rating again with null undoes it.
export const setRating = (user, msg, rating) => {
  const old = msg.feedback.rating || null;
  msg.feedback.rating = rating || undefined;
  adjustAffinity(user, msg.topic, (W[rating] || 0) - (W[old] || 0));
};

// Inferred sentiment and behavioural signals.
export const applyFeedback = (user, msg, { sentiment, signal } = {}) => {
  if (!msg) return;
  let delta = 0;
  if (sentiment) { msg.feedback.sentiment = sentiment; delta += W[sentiment] || 0; }
  if (signal && !msg.feedback.signals.includes(signal)) {
    msg.feedback.signals.push(signal);
    delta += W[signal] || 0;
  }
  adjustAffinity(user, msg.topic, delta);
};

const tokens = (s = "") =>
  new Set(s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2));
const jaccard = (a, b) => {
  const inter = [...a].filter((x) => b.has(x)).length;
  const union = new Set([...a, ...b]).size;
  return union ? inter / union : 0;
};

// Compare this message with the user's previous one.
export const detectBehaviour = (cur = "", prev = "") => {
  if (!prev) return null;
  if (cur.trim().toLowerCase() === prev.trim().toLowerCase()) return "repeat";
  const a = tokens(cur), b = tokens(prev);
  if (!a.size || !b.size) return null;
  if (jaccard(a, b) >= 0.5) return "rephrase";
  const ta = topicFromQuery(cur), tb = topicFromQuery(prev);
  if (ta && tb && jaccard(tokens(ta), tokens(tb)) === 0) return "topic_shift";
  return null;
};