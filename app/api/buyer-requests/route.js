import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import PublicBuyerRequest from "@/models/PublicBuyerRequest";
import User from "@/models/User";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled, PUBLIC_BUYER_REQUEST_CONDITIONS } from "@/lib/secondHandConfig";
import { normalizePublicRequestInput } from "@/lib/publicBuyerRequests";
import { getSecondHandAdminIds, sendSecondHandNotifications } from "@/lib/secondHand";
import { checkRateLimit, rateLimitResponse } from "@/lib/rateLimit";

export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  try {
    await connectDB();
    const params = new URL(request.url).searchParams;
    const page = Math.max(1, Number(params.get("page")) || 1); const limit = Math.min(40, Math.max(1, Number(params.get("limit")) || 20));
    const filter = { status: "OPEN", expiresAt: { $gt: new Date() } };
    if (params.get("category")) filter.category = params.get("category").slice(0, 80);
    if (params.get("location")) filter.location = new RegExp(params.get("location").slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (params.get("condition") && PUBLIC_BUYER_REQUEST_CONDITIONS.includes(params.get("condition"))) filter.preferredCondition = params.get("condition");
    const minBudget = Number(params.get("minBudget")); const maxBudget = Number(params.get("maxBudget"));
    if (Number.isFinite(minBudget) && minBudget > 0) filter.maximumBudget = { ...(filter.maximumBudget || {}), $gte: minBudget };
    if (Number.isFinite(maxBudget) && maxBudget > 0) filter.maximumBudget = { ...(filter.maximumBudget || {}), $lte: maxBudget };
    const q = (params.get("q") || "").trim().slice(0, 100);
    if (q) { const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); filter.$or = [{ title: new RegExp(escaped, "i") }, { description: new RegExp(escaped, "i") }, { category: new RegExp(escaped, "i") }]; }
    const sort = params.get("sort") === "budget-low" ? { maximumBudget: 1, createdAt: -1 } : params.get("sort") === "budget-high" ? { maximumBudget: -1, createdAt: -1 } : { createdAt: -1 };
    const [requests, total] = await Promise.all([PublicBuyerRequest.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).select("-buyerId -statusHistory").lean(), PublicBuyerRequest.countDocuments(filter)]);
    return NextResponse.json({ success: true, requests, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) { console.error("Public buyer requests browse failed", error); return NextResponse.json({ success: false, message: "Unable to load buyer requests." }, { status: 500 }); }
}

export async function POST(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const buyerId = await getRequestUserId(request);
  if (!buyerId) return NextResponse.json({ success: false, message: "Sign in to post a request." }, { status: 401 });
  const rate = checkRateLimit(`public-buyer-request:${buyerId}`, { limit: 5, windowMs: 24 * 60 * 60 * 1000 });
  if (!rate.allowed) return NextResponse.json(rateLimitResponse(rate.retryAfterSeconds), { status: 429 });
  try {
    const body = await request.json(); const parsed = normalizePublicRequestInput(body);
    if (!parsed.ok) return NextResponse.json({ success: false, message: parsed.message }, { status: 400 });
    await connectDB();
    const buyer = await User.findById(buyerId).select("accountStatus name").lean();
    if (!buyer || buyer.accountStatus === "suspended") return NextResponse.json({ success: false, message: "Your account cannot publish requests." }, { status: 403 });
    const now = new Date(); const { expiryDays, ...values } = parsed.value;
    const record = await PublicBuyerRequest.create({ ...values, buyerId, status: "OPEN", expiresAt: new Date(now.getTime() + expiryDays * 86400000), statusHistory: [{ from: "", to: "OPEN", changedBy: buyerId, role: "buyer", note: "Buyer request published", at: now }] });
    await sendSecondHandNotifications((await getSecondHandAdminIds()).map((userId) => ({ userId, title: "New public buyer request", message: `A buyer posted “${record.title}”.`, ctaPath: `/buyer-requests/${record._id}` })));
    return NextResponse.json({ success: true, request: { _id: String(record._id), status: record.status } }, { status: 201 });
  } catch (error) { console.error("Public buyer request create failed", error); return NextResponse.json({ success: false, message: "Unable to publish buyer request." }, { status: 500 }); }
}
