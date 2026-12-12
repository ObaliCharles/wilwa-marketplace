import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
import SecondHandRequest from "@/models/SecondHandRequest";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled, REQUEST_TRANSITIONS } from "@/lib/secondHandConfig";
import { deactivateListingRequests, getSecondHandAdminIds, sendSecondHandNotifications, transitionRequest } from "@/lib/secondHand";
import { serializeRequestForParty } from "@/lib/secondHandSerializers";

export async function PATCH(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const actorId = await getRequestUserId(request); const { id } = await params;
  if (!actorId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try {
    const body = await request.json(); await connectDB();
    const record = await SecondHandRequest.findById(id).select("buyerId sellerId listingId status").lean();
    if (!record || (record.buyerId !== actorId && record.sellerId !== actorId)) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
    const role = record.buyerId === actorId ? "buyer" : "seller";
    const allowed = role === "buyer" ? ["CANCELLED"] : ["SELLER_CONFIRMED", "DECLINED", "UNAVAILABLE"];
    if (!allowed.includes(body.status) || !(REQUEST_TRANSITIONS[record.status] || []).includes(body.status)) return NextResponse.json({ success: false, message: "This request status change is not allowed." }, { status: 400 });
    const targetStatus = role === "seller" && body.status === "SELLER_CONFIRMED" ? "PENDING" : body.status;
    const responseText = String(body.message || (body.status === "SELLER_CONFIRMED" ? "Still available" : "")).slice(0, 500);
    const result = await transitionRequest({ requestId: id, from: record.status, to: targetStatus, actorId, role, note: role === "seller" ? responseText : "Cancelled by buyer", extraSet: role === "seller" ? { sellerRespondedAt: new Date(), sellerResponse: responseText, historyTo: body.status } : {} });
    if (!result.ok) return NextResponse.json({ success: false, message: result.error }, { status: 409 });
    if (role === "seller") await sendSecondHandNotifications([
      { userId: record.buyerId, title: "Seller updated your request", message: body.status === "SELLER_CONFIRMED" ? "The seller says the item is still available. Wilwa will coordinate with you." : `Your request is now ${body.status.toLowerCase().replaceAll("_", " ")}.` },
      ...(await getSecondHandAdminIds()).map((userId) => ({ userId, title: "Seller responded to a request", message: `Request ${result.request.reference}: ${body.status === "SELLER_CONFIRMED" ? "seller says item is still available" : body.status.toLowerCase().replaceAll("_", " ")}.`, ctaPath: "/admin/second-hand" })),
    ]);
    if (body.status === "UNAVAILABLE") await SecondHandListing.updateOne({ _id: record.listingId }, { $inc: { "flags.unavailableOutcomes": 1 } });
    const fresh = await SecondHandRequest.findById(id).lean();
    if (body.status === "UNAVAILABLE" && (await SecondHandListing.findById(record.listingId).select("flags.unavailableOutcomes").lean())?.flags?.unavailableOutcomes >= 3) await SecondHandListing.updateOne({ _id: record.listingId }, { $set: { "flags.isSuspicious": true } });
    return NextResponse.json({ success: true, request: serializeRequestForParty(fresh, actorId) });
  } catch (error) { console.error("Second-Hand request transition failed", error); return NextResponse.json({ success: false, message: "Unable to update request." }, { status: 500 }); }
}
