import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/config/db";
import PublicBuyerRequest from "@/models/PublicBuyerRequest";
import PublicBuyerOffer from "@/models/PublicBuyerOffer";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { sendSecondHandNotifications } from "@/lib/secondHand";

export async function PATCH(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const actorId = await getRequestUserId(request); const { id } = await params;
  if (!actorId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Offer not found." }, { status: 404 });
  try {
    const body = await request.json(); await connectDB();
    const offer = await PublicBuyerOffer.findById(id).lean();
    if (!offer) return NextResponse.json({ success: false, message: "Offer not found." }, { status: 404 });
    const item = await PublicBuyerRequest.findById(offer.requestId).select("buyerId title status expiresAt acceptedOfferId").lean();
    if (!item) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
    if (body.action === "accept") {
      if (item.buyerId !== actorId) return NextResponse.json({ success: false, message: "Only the buyer can accept offers." }, { status: 403 });
      if (offer.status !== "PENDING" || item.status !== "OPEN" || item.expiresAt <= new Date()) return NextResponse.json({ success: false, message: "This offer is no longer available." }, { status: 409 });
      const now = new Date();
      const claimed = await PublicBuyerRequest.findOneAndUpdate({ _id: item._id, buyerId: actorId, status: "OPEN", acceptedOfferId: null, expiresAt: { $gt: now } }, { $set: { status: "OFFER_ACCEPTED", acceptedOfferId: offer._id }, $push: { statusHistory: { from: "OPEN", to: "OFFER_ACCEPTED", changedBy: actorId, role: "buyer", note: "Buyer accepted a seller offer", at: now } } }, { new: true });
      if (!claimed) return NextResponse.json({ success: false, message: "Another offer was already accepted or the request closed." }, { status: 409 });
      const accepted = await PublicBuyerOffer.findOneAndUpdate({ _id: offer._id, requestId: item._id, status: "PENDING" }, { $set: { status: "ACCEPTED" } }, { new: true });
      if (!accepted) {
        await PublicBuyerRequest.updateOne({ _id: item._id, buyerId: actorId, status: "OFFER_ACCEPTED", acceptedOfferId: offer._id }, { $set: { status: "OPEN", acceptedOfferId: null }, $push: { statusHistory: { from: "OFFER_ACCEPTED", to: "OPEN", changedBy: "system", role: "system", note: "Acceptance could not be completed; request reopened", at: new Date() } } });
        return NextResponse.json({ success: false, message: "Offer changed before it could be accepted. Refresh and try again." }, { status: 409 });
      }
      const competing = await PublicBuyerOffer.find({ requestId: item._id, _id: { $ne: offer._id }, status: "PENDING" }).select("sellerId").lean();
      await PublicBuyerOffer.updateMany({ requestId: item._id, _id: { $ne: offer._id }, status: "PENDING" }, { $set: { status: "UNAVAILABLE" } });
      await sendSecondHandNotifications([
        { userId: offer.sellerId, title: "Your offer was accepted", message: `The buyer accepted your offer for “${item.title}”. Coordinate directly through Wilwa.`, ctaPath: `/buyer-requests/${item._id}` },
        ...[...new Set(competing.map((entry) => entry.sellerId))].map((userId) => ({ userId, title: "Buyer request offer update", message: `The buyer selected another offer for “${item.title}”.`, ctaPath: `/buyer-requests/${item._id}` })),
      ]);
      return NextResponse.json({ success: true, request: claimed, offer: accepted });
    }
    if (body.action === "decline") {
      if (item.buyerId !== actorId) return NextResponse.json({ success: false, message: "Only the buyer can decline offers." }, { status: 403 });
      if (item.status !== "OPEN" || offer.status !== "PENDING") return NextResponse.json({ success: false, message: "This offer cannot be declined now." }, { status: 409 });
      const changed = await PublicBuyerOffer.findOneAndUpdate({ _id: id, requestId: item._id, status: "PENDING" }, { $set: { status: "DECLINED" } }, { new: true });
      if (!changed) return NextResponse.json({ success: false, message: "Offer changed already." }, { status: 409 });
      await sendSecondHandNotifications([{ userId: offer.sellerId, title: "Buyer declined your offer", message: `The buyer declined your offer for “${item.title}”.`, ctaPath: "/seller/offers" }]);
      return NextResponse.json({ success: true, offer: changed });
    }
    if (body.action === "withdraw") {
      if (offer.sellerId !== actorId) return NextResponse.json({ success: false, message: "You can only withdraw your own offer." }, { status: 403 });
      if (item.status !== "OPEN" || offer.status !== "PENDING") return NextResponse.json({ success: false, message: "This offer can no longer be withdrawn." }, { status: 409 });
      const changed = await PublicBuyerOffer.findOneAndUpdate({ _id: id, sellerId: actorId, status: "PENDING" }, { $set: { status: "WITHDRAWN" } }, { new: true });
      if (!changed) return NextResponse.json({ success: false, message: "Offer changed already." }, { status: 409 });
      await sendSecondHandNotifications([{ userId: item.buyerId, title: "Seller withdrew an offer", message: `A seller withdrew their offer for “${item.title}”.`, ctaPath: `/buyer-requests/${item._id}` }]);
      return NextResponse.json({ success: true, offer: changed });
    }
    return NextResponse.json({ success: false, message: "Invalid offer action." }, { status: 400 });
  } catch (error) { console.error("Buyer request offer update failed", error); return NextResponse.json({ success: false, message: "Unable to update offer." }, { status: 500 }); }
}
