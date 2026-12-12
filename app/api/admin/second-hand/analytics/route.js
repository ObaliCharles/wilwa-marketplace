import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
import SecondHandRequest from "@/models/SecondHandRequest";
import { getRequestUserId } from "@/lib/requestAuth";
import authAdmin from "@/lib/authAdmin";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try {
    await connectDB();
    const [listings, requests, categories, sellerCount, requestMetrics] = await Promise.all([
      SecondHandListing.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      SecondHandRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      SecondHandListing.aggregate([{ $group: { _id: "$categoryId", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 10 }]),
      SecondHandListing.distinct("sellerId").then((ids) => ids.length),
      SecondHandRequest.aggregate([{ $group: { _id: null, total: { $sum: 1 }, responded: { $sum: { $cond: [{ $ne: ["$sellerRespondedAt", null] }, 1, 0] } }, responseHoursTotal: { $sum: { $cond: [{ $ne: ["$sellerRespondedAt", null] }, { $divide: [{ $subtract: ["$sellerRespondedAt", "$createdAt"] }, 3600000] }, 0] } }, completed: { $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] } } } }]),
    ]);
    const metrics = requestMetrics[0] || { total: 0, responded: 0, responseHoursTotal: 0, completed: 0 };
    return NextResponse.json({ success: true, summary: { individualSellers: sellerCount, listings: listings.reduce((sum, item) => sum + item.count, 0), sellerResponseRate: metrics.total ? Math.round(metrics.responded * 100 / metrics.total) : 0, averageFirstResponseHours: metrics.responded ? Math.round(metrics.responseHoursTotal / metrics.responded * 10) / 10 : null, successfulTransactions: metrics.completed }, listings, requests, categories });
  }
  catch (error) { console.error("Second-Hand analytics failed", error); return NextResponse.json({ success: false, message: "Unable to load analytics." }, { status: 500 }); }
}
