import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BuyerRequestsAccount from "@/components/buyer-requests/BuyerRequestsAccount";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { notFound } from "next/navigation";
export default function PurchaseRequestsPage() { if (!isSecondHandEnabled()) notFound(); return <><Navbar hideMobileHeader mobilePageTitle="My Purchase Requests" showMobilePageSearch={false} mobilePageHeaderVariant="compact" /><BuyerRequestsAccount /><Footer /></>; }
