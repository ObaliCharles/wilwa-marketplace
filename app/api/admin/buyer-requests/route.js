import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import PublicBuyerRequest from "@/models/PublicBuyerRequest";
import PublicBuyerOffer from "@/models/PublicBuyerOffer";
import PublicBuyerRequestReport from "@/models/PublicBuyerRequestReport";
import { getRequestUserId } from "@/lib/requestAuth";
import authAdmin from "@/lib/authAdmin";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { sendSecondHandNotifications } from "@/lib/secondHand";

const authorize = async (request) => { const adminId = await getRequestUserId(request); return adminId && await authAdmin(adminId) ? adminId : null; };

export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await authorize(request); if (!adminId) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try {
    await connectDB(); const params = new URL(request.url).searchParams; const page = Math.max(1, Number(params.get("page")) || 1); const limit = Math.min(50, Math.max(1, Number(params.get("limit")) || 20));
    const status = params.get("status") || "ALL"; const filter = {};
    if (status !== "ALL") { if (!["OPEN", "OFFER_ACCEPTED", "CLOSED", "SUSPENDED", "FULFILLED", "EXPIRED"].includes(status)) return NextResponse.json({ success: false, message: "Invalid status filter." }, { status: 400 }); filter.status = status; }
    const q = (params.get("q") || "").trim().slice(0, 100); if (q) { const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); filter.$or = [{ title: new RegExp(escaped, "i") }, { category: new RegExp(escaped, "i") }, { location: new RegExp(escaped, "i") }]; }
    const [requests, total, counts, totalOffers, reports] = await Promise.all([PublicBuyerRequest.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), PublicBuyerRequest.countDocuments(filter), PublicBuyerRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]), PublicBuyerOffer.countDocuments(), PublicBuyerRequestReport.aggregate([{ $match: { status: "OPEN" } }, { $group: { _id: null, count: { $sum: 1 } } }])]);
    const openReports = reports[0]?.count || 0;
    return NextResponse.json({ success: true, requests, total, page, pages: Math.max(1, Math.ceil(total / limit)), summary: { total: counts.reduce((sum, row) => sum + row.count, 0), open: counts.find((row) => row._id === "OPEN")?.count || 0, withOffers: await PublicBuyerRequest.countDocuments({ offerCount: { $gt: 0 } }), accepted: counts.find((row) => row._id === "OFFER_ACCEPTED")?.count || 0, fulfilled: counts.find((row) => row._id === "FULFILLED")?.count || 0, expired: counts.find((row) => row._id === "EXPIRED")?.count || 0, offers: totalOffers, openReports } });
  } catch (error) { console.error("Admin public buyer requests failed", error); return NextResponse.json({ success: false, message: "Unable to load public buyer requests." }, { status: 500 }); }
}

export async function PATCH(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await authorize(request); if (!adminId) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try {
    const body = await request.json(); const id = String(body.id || ""); const action = String(body.action || "");
    if (!id || !["suspend", "restore", "close", "fulfill", "review-report", "dismiss-report", "uphold-report"].includes(action)) return NextResponse.json({ success: false, message: "Invalid moderation action." }, { status: 400 });
    await connectDB(); const current = await PublicBuyerRequest.findById(id).select("buyerId status title expiresAt").lean(); if (!current) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
    if (["review-report", "dismiss-report", "uphold-report"].includes(action)) {
      const reportStatus = action === "review-report" ? "REVIEWED" : action === "dismiss-report" ? "DISMISSED" : "ACTION_TAKEN";
      const report = await PublicBuyerRequestReport.findOneAndUpdate({ _id: body.reportId, requestId: id, status: "OPEN" }, { $set: { status: reportStatus, adminNotes: String(body.note || "").trim().slice(0, 1000) } }, { new: true });
      if (!report) return NextResponse.json({ success: false, message: "Open report not found." }, { status: 404 });
      return NextResponse.json({ success: true, report });
    }
    const to = action === "suspend" ? "SUSPENDED" : action === "restore" ? (current.expiresAt > new Date() ? "OPEN" : "EXPIRED") : action === "close" ? "CLOSED" : "FULFILLED";
    const allowed = action === "restore" ? current.status === "SUSPENDED" : action === "suspend" ? current.status === "OPEN" : action === "fulfill" ? current.status === "OFFER_ACCEPTED" : ["OPEN", "OFFER_ACCEPTED", "SUSPENDED"].includes(current.status);
    if (!allowed) return NextResponse.json({ success: false, message: "This request cannot be changed from its current status." }, { status: 409 });
    const now = new Date(); const updated = await PublicBuyerRequest.findOneAndUpdate({ _id: id, status: current.status }, { $set: { status: to }, $push: { statusHistory: { from: current.status, to, changedBy: adminId, role: "admin", note: `Admin ${action} request`, at: now } } }, { new: true });
    if (!updated) return NextResponse.json({ success: false, message: "Request changed already." }, { status: 409 });
    if (action !== "restore") {
      const sellers = await PublicBuyerOffer.find({ requestId: id, status: "PENDING" }).distinct("sellerId");
      await PublicBuyerOffer.updateMany({ requestId: id, status: "PENDING" }, { $set: { status: "UNAVAILABLE" } });
      await sendSecondHandNotifications(sellers.map((userId) => ({ userId, title: "Buyer request no longer available", message: `The request “${current.title}” is no longer accepting offers.`, ctaPath: "/seller/offers" })));
    } else if (to === "OPEN") {
      const sellers = await PublicBuyerOffer.find({ requestId: id, status: "UNAVAILABLE" }).distinct("sellerId");
      await sendSecondHandNotifications(sellers.map((userId) => ({ userId, title: "Buyer request restored", message: `The request “${current.title}” is open for new offers again.`, ctaPath: "/seller/buyer-requests" })));
    }
    const buyerAction = action === "restore" && to === "EXPIRED" ? "marked expired" : action === "restore" ? "restored" : action === "suspend" ? "suspended" : action === "fulfill" ? "marked fulfilled" : "closed";
    await sendSecondHandNotifications([{ userId: current.buyerId, title: "Buyer request moderation update", message: `Your request “${current.title}” was ${buyerAction} by Wilwa.`, ctaPath: `/buyer-requests/${id}` }]);
    return NextResponse.json({ success: true, request: updated });
  } catch (error) { console.error("Admin buyer request moderation failed", error); return NextResponse.json({ success: false, message: "Unable to moderate buyer request." }, { status: 500 }); }
}
