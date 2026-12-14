import mongoose from "mongoose";
import { LISTING_CONDITIONS, LISTING_STATUSES } from "@/lib/secondHandConfig";

const listingSchema = new mongoose.Schema({
  sellerId: { type: String, required: true, index: true },
  sellerRequestId: { type: mongoose.Schema.Types.ObjectId, ref: "SecondHandSellerRequest" },
  title: { type: String, required: function () { return this.status !== "DRAFT"; }, trim: true, maxlength: 100 },
  description: { type: String, required: function () { return this.status !== "DRAFT"; }, trim: true, maxlength: 4000 },
  categoryId: { type: String, required: function () { return this.status !== "DRAFT"; }, maxlength: 80 },
  price: { type: Number, required: function () { return this.status !== "DRAFT"; }, min: 1, validate: Number.isInteger },
  condition: { type: String, enum: LISTING_CONDITIONS, required: function () { return this.status !== "DRAFT"; } },
  images: { type: [String], default: [], validate: (items) => items.length <= 8 },
  imageHashes: { type: [String], default: [] },
  location: {
    district: { type: String, default: "", maxlength: 100 },
    area: { type: String, default: "", maxlength: 120 },
    areaId: { type: mongoose.Schema.Types.ObjectId, ref: "Area", default: null },
  },
  defects: { type: [String], default: [] },
  attributes: { type: mongoose.Schema.Types.Mixed, default: {} },
  imei: { type: String, default: "", select: false, maxlength: 32 },
  status: { type: String, enum: LISTING_STATUSES, default: "DRAFT", index: true },
  statusHistory: [{ from: { type: String, default: "" }, to: { type: String, required: true }, changedBy: { type: String, required: true }, role: { type: String, enum: ["seller", "admin", "system"], required: true }, at: { type: Date, default: Date.now }, note: { type: String, default: "", maxlength: 500 } }],
  publishedAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null, index: true },
  expiringReminderSentAt: { type: Date, default: null },
  soldAt: { type: Date, default: null },
  rejectionReason: { type: String, default: "", maxlength: 500 },
  flags: {
    isSuspicious: { type: Boolean, default: false },
    reportCount: { type: Number, default: 0, min: 0 },
    unavailableOutcomes: { type: Number, default: 0, min: 0 },
  },
  sellerType: { type: String, enum: ["INDIVIDUAL"], default: "INDIVIDUAL" },
  removedAt: { type: Date, default: null },
}, { timestamps: true, collection: "secondHandListings" });

listingSchema.index({ status: 1, categoryId: 1, createdAt: -1 });
listingSchema.index({ sellerId: 1, status: 1 });
listingSchema.index({ "location.district": 1 });
listingSchema.index({ sellerRequestId: 1 }, { unique: true, sparse: true });
listingSchema.index({ title: "text", description: "text" });

export default mongoose.models.SecondHandListing || mongoose.model("SecondHandListing", listingSchema);

