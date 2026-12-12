import Navbar from "@/components/Navbar";
import SecondHandAccount from "@/components/second-hand/SecondHandAccount";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { notFound } from "next/navigation";
export default function SecondHandAccountPage() { if (!isSecondHandEnabled()) notFound(); return <><Navbar hideMobileHeader mobilePageTitle="My Second-Hand Items" showMobilePageSearch={false} mobilePageHeaderVariant="compact" /><SecondHandAccount /></>; }
