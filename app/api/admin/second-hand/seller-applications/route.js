import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandSellerRequest from "@/models/SecondHandSellerRequest";
import User from "@/models/User";
import { getRequestUserId } from "@/lib/requestAuth";
import authAdmin from "@/lib/authAdmin";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { sendSecondHandNotifications } from "@/lib/secondHand";

const STATUSES = ["PENDING", "UNDER_REVIEW", "MORE_INFO_REQUIRED", "APPROVED", "REJECTED"];
const PAGE_SIZE = 20;

const authorize = async (request) => {
  const adminId = await getRequestUserId(request);
  return adminId && await authAdmin(adminId) ? adminId : null;
};

export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await authorize(request);
  if (!adminId) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try {
    await connectDB();
    const params = new URL(request.url).searchParams;
    const page = Math.max(1, Number(params.get("page")) || 1);
    const status = params.get("status") || "ALL";
    const search = (params.get("q") || "").trim().slice(0, 100);
    const filter = {};
    if (STATUSES.includes(status)) filter.status = status;
    else if (status !== "ALL") return NextResponse.json({ success: false, message: "Invalid status filter." }, { status: 400 });
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matchingUsers = await User.find({ $or: [{ name: new RegExp(escaped, "i") }, { email: new RegExp(escaped, "i") }, { phoneNumber: new RegExp(escaped, "i") }] }).select("_id").limit(100).lean();
      filter.$or = [{ productName: new RegExp(escaped, "i") }, { category: new RegExp(escaped, "i") }, { sellerId: { $in: matchingUsers.map((user) => user._id) } }];
    }
    const [rows, total, counts] = await Promise.all([
      SecondHandSellerRequest.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
      SecondHandSellerRequest.countDocuments(filter),
      SecondHandSellerRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);
    const users = await User.find({ _id: { $in: rows.map((row) => row.sellerId) } }).select("name email phoneNumber").lean();
    const userMap = new Map(users.map((user) => [user._id, user]));
    return NextResponse.json({ success: true, requests: rows.map((row) => ({ ...row, seller: userMap.get(row.sellerId) || null })), total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), counts: Object.fromEntries(counts.map((row) => [row._id, row.count])) });
  } catch (error) { console.error("Second-Hand admin seller requests failed", error); return NextResponse.json({ success: false, message: "Unable to load seller requests." }, { status: 500 }); }
}

export async function PATCH(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await authorize(request);
  if (!adminId) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try {
    const body = await request.json();
    const id = String(body.id || "");
    const to = String(body.status || "");
    if (!id || !["UNDER_REVIEW", "MORE_INFO_REQUIRED", "APPROVED", "REJECTED"].includes(to)) return NextResponse.json({ success: false, message: "Invalid seller request action." }, { status: 400 });
    const note = String(body.note || "").trim().slice(0, 2000);
    const reason = String(body.reason || "").trim().slice(0, 1000);
    if (to === "REJECTED" && !reason) return NextResponse.json({ success: false, message: "A rejection reason is required." }, { status: 400 });
    if (to === "MORE_INFO_REQUIRED" && !note) return NextResponse.json({ success: false, message: "Explain what information is needed." }, { status: 400 });
    await connectDB();
    const current = await SecondHandSellerRequest.findById(id).select("sellerId status").lean();
    if (!current) return NextResponse.json({ success: false, message: "Seller request not found." }, { status: 404 });
    if (body.action === "note") {
      if (!note) return NextResponse.json({ success: false, message: "Enter an internal note." }, { status: 400 });
      const changed = await SecondHandSellerRequest.findOneAndUpdate({ _id: id, status: current.status }, { $push: { adminNotes: { adminId, note, createdAt: new Date() }, statusHistory: { from: current.status, to: current.status, changedBy: adminId, role: "admin", note: "Internal note added", at: new Date() } } }, { new: true, runValidators: true });
      if (!changed) return NextResponse.json({ success: false, message: "Seller request changed already. Refresh and try again." }, { status: 409 });
      return NextResponse.json({ success: true, request: changed });
    }
    if (["APPROVED", "REJECTED"].includes(current.status)) return NextResponse.json({ success: false, message: "This seller request has already been resolved." }, { status: 409 });
    const now = new Date();
    const update = { $set: { status: to, rejectionReason: to === "REJECTED" ? reason : "" }, $push: { statusHistory: { from: current.status, to, changedBy: adminId, role: "admin", note: to === "REJECTED" ? reason : note, at: now } } };
    if (note) update.$push.adminNotes = { adminId, note, createdAt: now };
    const changed = await SecondHandSellerRequest.findOneAndUpdate({ _id: id, status: current.status }, update, { new: true, runValidators: true });
    if (!changed) return NextResponse.json({ success: false, message: "Seller request changed already. Refresh and try again." }, { status: 409 });
    const message = to === "APPROVED" ? "Your seller request is approved. You can now continue to create your Second-Hand listing." : to === "REJECTED" ? `Your seller request was rejected: ${reason}` : to === "MORE_INFO_REQUIRED" ? `More information is needed for your seller request: ${note}` : "Your Second-Hand seller request is under review.";
    await sendSecondHandNotifications([{ userId: current.sellerId, title: "Second-Hand seller request update", message, ctaPath: to === "APPROVED" ? `/second-hand/post?sellerRequestId=${id}` : "/second-hand/seller-request" }]);
    return NextResponse.json({ success: true, request: changed });
  } catch (error) { console.error("Second-Hand seller request update failed", error); return NextResponse.json({ success: false, message: "Unable to update seller request." }, { status: 500 }); }
}
