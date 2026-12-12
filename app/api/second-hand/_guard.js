import { NextResponse } from "next/server";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
export const disabledResponse = () => NextResponse.json({ success: false, message: "Second-Hand is not available." }, { status: 404 });
export const featureEnabled = () => isSecondHandEnabled();

