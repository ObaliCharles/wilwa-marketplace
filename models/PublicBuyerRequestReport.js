import mongoose from "mongoose";
const schema = new mongoose.Schema({
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: "PublicBuyerRequest", required: true },
  reporterId: { type: String, required: true },
  reason: { type: String, enum: ["SPAM", "MISLEADING", "PROHIBITED", "SCAM", "OTHER"], required: true },
  details: { type: String, default: "", maxlength: 1000 },
  status: { type: String, enum: ["OPEN", "REVIEWED", "DISMISSED", "ACTION_TAKEN"], default: "OPEN", index: true },
  adminNotes: { type: String, default: "", maxlength: 1000 },
}, { timestamps: true, collection: "publicBuyerRequestReports" });
schema.index({ requestId: 1, reporterId: 1 }, { unique: true });
schema.index({ status: 1, createdAt: -1 });
export default mongoose.models.PublicBuyerRequestReport || mongoose.model("PublicBuyerRequestReport", schema);
