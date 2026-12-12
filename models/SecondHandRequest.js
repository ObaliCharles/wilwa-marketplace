import mongoose from "mongoose";
import { REQUEST_ACTIVE_STATUSES, REQUEST_STATUSES } from "@/lib/secondHandConfig";

const statusHistorySchema = new mongoose.Schema({
  from: { type: String, default: "" }, to: { type: String, required: true },
  changedBy: { type: String, required: true }, role: { type: String, enum: ["buyer", "seller", "admin", "system"], required: true },
  at: { type: Date, default: Date.now }, note: { type: String, default: "", maxlength: 500 },
}, { _id: false });
const requestSchema = new mongoose.Schema({
  reference: { type: String, required: true, unique: true },
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: "SecondHandListing", required: true },
  buyerId: { type: String, required: true }, sellerId: { type: String, required: true },
  priceAtRequest: { type: Number, required: true, min: 1 },
  status: { type: String, enum: REQUEST_STATUSES, default: "PENDING", index: true },
  buyerMessage: { type: String, default: "", maxlength: 1000 },
  contactMethodPreference: { type: String, enum: ["CALL", "WHATSAPP", "ANY"], default: "ANY" },
  sellerResponse: { type: String, default: "", maxlength: 500 },
  assignedAdminId: { type: String, default: "", index: true },
  adminNotes: [{ adminId: String, note: { type: String, maxlength: 2000 }, createdAt: { type: Date, default: Date.now } }],
  contactHistory: [{ adminId: String, party: { type: String, enum: ["BUYER", "SELLER"] }, method: { type: String, enum: ["CALL", "WHATSAPP", "OTHER"] }, outcome: String, createdAt: { type: Date, default: Date.now } }],
  statusHistory: { type: [statusHistorySchema], default: [] },
  sellerRespondedAt: { type: Date, default: null }, overdueFlaggedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null }, lastActionAt: { type: Date, default: Date.now },
  fulfillmentMethod: { type: String, enum: ["DIRECT"], default: "DIRECT" },
  inspectionStatus: { type: String, enum: ["NOT_REQUIRED"], default: "NOT_REQUIRED" },
  pickupLocationId: { type: mongoose.Schema.Types.ObjectId, default: null },
  inspectionNotes: { type: [String], default: [] }, commissionAmount: { type: Number, default: 0 },
}, { timestamps: true, collection: "secondHandRequests" });

requestSchema.index({ listingId: 1, status: 1 });
requestSchema.index({ buyerId: 1, createdAt: -1 });
requestSchema.index({ sellerId: 1, createdAt: -1 });
requestSchema.index({ status: 1, createdAt: 1 });
requestSchema.index({ buyerId: 1, listingId: 1, status: 1 }, { unique: true, partialFilterExpression: { status: { $in: REQUEST_ACTIVE_STATUSES } } });

export default mongoose.models.SecondHandRequest || mongoose.model("SecondHandRequest", requestSchema);

