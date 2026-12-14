import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import PublicBuyerRequest from "@/models/PublicBuyerRequest";
import { PUBLIC_BUYER_REQUEST_CONDITIONS } from "@/lib/secondHandConfig";
import { getRequestUserId } from "@/lib/requestAuth";
import SecondHandSellerRestriction from "@/models/SecondHandSellerRestriction";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";

export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request); if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try {
    await connectDB();
    if (await SecondHandSellerRestriction.exists({ sellerId, suspended: true })) return NextResponse.json({ success: false, message: "Your Second-Hand selling access is paused." }, { status: 403 });
    const params = new URL(request.url).searchParams; const page = Math.max(1, Number(params.get("page")) || 1); const limit = Math.min(40, Math.max(1, Number(params.get("limit")) || 20));
    const filter = { status: "OPEN", expiresAt: { $gt: new Date() } };
    if (params.get("category")) filter.category = params.get("category").slice(0, 80);
    if (params.get("location")) filter.location = new RegExp(params.get("location").slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (params.get("condition") && PUBLIC_BUYER_REQUEST_CONDITIONS.includes(params.get("condition"))) filter.preferredCondition = params.get("condition");
    const minBudget = Number(params.get("minBudget")); const maxBudget = Number(params.get("maxBudget"));
    if (Number.isFinite(minBudget) && minBudget > 0) filter.maximumBudget = { ...(filter.maximumBudget || {}), $gte: minBudget };
    if (Number.isFinite(maxBudget) && maxBudget > 0) filter.maximumBudget = { ...(filter.maximumBudget || {}), $lte: maxBudget };
    const q = (params.get("q") || "").trim().slice(0, 80); if (q) { const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); filter.$or = [{ title: new RegExp(escaped, "i") }, { description: new RegExp(escaped, "i") }]; }
    const sort = params.get("sort") === "budget-low" ? { maximumBudget: 1, createdAt: -1 } : params.get("sort") === "budget-high" ? { maximumBudget: -1, createdAt: -1 } : { createdAt: -1 };
    const [requests, total] = await Promise.all([PublicBuyerRequest.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).select("-buyerId -statusHistory").lean(), PublicBuyerRequest.countDocuments(filter)]);
    const ownOffers = await (await import("@/models/PublicBuyerOffer")).default.find({ sellerId, requestId: { $in: requests.map((item) => item._id) } }).select("requestId status").lean();
    const offerMap = new Map(ownOffers.map((offer) => [String(offer.requestId), offer.status]));
    return NextResponse.json({ success: true, requests: requests.map((item) => ({ ...item, ownOfferStatus: offerMap.get(String(item._id)) || null })), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) { console.error("Seller buyer requests failed", error); return NextResponse.json({ success: false, message: "Unable to load buyer requests." }, { status: 500 }); }
}
