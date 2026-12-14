import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/config/db";
import PublicBuyerRequest from "@/models/PublicBuyerRequest";
import PublicBuyerOffer from "@/models/PublicBuyerOffer";
import User from "@/models/User";
import PublicBuyerRequestReport from "@/models/PublicBuyerRequestReport";
import { getRequestUserId } from "@/lib/requestAuth";
import authAdmin from "@/lib/authAdmin";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";

export async function GET(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  const { id } = await params; if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
  try { await connectDB(); const item = await PublicBuyerRequest.findById(id).lean(); if (!item) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 }); const [buyer, offers, reports] = await Promise.all([User.findById(item.buyerId).select("name email phoneNumber").lean(), PublicBuyerOffer.find({ requestId: id }).sort({ createdAt: -1 }).lean(), PublicBuyerRequestReport.find({ requestId: id }).sort({ createdAt: -1 }).lean()]); const sellers = await User.find({ _id: { $in: offers.map((offer) => offer.sellerId) } }).select("name email phoneNumber businessName sellerRatingSummary").lean(); const sellerMap = new Map(sellers.map((seller) => [seller._id, seller])); return NextResponse.json({ success: true, request: item, buyer, reports, offers: offers.map((offer) => ({ ...offer, seller: sellerMap.get(offer.sellerId) || null })) }); }
  catch (error) { console.error("Admin buyer request detail failed", error); return NextResponse.json({ success: false, message: "Unable to load request details." }, { status: 500 }); }
}
