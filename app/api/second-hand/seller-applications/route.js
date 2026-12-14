import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandSellerRequest from "@/models/SecondHandSellerRequest";
import User from "@/models/User";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { getSecondHandAdminIds, sendSecondHandNotifications } from "@/lib/secondHand";

const conditions = ["NEW_UNUSED", "LIKE_NEW", "GOOD", "FAIR", "FOR_PARTS"];
const validImages = (images) => Array.isArray(images) && images.length > 0 && images.length <= 8 && images.every((url) => {
  try { const parsed = new URL(url); return parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com"; } catch { return false; }
});

export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request);
  if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try {
    await connectDB();
    const requests = await SecondHandSellerRequest.find({ sellerId }).sort({ createdAt: -1 }).limit(50).lean();
    return NextResponse.json({ success: true, requests });
  } catch (error) { console.error("Second-Hand seller applications failed", error); return NextResponse.json({ success: false, message: "Unable to load your seller requests." }, { status: 500 }); }
}

export async function POST(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const sellerId = await getRequestUserId(request);
  if (!sellerId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try {
    const body = await request.json();
    const productName = typeof body.productName === "string" ? body.productName.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const location = typeof body.location === "string" ? body.location.trim() : "";
    const askingPrice = Number(body.askingPrice);
    if (productName.length < 3 || productName.length > 100 || !category || category.length > 80 || description.length < 10 || description.length > 4000 || !Number.isInteger(askingPrice) || askingPrice < 1 || !conditions.includes(body.condition) || !location || location.length > 200 || !validImages(body.images)) {
      return NextResponse.json({ success: false, message: "Check the product details, price, condition, location and photos." }, { status: 400 });
    }
    await connectDB();
    const seller = await User.findById(sellerId).select("name email phoneNumber").lean();
    if (!seller) return NextResponse.json({ success: false, message: "Seller account not found." }, { status: 404 });
    const needsInfo = await SecondHandSellerRequest.findOne({ sellerId, status: "MORE_INFO_REQUIRED" }).select("_id status").lean();
    if (needsInfo) {
      const now = new Date();
      const updated = await SecondHandSellerRequest.findOneAndUpdate({ _id: needsInfo._id, sellerId, status: "MORE_INFO_REQUIRED" }, { $set: { productName, category, description, askingPrice, condition: body.condition, location, images: body.images, status: "PENDING", rejectionReason: "" }, $push: { statusHistory: { from: "MORE_INFO_REQUIRED", to: "PENDING", changedBy: sellerId, role: "seller", note: "Seller submitted requested information", at: now } } }, { new: true, runValidators: true });
      if (!updated) return NextResponse.json({ success: false, message: "Seller request changed already. Refresh and try again." }, { status: 409 });
      await sendSecondHandNotifications((await getSecondHandAdminIds()).map((userId) => ({ userId, title: "Seller provided more information", message: `${seller.name || "A seller"} updated “${productName}”.`, ctaPath: "/admin/second-hand" })));
      return NextResponse.json({ success: true, request: { _id: String(updated._id), status: updated.status } }, { status: 200 });
    }
    const entry = await SecondHandSellerRequest.create({ sellerId, productName, category, description, askingPrice, condition: body.condition, location, images: body.images, statusHistory: [{ from: "", to: "PENDING", changedBy: sellerId, role: "seller", note: "Seller request submitted" }] });
    await sendSecondHandNotifications((await getSecondHandAdminIds()).map((userId) => ({ userId, title: "New Second-Hand seller request", message: `${seller.name || "A seller"} submitted “${productName}” for review.`, ctaPath: "/admin/second-hand" })));
    return NextResponse.json({ success: true, request: { _id: String(entry._id), status: entry.status } }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) return NextResponse.json({ success: false, message: "You already have a seller request under review. Wait for it to be resolved before submitting another." }, { status: 409 });
    console.error("Second-Hand seller request create failed", error);
    return NextResponse.json({ success: false, message: "Unable to submit seller request." }, { status: 500 });
  }
}
