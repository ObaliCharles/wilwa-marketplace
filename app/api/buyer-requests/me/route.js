import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import PublicBuyerRequest from "@/models/PublicBuyerRequest";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";

export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const buyerId = await getRequestUserId(request); if (!buyerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try { await connectDB(); const requests = await PublicBuyerRequest.find({ buyerId }).sort({ createdAt: -1 }).limit(100).lean(); return NextResponse.json({ success: true, requests }); }
  catch (error) { console.error("My public buyer requests failed", error); return NextResponse.json({ success: false, message: "Unable to load your requests." }, { status: 500 }); }
}
