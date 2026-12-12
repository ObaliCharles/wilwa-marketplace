import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request); if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try { await connectDB(); const listings = await SecondHandListing.find({ sellerId }).sort({ updatedAt: -1 }).lean(); return NextResponse.json({ success: true, listings }); }
  catch (error) { console.error("Second-Hand my listings failed", error); return NextResponse.json({ success: false, message: "Unable to load your listings." }, { status: 500 }); }
}
