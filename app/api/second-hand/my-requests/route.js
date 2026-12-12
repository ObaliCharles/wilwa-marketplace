import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandRequest from "@/models/SecondHandRequest";
import SecondHandListing from "@/models/SecondHandListing";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { serializeRequestForParty } from "@/lib/secondHandSerializers";
export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const buyerId = await getRequestUserId(request); if (!buyerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try {
    await connectDB();
    const records = await SecondHandRequest.find({ buyerId }).sort({ createdAt: -1 }).limit(100).lean();
    const listings = await SecondHandListing.find({ _id: { $in: records.map((item) => item.listingId) } }).select("title price images location").lean();
    const byId = new Map(listings.map((item) => [String(item._id), item]));
    return NextResponse.json({ success: true, requests: records.map((item) => ({ ...serializeRequestForParty(item, buyerId), listing: byId.get(String(item.listingId)) || null })) });
  }
  catch (error) { console.error("Second-Hand buyer requests failed", error); return NextResponse.json({ success: false, message: "Unable to load requests." }, { status: 500 }); }
}

