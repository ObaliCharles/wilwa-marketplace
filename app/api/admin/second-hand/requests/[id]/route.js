import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandRequest from "@/models/SecondHandRequest";
import SecondHandListing from "@/models/SecondHandListing";
import { getRequestUserId } from "@/lib/requestAuth";
import authAdmin from "@/lib/authAdmin";
import { isSecondHandEnabled, REQUEST_TRANSITIONS } from "@/lib/secondHandConfig";
import { deactivateListingRequests, sendSecondHandNotifications, transitionRequest } from "@/lib/secondHand";
export async function GET(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try { await connectDB(); const { id } = await params; const record = await SecondHandRequest.findById(id).lean(); if (!record) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 }); const [listing, User] = await Promise.all([SecondHandListing.findById(record.listingId).select("+imei").lean(), import("@/models/User")]); const users = await User.default.find({ _id: { $in: [record.buyerId, record.sellerId] } }).select("name email phoneNumber isVerified verificationStatus").lean(); return NextResponse.json({ success: true, request: record, listing, buyer: users.find((item) => item._id === record.buyerId), seller: users.find((item) => item._id === record.sellerId) }); }
  catch (error) { console.error("Second-Hand request detail failed", error); return NextResponse.json({ success: false, message: "Unable to load request." }, { status: 500 }); }
}
export async function PATCH(request, { params }) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try {
    const { id } = await params; const body = await request.json(); await connectDB();
    const record = await SecondHandRequest.findById(id).lean(); if (!record) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
    if (body.action === "assign") { const assignedAdminId = String(body.adminId || adminId); const changed = await SecondHandRequest.findOneAndUpdate({ _id: id, status: record.status }, { $set: { assignedAdminId }, $push: { statusHistory: { from: record.status, to: record.status, changedBy: adminId, role: "admin", at: new Date(), note: `Assigned to ${assignedAdminId}` } } }); if (!changed) return NextResponse.json({ success: false, message: "Request changed already." }, { status: 409 }); }
    else if (body.action === "note") { const note = String(body.note || "").trim().slice(0, 2000); if (!note) return NextResponse.json({ success: false, message: "Enter a note." }, { status: 400 }); const changed = await SecondHandRequest.findOneAndUpdate({ _id: id, status: record.status }, { $push: { adminNotes: { adminId, note, createdAt: new Date() } } }); if (!changed) return NextResponse.json({ success: false, message: "Request changed already." }, { status: 409 }); }
    else if (body.action === "contact") { const party = body.party === "BUYER" ? "BUYER" : "SELLER"; const method = ["CALL", "WHATSAPP", "OTHER"].includes(body.method) ? body.method : "OTHER"; const update = { $push: { contactHistory: { adminId, party, method, outcome: String(body.outcome || "Contact logged").slice(0, 300), createdAt: new Date() } } }; if (party === "SELLER" && String(body.outcome || "").toLowerCase() !== "no answer") update.$set = { sellerRespondedAt: new Date() }; const changed = await SecondHandRequest.findOneAndUpdate({ _id: id, status: record.status }, update); if (!changed) return NextResponse.json({ success: false, message: "Request changed already." }, { status: 409 }); }
    else {
      const to = body.status || ({ confirmed: "SELLER_CONFIRMED", declined: "DECLINED", unavailable: "UNAVAILABLE", sold: "COMPLETED" }[body.action]);
      if (!to || !(REQUEST_TRANSITIONS[record.status] || []).includes(to)) return NextResponse.json({ success: false, message: "This request status change is not allowed." }, { status: 400 });
      const outcome = String(body.outcome || "").toLowerCase();
      const responseTime = to === "SELLER_CONFIRMED" || (outcome && outcome !== "no answer");
      const result = await transitionRequest({ requestId: id, from: record.status, to, actorId: adminId, role: "admin", note: String(body.note || body.outcome || "").slice(0, 500), extraSet: responseTime ? { sellerRespondedAt: new Date() } : {} });
      if (!result.ok) return NextResponse.json({ success: false, message: result.error }, { status: 409 });
      if (body.method || body.outcome) await SecondHandRequest.updateOne({ _id: id }, { $push: { contactHistory: { adminId, party: "SELLER", method: body.method || "OTHER", outcome: String(body.outcome || to).slice(0, 300), createdAt: new Date() } } });
      if (to === "COMPLETED") { const now = new Date(); await SecondHandListing.findOneAndUpdate({ _id: record.listingId, status: "ACTIVE" }, { $set: { status: "SOLD", soldAt: now }, $push: { statusHistory: { from: "ACTIVE", to: "SOLD", changedBy: adminId, role: "admin", at: now, note: "Admin confirmed completed transaction" } } }); await deactivateListingRequests(record.listingId, adminId, "The transaction was completed."); }
      await sendSecondHandNotifications([record.buyerId, record.sellerId].map((userId) => ({ userId, title: "Second-Hand request update", message: `Your request ${record.reference} is now ${to.toLowerCase().replaceAll("_", " ")}.` })));
    }
    return NextResponse.json({ success: true, request: await SecondHandRequest.findById(id).lean() });
  } catch (error) { console.error("Second-Hand admin request update failed", error); return NextResponse.json({ success: false, message: "Unable to update request." }, { status: 500 }); }
}
