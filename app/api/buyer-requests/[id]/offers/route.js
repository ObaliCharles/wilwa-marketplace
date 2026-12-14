import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/config/db";
import PublicBuyerRequest from "@/models/PublicBuyerRequest";
import PublicBuyerOffer from "@/models/PublicBuyerOffer";
import SecondHandListing from "@/models/SecondHandListing";
import SecondHandSellerRestriction from "@/models/SecondHandSellerRestriction";
import User from "@/models/User";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { isAllowedMarketplaceImage, PUBLIC_OFFER_MAX_IMAGES } from "@/lib/publicBuyerRequests";
import { sendSecondHandNotifications } from "@/lib/secondHand";
import { checkRateLimit, rateLimitResponse } from "@/lib/rateLimit";

const conditions = ["NEW_UNUSED", "LIKE_NEW", "GOOD", "FAIR", "FOR_PARTS"];
const availabilityOptions = ["IMMEDIATE", "WITHIN_3_DAYS", "WITHIN_1_WEEK", "WITHIN_2_WEEKS"];

export async function GET(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const buyerId = await getRequestUserId(request); const { id } = await params;
  if (!buyerId) return NextResponse.json({ success: false, message: "Sign in to view offers." }, { status: 401 });
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
  try {
    await connectDB(); const owned = await PublicBuyerRequest.exists({ _id: id, buyerId });
    if (!owned) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
    const offers = await PublicBuyerOffer.find({ requestId: id }).sort({ createdAt: -1 }).lean();
    const sellers = await User.find({ _id: { $in: offers.map((offer) => offer.sellerId) } }).select("name imageUrl businessName sellerRatingSummary").lean();
    const sellerMap = new Map(sellers.map((seller) => [seller._id, seller]));
    return NextResponse.json({ success: true, offers: offers.map((offer) => ({ ...offer, seller: sellerMap.get(offer.sellerId) || null })) });
  } catch (error) { console.error("Buyer request offers failed", error); return NextResponse.json({ success: false, message: "Unable to load offers." }, { status: 500 }); }
}

export async function POST(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request); const { id } = await params;
  if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to submit an offer." }, { status: 401 });
  const rate = checkRateLimit(`public-buyer-offer:${sellerId}`, { limit: 20, windowMs: 60 * 60 * 1000 });
  if (!rate.allowed) return NextResponse.json(rateLimitResponse(rate.retryAfterSeconds), { status: 429 });
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
  try {
    const body = await request.json(); const price = Number(body.offeredPrice); const description = typeof body.description === "string" ? body.description.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : ""; const images = Array.isArray(body.images) ? body.images : [];
    if (!Number.isInteger(price) || price < 1 || price > 1000000000 || description.length < 10 || description.length > 3000 || !conditions.includes(body.condition) || !availabilityOptions.includes(body.availability) || message.length > 1000 || images.length > PUBLIC_OFFER_MAX_IMAGES || images.some((image) => !isAllowedMarketplaceImage(image))) return NextResponse.json({ success: false, message: "Check the offer price, description, condition, availability and photos." }, { status: 400 });
    await connectDB();
    const [item, seller, restriction] = await Promise.all([PublicBuyerRequest.findOne({ _id: id, status: "OPEN", expiresAt: { $gt: new Date() } }).select("buyerId title maximumBudget").lean(), User.findById(sellerId).select("accountStatus").lean(), SecondHandSellerRestriction.exists({ sellerId, suspended: true })]);
    if (!item) return NextResponse.json({ success: false, message: "This request is no longer accepting offers." }, { status: 409 });
    if (item.buyerId === sellerId) return NextResponse.json({ success: false, message: "You cannot offer on your own request." }, { status: 403 });
    if (!seller || seller.accountStatus === "suspended" || restriction) return NextResponse.json({ success: false, message: "Your account cannot submit offers." }, { status: 403 });
    let listingId = null;
    if (body.listingId) {
      if (!mongoose.isValidObjectId(String(body.listingId))) return NextResponse.json({ success: false, message: "Invalid Wilwa listing." }, { status: 400 });
      const listing = await SecondHandListing.findOne({ _id: body.listingId, sellerId, status: "ACTIVE", expiresAt: { $gt: new Date() } }).select("_id").lean();
      if (!listing) return NextResponse.json({ success: false, message: "Choose one of your active Second-Hand listings." }, { status: 400 });
      listingId = listing._id;
    }
    // Claim one offer slot atomically before inserting. A unique index on
    // (requestId, sellerId) while status=PENDING prevents duplicate active
    // offers from concurrent submissions by this seller.
    const claim = await PublicBuyerRequest.updateOne({ _id: id, status: "OPEN", expiresAt: { $gt: new Date() } }, { $inc: { offerCount: 1 } });
    if (!claim.modifiedCount) {
      return NextResponse.json({ success: false, message: "The buyer request closed before your offer could be posted." }, { status: 409 });
    }
    let offer;
    try {
      offer = await PublicBuyerOffer.create({ requestId: id, sellerId, offeredPrice: price, description, condition: body.condition, images, availability: body.availability, message, listingId, status: "PENDING" });
    } catch (error) {
      await PublicBuyerRequest.updateOne({ _id: id, offerCount: { $gt: 0 } }, { $inc: { offerCount: -1 } });
      throw error;
    }
    // Close/accept may have raced between the initial eligibility check and
    // inserting the offer. Keep the count and offer state consistent.
    const stillOpen = await PublicBuyerRequest.exists({ _id: id, status: "OPEN", expiresAt: { $gt: new Date() } });
    if (!stillOpen) {
      const withdrawn = await PublicBuyerOffer.updateOne({ _id: offer._id, status: "PENDING" }, { $set: { status: "UNAVAILABLE" } });
      if (withdrawn.modifiedCount) await PublicBuyerRequest.updateOne({ _id: id, offerCount: { $gt: 0 } }, { $inc: { offerCount: -1 } });
      return NextResponse.json({ success: false, message: "The buyer request closed before your offer could be posted." }, { status: 409 });
    }
    await sendSecondHandNotifications([{ userId: item.buyerId, title: "New offer on your buyer request", message: `A seller submitted an offer for “${item.title}”.`, ctaPath: `/buyer-requests/${id}` }]);
    return NextResponse.json({ success: true, offer: { _id: String(offer._id), status: offer.status } }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) return NextResponse.json({ success: false, message: "You already have an active offer on this request." }, { status: 409 });
    console.error("Buyer request offer submit failed", error); return NextResponse.json({ success: false, message: "Unable to submit offer." }, { status: 500 });
  }
}
