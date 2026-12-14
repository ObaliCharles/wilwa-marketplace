import mongoose from "mongoose";
import { PUBLIC_BUYER_REQUEST_CONDITIONS, PUBLIC_BUYER_REQUEST_STATUSES } from "@/lib/secondHandConfig";

const historySchema = new mongoose.Schema({
  from: { type: String, default: "" }, to: { type: String, required: true, enum: PUBLIC_BUYER_REQUEST_STATUSES },
  changedBy: { type: String, required: true }, role: { type: String, enum: ["buyer", "seller", "admin", "system"], required: true },
  note: { type: String, default: "", maxlength: 500 }, at: { type: Date, default: Date.now },
}, { _id: false });

const schema = new mongoose.Schema({
  buyerId: { type: String, required: true },
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 3000 },
  minimumBudget: { type: Number, min: 1, validate: Number.isInteger, default: null },
  maximumBudget: { type: Number, required: true, min: 1, validate: Number.isInteger },
  location: { type: String, required: true, trim: true, maxlength: 120 },
  preferredCondition: { type: String, enum: PUBLIC_BUYER_REQUEST_CONDITIONS, required: true },
  images: { type: [String], default: [], validate: (items) => items.length <= 5 },
  additionalRequirements: { type: String, default: "", maxlength: 1000 },
  status: { type: String, enum: PUBLIC_BUYER_REQUEST_STATUSES, default: "OPEN", index: true },
  expiresAt: { type: Date, required: true, index: true },
  offerCount: { type: Number, min: 0, default: 0 },
  acceptedOfferId: { type: mongoose.Schema.Types.ObjectId, ref: "PublicBuyerOffer", default: null },
  statusHistory: { type: [historySchema], default: [] },
}, { timestamps: true, collection: "publicBuyerRequests" });

schema.index({ status: 1, createdAt: -1 });
schema.index({ status: 1, category: 1, createdAt: -1 });
schema.index({ status: 1, location: 1, createdAt: -1 });
schema.index({ status: 1, maximumBudget: 1 });
schema.index({ buyerId:  1, createdAt: -1 });

export default mongoose.models.PublicBuyerRequest || mongoose.model("PublicBuyerRequest", schema);
