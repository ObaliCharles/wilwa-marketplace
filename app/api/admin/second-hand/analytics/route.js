import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
import SecondHandRequest from "@/models/SecondHandRequest";
import SecondHandSellerRequest from "@/models/SecondHandSellerRequest";
import SecondHandReport from "@/models/SecondHandReport";
import { getRequestUserId } from "@/lib/requestAuth";
import authAdmin from "@/lib/authAdmin";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try {
    await connectDB();
    const [listings, requests, sellerRequests, reports, categories, sellerCount, requestMetrics, recentListings, recentRequests] = await Promise.all([
      SecondHandListing.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      SecondHandRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      SecondHandSellerRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      SecondHandReport.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      SecondHandListing.aggregate([{ $group: { _id: "$categoryId", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 10 }]),
      SecondHandListing.distinct("sellerId").then((ids) => ids.length),
      SecondHandRequest.aggregate([{ $group: { _id: null, total: { $sum: 1 }, responded: { $sum: { $cond: [{ $ne: ["$sellerRespondedAt", null] }, 1, 0] } }, responseHoursTotal: { $sum: { $cond: [{ $ne: ["$sellerRespondedAt", null] }, { $divide: [{ $subtract: ["$sellerRespondedAt", "$createdAt"] }, 3600000] }, 0] } }, completed: { $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] } } } }]),
      SecondHandListing.find().sort({ updatedAt: -1 }).limit(8).select("title status updatedAt").lean(),
      SecondHandRequest.find().sort({ updatedAt: -1 }).limit(8).select("reference status updatedAt").lean(),
    ]);
    const metrics = requestMetrics[0] || { total: 0, responded: 0, responseHoursTotal: 0, completed: 0 };
    const count = (rows, status) => rows.find((item) => item._id === status)?.count || 0;
    const totalListings = listings.reduce((sum, item) => sum + item.count, 0);
    const totalRequests = requests.reduce((sum, item) => sum + item.count, 0);
    const pendingSellerRequests = ["PENDING", "UNDER_REVIEW", "MORE_INFO_REQUIRED"].reduce((sum, status) => sum + count(sellerRequests, status), 0);
    const recentActivity = [...recentListings.map((item) => ({ type: "Listing", label: item.title, status: item.status, at: item.updatedAt })), ...recentRequests.map((item) => ({ type: "Buyer request", label: item.reference, status: item.status, at: item.updatedAt }))].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 10);
    return NextResponse.json({ success: true, summary: { individualSellers: sellerCount, listings: totalListings, pendingListings: count(listings, "PENDING_APPROVAL"), activeListings: count(listings, "ACTIVE"), rejectedListings: count(listings, "REJECTED"), buyerRequests: totalRequests, pendingBuyerRequests: count(requests, "PENDING"), pendingSellerRequests, completedTransactions: metrics.completed, openReports: count(reports, "OPEN"), sellerResponseRate: metrics.total ? Math.round(metrics.responded * 100 / metrics.total) : 0, averageFirstResponseHours: metrics.responded ? Math.round(metrics.responseHoursTotal / metrics.responded * 10) / 10 : null, successfulTransactions: metrics.completed }, listings, requests, sellerRequests, reports, categories, recentActivity });
  }
  catch (error) { console.error("Second-Hand analytics failed", error); return NextResponse.json({ success: false, message: "Unable to load analytics." }, { status: 500 }); }
}
