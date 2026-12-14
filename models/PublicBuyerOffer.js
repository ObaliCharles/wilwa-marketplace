import mongoose from "mongoose";
import { PUBLIC_BUYER_OFFER_STATUSES, LISTING_CONDITIONS } from "@/lib/secondHandConfig";

const schema = new mongoose.Schema({
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: "PublicBuyerRequest", required: true },
  sellerId: { type: String, required: true },
  offeredPrice: { type: Number, required: true, min: 1, validate: Number.isInteger },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 3000 },
  condition: { type: String, enum: LISTING_CONDITIONS, required: true },
  images: { type: [String], default: [], validate: (items) => items.length <= 8 },
  availability: { type: String, required: true, enum: ["IMMEDIATE", "WITHIN_3_DAYS", "WITHIN_1_WEEK", "WITHIN_2_WEEKS"] },
  message: { type: String, default: "", maxlength: 1000 },
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: "SecondHandListing", default: null },
  status: { type: String, enum: PUBLIC_BUYER_OFFER_STATUSES, default: "PENDING", index: true },
}, { timestamps: true, collection: "publicBuyerOffers" });

schema.index({ requestId: 1, createdAt: -1 });
schema.index({ sellerId: 1, createdAt: -1 });
schema.index({ requestId: 1, sellerId: 1 }, { unique: true, partialFilterExpression: { status: "PENDING" } });

export default mongoose.models.PublicBuyerOffer || mongoose.model("PublicBuyerOffer", schema);
