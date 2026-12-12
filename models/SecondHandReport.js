import mongoose from "mongoose";
const schema = new mongoose.Schema({
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: "SecondHandListing", required: true, index: true },
  reporterId: { type: String, required: true },
  reason: { type: String, enum: ["FAKE_PRODUCT", "INCORRECT_DESCRIPTION", "MISLEADING_PHOTOS", "SUSPICIOUS_SELLER", "ALREADY_SOLD"], required: true },
  details: { type: String, default: "", maxlength: 1000 },
  status: { type: String, enum: ["OPEN", "REVIEWED", "DISMISSED", "ACTION_TAKEN"], default: "OPEN", index: true },
  adminNotes: { type: String, default: "", maxlength: 2000 },
}, { timestamps: true, collection: "secondHandReports" });
schema.index({ listingId: 1, reporterId: 1 }, { unique: true });
export default mongoose.models.SecondHandReport || mongoose.model("SecondHandReport", schema);

