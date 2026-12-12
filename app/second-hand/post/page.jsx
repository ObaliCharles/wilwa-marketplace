import Navbar from "@/components/Navbar";
import SecondHandPost from "@/components/second-hand/SecondHandPost";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { notFound } from "next/navigation";
export default function SecondHandPostPage() { if (!isSecondHandEnabled()) notFound(); return <><Navbar hideMobileHeader mobilePageTitle="List an item" showMobilePageSearch={false} mobilePageHeaderVariant="compact" /><SecondHandPost /></>; }
