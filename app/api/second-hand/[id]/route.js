import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
import SecondHandRequest from "@/models/SecondHandRequest";
import User from "@/models/User";
import SecondHandSellerRestriction from "@/models/SecondHandSellerRestriction";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled, SECOND_HAND_LIMITS } from "@/lib/secondHandConfig";
import { validateListingInput } from "@/lib/secondHandValidation";
import { deactivateListingRequests, getSecondHandAdminIds, publicListingFilter, sendSecondHandNotifications } from "@/lib/secondHand";
import { serializePublicListing } from "@/lib/secondHandSerializers";

export async function GET(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const { id } = await params;
  try {
    await connectDB();
    const listing = await SecondHandListing.findOne({ _id: id, ...publicListingFilter() }).lean();
    if (!listing) return NextResponse.json({ success: false, message: "Listing not found." }, { status: 404 });
    const seller = await User.findById(listing.sellerId).select("isVerified verificationStatus").lean();
    const completedSales = await SecondHandRequest.countDocuments({ listingId: id, status: "COMPLETED" });
    const totalResponses = await SecondHandRequest.countDocuments({ listingId: id, sellerRespondedAt: { $ne: null } });
    const totalRequests = await SecondHandRequest.countDocuments({ listingId: id });
    const serialized = serializePublicListing(listing, seller);
    serialized.sellerTrust = { ...serialized.sellerTrust, completedSales, responseRate: totalRequests ? Math.round(totalResponses * 100 / totalRequests) : 0 };
    return NextResponse.json({ success: true, listing: serialized });
  } catch (error) { console.error("Second-Hand detail failed", error); return NextResponse.json({ success: false, message: "Unable to load listing." }, { status: 500 }); }
}

export async function PATCH(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request); const { id } = await params;
  if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try {
    const body = await request.json(); const submitting = body.status === "PENDING_APPROVAL"; const parsed = await validateListingInput(body, { draft: !submitting });
    if (!parsed.ok) return NextResponse.json({ success: false, message: parsed.message }, { status: 400 });
    await connectDB();
    const current = await SecondHandListing.findOne({ _id: id, sellerId });
    if (!current) return NextResponse.json({ success: false, message: "Listing not found." }, { status: 404 });
    if (!["DRAFT", "ACTIVE", "REJECTED", "EXPIRED"].includes(current.status)) return NextResponse.json({ success: false, message: "This listing cannot be edited in its current status." }, { status: 409 });
    if (submitting && current.status === "DRAFT") {
      const User = (await import("@/models/User")).default;
      const user = await User.findById(sellerId).select("phoneNumber isVerified verificationStatus").lean();
      if (!user?.phoneNumber || !(user.verificationStatus === "VERIFIED" || user.isVerified)) return NextResponse.json({ success: false, message: "A verified phone number is required before your first listing." }, { status: 400 });
      const draftCount = await SecondHandListing.countDocuments({ sellerId, status: { $in: ["ACTIVE", "PENDING_APPROVAL", "DRAFT"] }, _id: { $ne: id } });
      if (draftCount >= SECOND_HAND_LIMITS.activeListings) return NextResponse.json({ success: false, message: "You can have up to five active or draft listings." }, { status: 400 });
    }
    if (submitting && current.status !== "DRAFT") {
      if (await SecondHandSellerRestriction.exists({ sellerId, suspended: true })) return NextResponse.json({ success: false, message: "Your Second-Hand selling access is paused." }, { status: 403 });
      const User = (await import("@/models/User")).default;
      const user = await User.findById(sellerId).select("phoneNumber isVerified verificationStatus").lean();
      if (!user?.phoneNumber || !(user.verificationStatus === "VERIFIED" || user.isVerified)) return NextResponse.json({ success: false, message: "A verified phone number is required before your first listing." }, { status: 400 });
      const activeCount = await SecondHandListing.countDocuments({ sellerId, status: { $in: ["ACTIVE", "PENDING_APPROVAL", "DRAFT"] }, _id: { $ne: id } });
      if (activeCount >= SECOND_HAND_LIMITS.activeListings) return NextResponse.json({ success: false, message: "You can have up to five active or pending listings." }, { status: 400 });
    }
    if (submitting && await SecondHandSellerRestriction.exists({ sellerId, suspended: true })) return NextResponse.json({ success: false, message: "Your Second-Hand selling access is paused." }, { status: 403 });
    const changedContent = JSON.stringify(current.images) !== JSON.stringify(parsed.value.images) || current.description !== parsed.value.description;
    const fromStatus = current.status;
    const nextStatus = submitting || (fromStatus === "ACTIVE" && changedContent) ? "PENDING_APPROVAL" : fromStatus;
    // Applying a nested location object together with runValidators in a
    // findOneAndUpdate can trigger a Mongoose subdocument validation error.
    // Assign the normalized fields to the document and use document validation
    // so updates follow the same schema rules as listing creation.
    current.set({ ...parsed.value, status: nextStatus });
    if (submitting && !current.publishedAt) current.publishedAt = new Date();
    if (nextStatus !== fromStatus) {
      current.statusHistory.push({ from: fromStatus, to: nextStatus, changedBy: sellerId, role: "seller", at: new Date(), note: "Listing content submitted for review" });
    }
    const updated = await current.save();
    if (!updated) return NextResponse.json({ success: false, message: "Listing changed already. Refresh and try again." }, { status: 409 });
    if (updated.status === "PENDING_APPROVAL" && fromStatus !== "PENDING_APPROVAL") await sendSecondHandNotifications((await getSecondHandAdminIds()).map((userId) => ({ userId, title: "Second-Hand listing needs review", message: `${updated.title} was submitted for approval.`, ctaPath: "/admin/second-hand" })));
    return NextResponse.json({ success: true, listing: { _id: String(updated._id), status: updated.status } });
  } catch (error) { console.error("Second-Hand listing update failed", error); return NextResponse.json({ success: false, message: "Unable to update listing." }, { status: 500 }); }
}

export async function DELETE(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request); const { id } = await params;
  if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try {
    await connectDB();
    const current = await SecondHandListing.findOne({ _id: id, sellerId, status: { $in: ["DRAFT", "PENDING_APPROVAL", "ACTIVE", "EXPIRED", "REJECTED"] } }).select("status").lean();
    if (!current) return NextResponse.json({ success: false, message: "Listing not found." }, { status: 404 });
    const now = new Date();
    const listing = await SecondHandListing.findOneAndUpdate({ _id: id, sellerId, status: current.status }, { $set: { status: "REMOVED", removedAt: now }, $push: { statusHistory: { from: current.status, to: "REMOVED", changedBy: sellerId, role: "seller", at: now, note: "Seller removed listing" } } }, { new: true });
    if (!listing) return NextResponse.json({ success: false, message: "Listing not found." }, { status: 404 });
    await deactivateListingRequests(listing._id, sellerId);
    return NextResponse.json({ success: true });
  } catch (error) { console.error("Second-Hand listing removal failed", error); return NextResponse.json({ success: false, message: "Unable to remove listing." }, { status: 500 }); }
}
