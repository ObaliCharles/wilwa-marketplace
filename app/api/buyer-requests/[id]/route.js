import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/config/db";
import PublicBuyerRequest from "@/models/PublicBuyerRequest";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { normalizePublicRequestInput } from "@/lib/publicBuyerRequests";
import { sendSecondHandNotifications } from "@/lib/secondHand";

export async function GET(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const { id } = await params; if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
  try {
    await connectDB();
    const item = await PublicBuyerRequest.findOne({ _id: id, $or: [{ status: "OPEN", expiresAt: { $gt: new Date() } }, { status: { $in: ["OFFER_ACCEPTED", "CLOSED", "FULFILLED", "EXPIRED"] } }] }).select("-buyerId").lean();
    if (!item) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
    return NextResponse.json({ success: true, request: item });
  } catch (error) { console.error("Public buyer request detail failed", error); return NextResponse.json({ success: false, message: "Unable to load request." }, { status: 500 }); }
}

export async function PATCH(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const buyerId = await getRequestUserId(request); const { id } = await params;
  if (!buyerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
  try {
    const body = await request.json(); await connectDB();
    const current = await PublicBuyerRequest.findOne({ _id: id, buyerId, status: "OPEN", expiresAt: { $gt: new Date() } }).select("status offerCount").lean();
    if (!current) return NextResponse.json({ success: false, message: "Only your open request can be edited or closed." }, { status: 404 });
    if (body.action === "close") {
      const now = new Date();
      const closed = await PublicBuyerRequest.findOneAndUpdate({ _id: id, buyerId, status: "OPEN", expiresAt: { $gt: now } }, { $set: { status: "CLOSED" }, $push: { statusHistory: { from: "OPEN", to: "CLOSED", changedBy: buyerId, role: "buyer", note: "Closed by buyer", at: now } } }, { new: true });
      if (!closed) return NextResponse.json({ success: false, message: "Request changed already." }, { status: 409 });
      const Offer = (await import("@/models/PublicBuyerOffer")).default;
      const sellers = await Offer.distinct("sellerId", { requestId: id, status: "PENDING" });
      const offers = await Offer.updateMany({ requestId: id, status: "PENDING" }, { $set: { status: "UNAVAILABLE" } });
      if (offers.modifiedCount) {
        await sendSecondHandNotifications(sellers.map((userId) => ({ userId, title: "Buyer request closed", message: `The buyer closed “${closed.title}”.`, ctaPath: `/buyer-requests/${id}` })));
      }
      return NextResponse.json({ success: true, request: closed });
    }
    if (current.offerCount > 0) return NextResponse.json({ success: false, message: "Requests with offers cannot be edited. Close the request and publish a new one so sellers can review the updated details." }, { status: 409 });
    // The account editor sends only editable fields. Merge with the stored
    // values first so omitted fields remain intact and server validation still
    // applies to the complete request.
    const existing = await PublicBuyerRequest.findOne({ _id: id, buyerId, status: "OPEN", expiresAt: { $gt: new Date() } }).lean();
    if (!existing) return NextResponse.json({ success: false, message: "Only your open request can be edited or closed." }, { status: 404 });
    const parsed = normalizePublicRequestInput({ ...existing, ...body, expiryDays: body.expiryDays || Math.max(3, Math.ceil((new Date(existing.expiresAt) - Date.now()) / 86400000)) });
    if (!parsed.ok) return NextResponse.json({ success: false, message: parsed.message }, { status: 400 });
    const { expiryDays, ...values } = parsed.value; const now = new Date();
    const updated = await PublicBuyerRequest.findOneAndUpdate({ _id: id, buyerId, status: "OPEN", expiresAt: { $gt: now } }, { $set: { ...values, expiresAt: new Date(now.getTime() + expiryDays * 86400000) }, $push: { statusHistory: { from: "OPEN", to: "OPEN", changedBy: buyerId, role: "buyer", note: "Request updated", at: now } } }, { new: true, runValidators: true });
    if (!updated) return NextResponse.json({ success: false, message: "Request changed already." }, { status: 409 });
    return NextResponse.json({ success: true, request: updated });
  } catch (error) {
    console.error("Public buyer request update failed", error);
    if (error?.name === "ValidationError" || error?.name === "CastError") return NextResponse.json({ success: false, message: "Some request details are invalid. Review the fields and try again." }, { status: 400 });
    return NextResponse.json({ success: false, message: "Unable to update request." }, { status: 500 });
  }
}
