import mongoose from "mongoose";

const historySchema = new mongoose.Schema({
  from: { type: String, default: "" },
  to: { type: String, required: true, enum: ["PENDING", "UNDER_REVIEW", "MORE_INFO_REQUIRED", "APPROVED", "REJECTED"] },
  changedBy: { type: String, required: true },
  role: { type: String, enum: ["seller", "admin"], required: true },
  note: { type: String, default: "", maxlength: 1000 },
  at: { type: Date, default: Date.now },
}, { _id: false });

const schema = new mongoose.Schema({
  sellerId: { type: String, required: true },
  productName: { type: String, required: true, trim: true, maxlength: 100 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, required: true, trim: true, maxlength: 4000 },
  askingPrice: { type: Number, required: true, min: 1, validate: Number.isInteger },
  condition: { type: String, enum: ["NEW_UNUSED", "LIKE_NEW", "GOOD", "FAIR", "FOR_PARTS"], required: true },
  location: { type: String, required: true, trim: true, maxlength: 200 },
  images: { type: [String], required: true, validate: (images) => images.length > 0 && images.length <= 8 },
  status: { type: String, enum: ["PENDING", "UNDER_REVIEW", "MORE_INFO_REQUIRED", "APPROVED", "REJECTED"], default: "PENDING", index: true },
  rejectionReason: { type: String, default: "", maxlength: 1000 },
  adminNotes: [{ adminId: { type: String, required: true }, note: { type: String, required: true, maxlength: 2000 }, createdAt: { type: Date, default: Date.now } }],
  statusHistory: { type: [historySchema], default: [] },
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: "SecondHandListing", default: null },
}, { timestamps: true, collection: "secondHandSellerRequests" });

schema.index({ sellerId: 1, createdAt: -1 });
schema.index({ status: 1, createdAt: 1 });
schema.index({ sellerId: 1 }, { unique: true, partialFilterExpression: { status: { $in: ["PENDING", "UNDER_REVIEW", "MORE_INFO_REQUIRED"] } } });

export default mongoose.models.SecondHandSellerRequest || mongoose.model("SecondHandSellerRequest", schema);
