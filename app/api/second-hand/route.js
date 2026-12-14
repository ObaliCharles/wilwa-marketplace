import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled, SECOND_HAND_LIMITS } from "@/lib/secondHandConfig";
import { validateListingInput } from "@/lib/secondHandValidation";
import { getSecondHandAdminIds, publicListingFilter, sendSecondHandNotifications } from "@/lib/secondHand";
import { serializePublicListing } from "@/lib/secondHandSerializers";
import SecondHandSellerRestriction from "@/models/SecondHandSellerRestriction";
import SecondHandSellerRequest from "@/models/SecondHandSellerRequest";

export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  try {
    await connectDB();
    const params = new URL(request.url).searchParams;
    const filter = { ...publicListingFilter(), ...(params.get("category") ? { categoryId: params.get("category") } : {}), ...(params.get("condition") ? { condition: params.get("condition") } : {}), ...(params.get("district") ? { "location.district": new RegExp(params.get("district").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") } : {}) };
    const minRaw = params.get("minPrice"), maxRaw = params.get("maxPrice");
    const min = minRaw === null || minRaw === "" ? null : Number(minRaw);
    const max = maxRaw === null || maxRaw === "" ? null : Number(maxRaw);
    if ((min !== null && Number.isFinite(min)) || (max !== null && Number.isFinite(max))) filter.price = { ...(min !== null && Number.isFinite(min) ? { $gte: min } : {}), ...(max !== null && Number.isFinite(max) ? { $lte: max } : {}) };
    if (params.get("q")) filter.$text = { $search: params.get("q").slice(0, 100) };
    const page = Math.max(1, Math.min(Number(params.get("page")) || 1, 10000));
    const limit = Math.max(1, Math.min(Number(params.get("limit")) || 20, 40));
    const sort = params.get("sort") === "price-low" ? { price: 1, publishedAt: -1 } : params.get("sort") === "price-high" ? { price: -1, publishedAt: -1 } : { publishedAt: -1 };
    const [items, total] = await Promise.all([
      SecondHandListing.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      SecondHandListing.countDocuments(filter),
    ]);
    return NextResponse.json({ success: true, listings: items.map((item) => serializePublicListing(item)), total, page, pages: Math.ceil(total / limit) });
  } catch (error) { console.error("Second-Hand browse failed", error); return NextResponse.json({ success: false, message: "Unable to load listings." }, { status: 500 }); }
}

export async function POST(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request);
  if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try {
    const body = await request.json();
    const parsed = await validateListingInput(body, { draft: body.status === "DRAFT" });
    if (!parsed.ok) return NextResponse.json({ success: false, message: parsed.message }, { status: 400 });
    await connectDB();
    if (body.status !== "DRAFT" && await SecondHandSellerRestriction.exists({ sellerId, suspended: true })) return NextResponse.json({ success: false, message: "Your Second-Hand selling access is paused. Contact Wilwa support." }, { status: 403 });
    const User = (await import("@/models/User")).default;
    const user = await User.findById(sellerId).select("phoneNumber isVerified verificationStatus").lean();
    if (body.status !== "DRAFT" && (!user?.phoneNumber || !(user.verificationStatus === "VERIFIED" || user.isVerified))) return NextResponse.json({ success: false, message: "A verified phone number is required before your first listing." }, { status: 400 });
    const activeCount = await SecondHandListing.countDocuments({ sellerId, status: { $in: ["ACTIVE", "PENDING_APPROVAL", "DRAFT"] } });
    if (activeCount >= SECOND_HAND_LIMITS.activeListings) return NextResponse.json({ success: false, message: "You can have up to five active or pending listings." }, { status: 400 });
    const submit = body.status !== "DRAFT";
    const status = submit ? "PENDING_APPROVAL" : "DRAFT";
    let sellerRequest = null;
    if (body.sellerRequestId) {
      if (!/^[a-f\d]{24}$/i.test(String(body.sellerRequestId))) return NextResponse.json({ success: false, message: "Invalid seller request." }, { status: 400 });
      sellerRequest = await SecondHandSellerRequest.findOne({ _id: body.sellerRequestId, sellerId, status: "APPROVED", listingId: null }).select("_id").lean();
      if (!sellerRequest) return NextResponse.json({ success: false, message: "Only your approved, unlinked seller request can be used." }, { status: 409 });
    }
    const listing = await SecondHandListing.create({ ...parsed.value, sellerId, ...(sellerRequest ? { sellerRequestId: sellerRequest._id } : {}), status, statusHistory: [{ from: "", to: status, changedBy: sellerId, role: "seller", note: submit ? "Submitted for review" : "Draft saved" }] });
    if (sellerRequest) {
      const linked = await SecondHandSellerRequest.updateOne({ _id: sellerRequest._id, sellerId, status: "APPROVED", listingId: null }, { $set: { listingId: listing._id } });
      if (!linked.modifiedCount) {
        await SecondHandListing.deleteOne({ _id: listing._id, sellerId });
        return NextResponse.json({ success: false, message: "This approved seller request has already been linked to a listing." }, { status: 409 });
      }
    }
    if (submit) await sendSecondHandNotifications((await getSecondHandAdminIds()).map((userId) => ({ userId, title: "Second-Hand listing needs review", message: `${listing.title} was submitted for approval.`, ctaPath: "/admin/second-hand" })));
    return NextResponse.json({ success: true, listing: { _id: String(listing._id), status: listing.status } }, { status: 201 });
  } catch (error) { console.error("Second-Hand listing create failed", error); return NextResponse.json({ success: false, message: "Unable to save listing." }, { status: 500 }); }
}
