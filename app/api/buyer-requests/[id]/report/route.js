import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/config/db";
import PublicBuyerRequest from "@/models/PublicBuyerRequest";
import PublicBuyerRequestReport from "@/models/PublicBuyerRequestReport";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { getSecondHandAdminIds, sendSecondHandNotifications } from "@/lib/secondHand";
import { checkRateLimit, rateLimitResponse } from "@/lib/rateLimit";

export async function POST(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const reporterId = await getRequestUserId(request); const { id } = await params;
  if (!reporterId) return NextResponse.json({ success: false, message: "Sign in to report a request." }, { status: 401 });
  const rate = checkRateLimit(`public-buyer-request-report:${reporterId}`, { limit: 10, windowMs: 60 * 60 * 1000 });
  if (!rate.allowed) return NextResponse.json(rateLimitResponse(rate.retryAfterSeconds), { status: 429 });
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
  try { const body = await request.json(); if (!["SPAM", "MISLEADING", "PROHIBITED", "SCAM", "OTHER"].includes(body.reason)) return NextResponse.json({ success: false, message: "Choose a report reason." }, { status: 400 }); await connectDB(); const item = await PublicBuyerRequest.findOne({ _id: id, status: { $ne: "SUSPENDED" } }).select("buyerId title").lean(); if (!item) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 }); if (item.buyerId === reporterId) return NextResponse.json({ success: false, message: "You cannot report your own request." }, { status: 400 }); const report = await PublicBuyerRequestReport.create({ requestId: id, reporterId, reason: body.reason, details: String(body.details || "").trim().slice(0, 1000) }); await sendSecondHandNotifications((await getSecondHandAdminIds()).map((userId) => ({ userId, title: "Public buyer request reported", message: `“${item.title}” was reported for ${body.reason.toLowerCase()}.`, ctaPath: `/admin/buyer-requests/${id}` }))); return NextResponse.json({ success: true, reportId: String(report._id) }, { status: 201 }); }
  catch (error) { if (error?.code === 11000) return NextResponse.json({ success: false, message: "You already reported this request." }, { status: 409 }); console.error("Public request report failed", error); return NextResponse.json({ success: false, message: "Unable to submit report." }, { status: 500 }); }
}
