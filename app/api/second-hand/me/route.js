import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import User from "@/models/User";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
export async function GET(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const userId = await getRequestUserId(request); if (!userId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  try { await connectDB(); const user = await User.findById(userId).select("name phoneNumber").lean(); return NextResponse.json({ success: true, profile: { name: user?.name || "", phoneNumber: user?.phoneNumber || "" } }); }
  catch (error) { console.error("Second-Hand profile failed", error); return NextResponse.json({ success: false, message: "Unable to load your profile." }, { status: 500 }); }
}
