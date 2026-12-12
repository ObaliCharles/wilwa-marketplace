import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import SecondHandMessageTemplate from "@/models/SecondHandMessageTemplate";
import { getRequestUserId } from "@/lib/requestAuth";
import authAdmin from "@/lib/authAdmin";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try { await connectDB(); return NextResponse.json({ success: true, templates: await SecondHandMessageTemplate.find().sort({ label: 1 }).lean() }); }
  catch (error) { console.error("Second-Hand templates failed", error); return NextResponse.json({ success: false, message: "Unable to load templates." }, { status: 500 }); }
}
export async function POST(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try { const body = await request.json(); const key = String(body.key || "").trim().slice(0, 80); const label = String(body.label || "").trim().slice(0, 100); const content = String(body.body || "").trim().slice(0, 2000); if (!key || !label || !content) return NextResponse.json({ success: false, message: "Key, label, and message are required." }, { status: 400 }); await connectDB(); const template = await SecondHandMessageTemplate.findOneAndUpdate({ key }, { $set: { key, label, body: content, channel: ["CALL", "WHATSAPP", "BOTH"].includes(body.channel) ? body.channel : "BOTH", active: body.active !== false, updatedBy: adminId } }, { upsert: true, new: true, runValidators: true }); return NextResponse.json({ success: true, template }); }
  catch (error) { console.error("Second-Hand template save failed", error); return NextResponse.json({ success: false, message: "Unable to save template." }, { status: 500 }); }
}
export async function PATCH(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try { const body = await request.json(); await connectDB(); const template = await SecondHandMessageTemplate.findByIdAndUpdate(body.id, { $set: { active: Boolean(body.active), updatedBy: adminId } }, { new: true }); if (!template) return NextResponse.json({ success: false, message: "Template not found." }, { status: 404 }); return NextResponse.json({ success: true, template }); }
  catch (error) { console.error("Second-Hand template update failed", error); return NextResponse.json({ success: false, message: "Unable to update template." }, { status: 500 }); }
}
export async function DELETE(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const adminId = await getRequestUserId(request); if (!adminId || !(await authAdmin(adminId))) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
  try { const { searchParams } = new URL(request.url); await connectDB(); const result = await SecondHandMessageTemplate.deleteOne({ _id: searchParams.get("id") }); if (!result.deletedCount) return NextResponse.json({ success: false, message: "Template not found." }, { status: 404 }); return NextResponse.json({ success: true }); }
  catch (error) { console.error("Second-Hand template delete failed", error); return NextResponse.json({ success: false, message: "Unable to delete template." }, { status: 500 }); }
}
