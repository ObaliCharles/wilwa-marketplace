import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import PublicBuyerOffer from "@/models/PublicBuyerOffer";
import PublicBuyerRequest from "@/models/PublicBuyerRequest";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";

export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request); if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try { await connectDB(); const offers = await PublicBuyerOffer.find({ sellerId }).sort({ createdAt: -1 }).limit(100).lean(); const requests = await PublicBuyerRequest.find({ _id: { $in: offers.map((offer) => offer.requestId) } }).select("title status maximumBudget location expiresAt").lean(); const map = new Map(requests.map((item) => [String(item._id), item])); return NextResponse.json({ success: true, offers: offers.map((item) => ({ ...item, request: map.get(String(item.requestId)) || null })) }); }
  catch (error) { console.error("Seller public offers failed", error); return NextResponse.json({ success: false, message: "Unable to load your offers." }, { status: 500 }); }
}
