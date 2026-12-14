import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
import SecondHandReport from "@/models/SecondHandReport";
import User from "@/models/User";
import SecondHandSellerRestriction from "@/models/SecondHandSellerRestriction";
import { getRequestUserId } from "@/lib/requestAuth";
import authAdmin from "@/lib/authAdmin";
import { isSecondHandEnabled, SECOND_HAND_LIMITS } from "@/lib/secondHandConfig";
import { deactivateListingRequests, sendSecondHandNotifications } from "@/lib/secondHand";

export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try {
    await connectDB(); const params = new URL(request.url).searchParams; const status = params.get("status") || "PENDING_APPROVAL"; const page = Math.max(1, Number(params.get("page")) || 1); const limit = Math.min(40, Math.max(1, Number(params.get("limit")) || 20));
    const filter = {};
    if (status !== "ALL") {
      if (!(["DRAFT", "PENDING_APPROVAL", "ACTIVE", "SOLD", "EXPIRED", "REJECTED", "REMOVED"].includes(status))) return NextResponse.json({ success: false, message: "Invalid listing status." }, { status: 400 });
      filter.status = status;
    }
    if (params.get("category")) filter.categoryId = params.get("category").slice(0, 80);
    if (params.get("condition")) filter.condition = params.get("condition");
    if (params.get("location")) filter["location.district"] = new RegExp(params.get("location").slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const search = (params.get("q") || "").trim().slice(0, 100);
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const sellerMatches = await User.find({ $or: [{ name: new RegExp(escaped, "i") }, { email: new RegExp(escaped, "i") }, { phoneNumber: new RegExp(escaped, "i") }] }).select("_id").limit(100).lean();
      const possibleIds = sellerMatches.map((seller) => seller._id);
      if (/^[a-f\d]{24}$/i.test(search)) possibleIds.push(search);
      filter.$or = [{ title: new RegExp(escaped, "i") }, { sellerId: { $in: possibleIds } }];
    }
    const sortKey = params.get("sort"); const sort = sortKey === "oldest" ? { createdAt: 1 } : sortKey === "price-low" ? { price: 1, createdAt: -1 } : sortKey === "price-high" ? { price: -1, createdAt: -1 } : { createdAt: -1 };
    const [rows, total] = await Promise.all([SecondHandListing.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).select("+imei").lean(), SecondHandListing.countDocuments(filter)]);
    const sellerIds = [...new Set(rows.map((item) => item.sellerId))];
    const [sellers, reportCounts, restrictions] = await Promise.all([
      User.find({ _id: { $in: sellerIds } }).select("name email phoneNumber isVerified verificationStatus accountStatus").lean(),
      SecondHandReport.aggregate([{ $match: { listingId: { $in: rows.map((item) => item._id) } } }, { $group: { _id: "$listingId", count: { $sum: 1 } } }]),
      SecondHandSellerRestriction.find({ sellerId: { $in: sellerIds } }).select("sellerId suspended reason").lean(),
    ]);
    const sellerMap = new Map(sellers.map((item) => [item._id, item])); const countMap = new Map(reportCounts.map((item) => [String(item._id), item.count])); const restrictionMap = new Map(restrictions.map((item) => [item.sellerId, item]));
    const listingIds = rows.map((item) => item._id);
    const duplicateRows = listingIds.length ? await SecondHandListing.find({ _id: { $nin: listingIds }, imageHashes: { $in: rows.flatMap((item) => item.imageHashes || []) } }).select("imageHashes").lean() : [];
    const duplicateHashes = new Set(duplicateRows.flatMap((item) => item.imageHashes || []));
    return NextResponse.json({ success: true, listings: rows.map((item) => ({ ...item, seller: { ...(sellerMap.get(item.sellerId) || {}), suspended: Boolean(restrictionMap.get(item.sellerId)?.suspended) }, reportCount: countMap.get(String(item._id)) || 0, duplicateImageMatch: (item.imageHashes || []).some((hash) => duplicateHashes.has(hash)) })), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) { console.error("Second-Hand admin listings failed", error); return NextResponse.json({ success: false, message: "Unable to load moderation queue." }, { status: 500 }); }
}

