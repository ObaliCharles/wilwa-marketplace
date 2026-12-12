import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import { getRequestUserId } from "@/lib/requestAuth";
import { isSecondHandEnabled, SECOND_HAND_LIMITS } from "@/lib/secondHandConfig";
import { isUploadedFile, uploadFileToCloudinary } from "@/lib/cloudinary";
import { checkRateLimit } from "@/lib/rateLimit";
import { validateUploadFile } from "@/lib/uploadValidation";
import crypto from "node:crypto";

export async function POST(request) {
  if (!isSecondHandEnabled()) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  const userId = await getRequestUserId(request); if (!userId) return NextResponse.json({ success: false, message: "Sign in to continue." }, { status: 401 });
  const rate = checkRateLimit(`second-hand-upload:${userId}`, { limit: 30, windowMs: 60 * 60 * 1000 }); if (!rate.allowed) return NextResponse.json({ success: false, message: "Too many uploads. Try again later." }, { status: 429 });
  try {
    const form = await request.formData(); const file = form.get("file");
    if (!isUploadedFile(file)) return NextResponse.json({ success: false, message: "Choose an image." }, { status: 400 });
    const validation = validateUploadFile(file, { maxBytes: SECOND_HAND_LIMITS.imageBytes });
    if (!validation.ok) return NextResponse.json({ success: false, message: validation.message }, { status: 400 });
    await connectDB();
    const contentHash = crypto.createHash("sha256").update(Buffer.from(await file.arrayBuffer())).digest("hex");
    const uploaded = await uploadFileToCloudinary(file, { folder: "wilwa/second-hand", resource_type: "image", transformation: [{ width: 1200, height: 1200, crop: "limit", quality: "auto", fetch_format: "auto" }] });
    return NextResponse.json({ success: true, image: uploaded.secure_url, publicId: uploaded.public_id, hash: contentHash }, { status: 201 });
  } catch (error) { console.error("Second-Hand upload failed", error); return NextResponse.json({ success: false, message: "Unable to upload image." }, { status: 500 }); }
}
