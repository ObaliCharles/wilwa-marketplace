import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
import SecondHandRequest from "@/models/SecondHandRequest";
import User from "@/models/User";
import { getRequestUserId } from "@/lib/requestAuth";
import { checkRateLimit, rateLimitResponse } from "@/lib/rateLimit";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { canSubmitInterest, getSecondHandAdminIds, nextSecondHandReference, sendSecondHandNotifications } from "@/lib/secondHand";

export async function POST(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const buyerId = await getRequestUserId(request); const { id } = await params;
  if (!buyerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  const rate = checkRateLimit(`second-hand-interest:${buyerId}`, { limit: 5, windowMs: 60 * 60 * 1000 });
  if (!rate.allowed) return NextResponse.json(rateLimitResponse(rate.retryAfterSeconds), { status: 429 });
  try {
    const body = await request.json(); await connectDB();
    const [listing, buyer] = await Promise.all([SecondHandListing.findById(id), User.findById(buyerId).select("name phoneNumber").lean()]);
    if (!canSubmitInterest(listing)) return NextResponse.json({ success: false, message: "This listing is no longer available." }, { status: 404 });
    if (String(listing.sellerId) === String(buyerId)) return NextResponse.json({ success: false, message: "You cannot request your own listing." }, { status: 400 });
    if (!buyer?.phoneNumber) return NextResponse.json({ success: false, message: "Add a phone number to your profile before requesting this item." }, { status: 400 });
    const reference = await nextSecondHandReference();
    const requestRecord = await SecondHandRequest.create({
      reference, listingId: listing._id, buyerId, sellerId: listing.sellerId, priceAtRequest: listing.price,
      buyerMessage: typeof body.message === "string" ? body.message.trim().slice(0, 1000) : "",
      contactMethodPreference: ["CALL", "WHATSAPP", "ANY"].includes(body.contactMethodPreference) ? body.contactMethodPreference : "ANY",
      statusHistory: [{ from: "", to: "PENDING", changedBy: buyerId, role: "buyer", note: "Interest request submitted" }],
    });
    await sendSecondHandNotifications([
      { userId: listing.sellerId, title: "New buyer interest", message: `A buyer is interested in “${listing.title}”. Wilwa will coordinate the request.`, ctaPath: "/account/second-hand?tab=requests" },
      ...(await getSecondHandAdminIds()).map((userId) => ({ userId, title: "New Second-Hand interest", message: `A buyer submitted request ${reference}.`, ctaPath: "/admin/second-hand" })),
    ]);
    return NextResponse.json({ success: true, request: { _id: String(requestRecord._id), reference, status: requestRecord.status } }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) return NextResponse.json({ success: false, message: "You already have an active request for this item." }, { status: 409 });
    console.error("Second-Hand interest failed", error); return NextResponse.json({ success: false, message: "Unable to submit your request." }, { status: 500 });
  }
}
