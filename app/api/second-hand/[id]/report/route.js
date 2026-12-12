import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
import SecondHandReport from "@/models/SecondHandReport";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";

export async function POST(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const reporterId = await getRequestUserId(request); const { id } = await params;
  if (!reporterId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try {
    const body = await request.json(); await connectDB();
    if (!["FAKE_PRODUCT", "INCORRECT_DESCRIPTION", "MISLEADING_PHOTOS", "SUSPICIOUS_SELLER", "ALREADY_SOLD"].includes(body.reason)) return NextResponse.json({ success: false, message: "Choose a valid report reason." }, { status: 400 });
    const listing = await SecondHandListing.findById(id).select("_id").lean();
    if (!listing) return NextResponse.json({ success: false, message: "Listing not found." }, { status: 404 });
    await SecondHandReport.create({ listingId: id, reporterId, reason: body.reason, details: typeof body.details === "string" ? body.details.trim().slice(0, 1000) : "" });
    await SecondHandListing.updateOne({ _id: id }, { $inc: { "flags.reportCount": 1 } });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) return NextResponse.json({ success: false, message: "You already reported this listing." }, { status: 409 });
    console.error("Second-Hand report failed", error); return NextResponse.json({ success: false, message: "Unable to submit report." }, { status: 500 });
  }
}
