import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
import SecondHandSellerRestriction from "@/models/SecondHandSellerRestriction";
import SecondHandRequest from "@/models/SecondHandRequest";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled, SECOND_HAND_LIMITS } from "@/lib/secondHandConfig";
import { sendSecondHandNotifications } from "@/lib/secondHand";

export async function POST(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request); const { id } = await params;
  if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try {
    await connectDB();
    if (await SecondHandSellerRestriction.exists({ sellerId, suspended: true })) return NextResponse.json({ success: false, message: "Your Second-Hand selling access is paused." }, { status: 403 });
    const now = new Date();
    const listing = await SecondHandListing.findOneAndUpdate({ _id: id, sellerId, status: "EXPIRED" }, { $set: { status: "ACTIVE", publishedAt: now, expiresAt: new Date(now.getTime() + SECOND_HAND_LIMITS.listingDays * 86400000) }, $push: { statusHistory: { from: "EXPIRED", to: "ACTIVE", changedBy: sellerId, role: "seller", at: now, note: "Renewed" } } }, { new: true });
    if (!listing) return NextResponse.json({ success: false, message: "Only expired listings can be renewed." }, { status: 409 });
    await SecondHandRequest.updateMany({ listingId: listing._id, status: "EXPIRED" }, { $set: { status: "UNAVAILABLE", lastActionAt: now }, $push: { statusHistory: { from: "EXPIRED", to: "UNAVAILABLE", changedBy: sellerId, role: "seller", at: now, note: "Listing renewed; submit a new interest request" } } });
    await sendSecondHandNotifications([{ userId: sellerId, title: "Listing renewed", message: "Your item is active again.", ctaPath: "/account/second-hand" }]);
    return NextResponse.json({ success: true, status: listing.status });
  } catch (error) { console.error("Second-Hand renew failed", error); return NextResponse.json({ success: false, message: "Unable to renew listing." }, { status: 500 }); }
}
