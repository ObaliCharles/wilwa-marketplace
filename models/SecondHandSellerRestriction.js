import mongoose from "mongoose";
const schema = new mongoose.Schema({
  sellerId: { type: String, required: true, unique: true },
  suspended: { type: Boolean, default: false }, reason: { type: String, default: "", maxlength: 500 },
  changedBy: { type: String, default: "" }, changedAt: { type: Date, default: Date.now },
}, { timestamps: true, collection: "secondHandSellerRestrictions" });
export default mongoose.models.SecondHandSellerRestriction || mongoose.model("SecondHandSellerRestriction", schema);
