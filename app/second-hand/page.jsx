import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SecondHandBrowse from "@/components/second-hand/SecondHandBrowse";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { notFound } from "next/navigation";
export const metadata = { title: "Second-Hand Marketplace | Wilwa", description: "Browse pre-owned items from local sellers on Wilwa." };
export default function SecondHandPage() { if (!isSecondHandEnabled()) notFound(); return <><Navbar hideMobileHeader mobilePageTitle="Second-Hand Market" showMobilePageSearch={false} mobilePageHeaderVariant="compact" /><SecondHandBrowse /><Footer /></>; }