export async function PATCH(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try {
    const body = await request.json(); await connectDB();
    const allowed = ["approve", "reject", "remove", "flag", "suspend", "restore"];
    if (!allowed.includes(body.action) || !body.id) return NextResponse.json({ success: false, message: "Invalid moderation action." }, { status: 400 });
    if (body.action === "suspend" || body.action === "restore") {
      const sellerId = String(body.sellerId || "");
      if (!sellerId) return NextResponse.json({ success: false, message: "Seller ID is required." }, { status: 400 });
      await SecondHandSellerRestriction.findOneAndUpdate({ sellerId }, { $set: { suspended: body.action === "suspend", reason: String(body.reason || (body.action === "suspend" ? "Repeat Second-Hand policy violations" : "")).slice(0, 500), changedBy: adminId, changedAt: new Date() } }, { upsert: true, new: true });
      if (body.action === "restore") return NextResponse.json({ success: true });
      const activeListings = await SecondHandListing.find({ sellerId, status: { $in: ["ACTIVE", "PENDING_APPROVAL"] } }).select("_id status").lean();
      for (const listing of activeListings) {
        const now = new Date();
        const removed = await SecondHandListing.findOneAndUpdate({ _id: listing._id, status: listing.status }, { $set: { status: "REMOVED", removedAt: now }, $push: { statusHistory: { from: listing.status, to: "REMOVED", changedBy: adminId, role: "admin", at: now, note: "Seller paused from Second-Hand" } } });
        if (removed) await deactivateListingRequests(listing._id, adminId, "This seller is temporarily unable to sell on Second-Hand.");
      }
      return NextResponse.json({ success: true });
    }
    const current = await SecondHandListing.findById(body.id).select("sellerId status").lean();
    if (!current) return NextResponse.json({ success: false, message: "Listing not found." }, { status: 404 });
    if (body.action === "approve" && await SecondHandSellerRestriction.exists({ sellerId: current.sellerId, suspended: true })) return NextResponse.json({ success: false, message: "This seller is suspended from Second-Hand." }, { status: 409 });
    let update; const now = new Date();
    if (body.action === "approve") update = await SecondHandListing.findOneAndUpdate({ _id: body.id, status: "PENDING_APPROVAL" }, { $set: { status: "ACTIVE", publishedAt: now, expiresAt: new Date(now.getTime() + SECOND_HAND_LIMITS.listingDays * 86400000), rejectionReason: "" }, $push: { statusHistory: { from: "PENDING_APPROVAL", to: "ACTIVE", changedBy: adminId, role: "admin", at: now, note: "Approved" } } }, { new: true });
    else if (body.action === "reject") {
      const reason = String(body.reason || "").trim().slice(0, 500); if (!reason) return NextResponse.json({ success: false, message: "A rejection reason is required." }, { status: 400 });
      update = await SecondHandListing.findOneAndUpdate({ _id: body.id, status: "PENDING_APPROVAL" }, { $set: { status: "REJECTED", rejectionReason: reason }, $push: { statusHistory: { from: "PENDING_APPROVAL", to: "REJECTED", changedBy: adminId, role: "admin", at: now, note: reason } } }, { new: true });
    } else if (body.action === "remove") update = await SecondHandListing.findOneAndUpdate({ _id: body.id, status: { $in: ["ACTIVE", "PENDING_APPROVAL"] } }, { $set: { status: "REMOVED", removedAt: now }, $push: { statusHistory: { from: current.status, to: "REMOVED", changedBy: adminId, role: "admin", at: now, note: "Removed by admin" } } }, { new: true });
    else update = await SecondHandListing.findByIdAndUpdate(body.id, { $set: { "flags.isSuspicious": Boolean(body.flagged) } }, { new: true });
    if (!update) return NextResponse.json({ success: false, message: "Listing status changed already." }, { status: 409 });
    if (body.action === "remove") await deactivateListingRequests(update._id, adminId, "Wilwa removed this listing.");
    if (["approve", "reject"].includes(body.action)) await sendSecondHandNotifications([{ userId: update.sellerId, title: body.action === "approve" ? "Listing approved" : "Listing needs changes", message: body.action === "approve" ? "Your item is now visible in Second-Hand." : `Your item was not approved: ${update.rejectionReason}` }]);
    return NextResponse.json({ success: true, listing: { _id: String(update._id), status: update.status } });
  } catch (error) { console.error("Second-Hand moderation failed", error); return NextResponse.json({ success: false, message: "Unable to moderate listing." }, { status: 500 }); }
}
