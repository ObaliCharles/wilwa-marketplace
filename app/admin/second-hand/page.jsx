import SecondHandAdmin from "@/components/second-hand/SecondHandAdmin";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { notFound } from "next/navigation";
export default function SecondHandAdminPage() { if (!isSecondHandEnabled()) notFound(); return <SecondHandAdmin />; }
