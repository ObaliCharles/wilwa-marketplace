import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandRequest from "@/models/SecondHandRequest";
import SecondHandListing from "@/models/SecondHandListing";
import User from "@/models/User";
import { getRequestUserId } from "@/lib/requestAuth";
import authAdmin from "@/lib/authAdmin";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try {
    await connectDB(); const params = new URL(request.url).searchParams; const status = params.get("status"); const assignee = params.get("assignee");
    const filter = { ...(status ? { status } : {}), ...(params.get("overdue") === "true" ? { overdueFlaggedAt: { $ne: null } } : {}), ...(assignee === "mine" ? { assignedAdminId: adminId } : assignee === "unassigned" ? { $or: [{ assignedAdminId: "" }, { assignedAdminId: { $exists: false } }] } : {}) };
    const [requests, counts] = await Promise.all([
      SecondHandRequest.find(filter).sort({ createdAt: 1 }).limit(150).lean(),
      SecondHandRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);
    const listingDocs = await SecondHandListing.find({ _id: { $in: requests.map((item) => item.listingId) } }).select("title price images status").lean();
    const users = await User.find({ _id: { $in: requests.flatMap((item) => [item.buyerId, item.sellerId]) } }).select("name email phoneNumber").lean();
    const listingMap = new Map(listingDocs.map((item) => [String(item._id), item])); const userMap = new Map(users.map((item) => [item._id, item]));
    const entries = requests.map((item) => ({ ...item, listing: listingMap.get(String(item.listingId)) || null, buyer: userMap.get(item.buyerId) || null, seller: userMap.get(item.sellerId) || null }));
    const completedThisWeek = await SecondHandRequest.countDocuments({ status: "COMPLETED", completedAt: { $gte: new Date(Date.now() - 7 * 86400000) } });
    return NextResponse.json({ success: true, requests: entries, counts: { ...Object.fromEntries(counts.map((item) => [item._id, item.count])), completedThisWeek } });
  } catch (error) { console.error("Second-Hand admin requests failed", error); return NextResponse.json({ success: false, message: "Unable to load request queue." }, { status: 500 }); }
}

