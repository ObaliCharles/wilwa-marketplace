import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { deactivateListingRequests } from "@/lib/secondHand";
import SecondHandRequest from "@/models/SecondHandRequest";

export async function POST(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request); const { id } = await params;
  if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try {
    await connectDB();
    const now = new Date();
    const listing = await SecondHandListing.findOneAndUpdate({ _id: id, sellerId, status: "ACTIVE" }, { $set: { status: "SOLD", soldAt: now }, $push: { statusHistory: { from: "ACTIVE", to: "SOLD", changedBy: sellerId, role: "seller", at: now, note: "Seller confirmed sale" } } }, { new: true });
    if (!listing) return NextResponse.json({ success: false, message: "Listing is not active." }, { status: 409 });
    const openRequests = await SecondHandRequest.find({ listingId: listing._id, status: { $in: ["PENDING", "SELLER_CONTACTED", "SELLER_CONFIRMED", "COORDINATING"] } }).select("_id status").lean();
    for (const item of openRequests) await SecondHandRequest.findOneAndUpdate({ _id: item._id, status: item.status }, { $set: { status: "UNAVAILABLE", lastActionAt: now }, $push: { statusHistory: { from: item.status, to: "UNAVAILABLE", changedBy: sellerId, role: "seller", at: now, note: "Seller marked listing sold" } } });
    return NextResponse.json({ success: true });
  } catch (error) { console.error("Second-Hand mark sold failed", error); return NextResponse.json({ success: false, message: "Unable to mark sold." }, { status: 500 }); }
}
