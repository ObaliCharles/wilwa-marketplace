import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandRequest from "@/models/SecondHandRequest";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { serializeRequestForParty } from "@/lib/secondHandSerializers";
export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request); if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try { await connectDB(); const records = await SecondHandRequest.find({ sellerId }).sort({ createdAt: -1 }).limit(100).lean(); return NextResponse.json({ success: true, requests: records.map((item) => serializeRequestForParty(item, sellerId)) }); }
  catch (error) { console.error("Second-Hand seller requests failed", error); return NextResponse.json({ success: false, message: "Unable to load requests." }, { status: 500 }); }
}
