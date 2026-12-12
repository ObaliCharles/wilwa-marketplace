import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandReport from "@/models/SecondHandReport";
import { getRequestUserId } from "@/lib/requestAuth";
import authAdmin from "@/lib/authAdmin";
import { isSecondHandEnabled, SECOND_HAND_LIMITS } from "@/lib/secondHandConfig";
import SecondHandListing from "@/models/SecondHandListing";
export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try { await connectDB(); const reports = await SecondHandReport.find().sort({ createdAt: -1 }).limit(200).lean(); return NextResponse.json({ success: true, reports }); }
  catch (error) { console.error("Second-Hand reports failed", error); return NextResponse.json({ success: false, message: "Unable to load reports." }, { status: 500 }); }
}
export async function PATCH(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try { const body = await request.json(); await connectDB(); if (!["REVIEWED", "DISMISSED", "ACTION_TAKEN"].includes(body.status)) return NextResponse.json({ success: false, message: "Invalid report status." }, { status: 400 }); const report = await SecondHandReport.findByIdAndUpdate(body.id, { $set: { status: body.status, adminNotes: String(body.adminNotes || "").slice(0, 2000) } }, { new: true }); if (!report) return NextResponse.json({ success: false, message: "Report not found." }, { status: 404 }); if (body.status === "ACTION_TAKEN") { const listing = await SecondHandListing.findById(report.listingId).select("sellerId").lean(); const sellerListings = listing ? await SecondHandListing.find({ sellerId: listing.sellerId }).select("_id").lean() : []; const upheld = await SecondHandReport.countDocuments({ listingId: { $in: sellerListings.map((item) => item._id) }, status: "ACTION_TAKEN" }); if (upheld >= SECOND_HAND_LIMITS.upheldReportFlagCount) await SecondHandListing.updateMany({ sellerId: listing.sellerId }, { $set: { "flags.isSuspicious": true } }); } return NextResponse.json({ success: true, report }); }
  catch (error) { console.error("Second-Hand report update failed", error); return NextResponse.json({ success: false, message: "Unable to update report." }, { status: 500 }); }
}
