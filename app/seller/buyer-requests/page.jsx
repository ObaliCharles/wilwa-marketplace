import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BuyerRequestsBrowse from "@/components/buyer-requests/BuyerRequestsBrowse";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { notFound } from "next/navigation";
export default function SellerBuyerRequestsPage() { if (!isSecondHandEnabled()) notFound(); return <><Navbar hideMobileHeader mobilePageTitle="Buyer Requests" showMobilePageSearch={false} mobilePageHeaderVariant="compact" /><BuyerRequestsBrowse sellerMode /><Footer /></>; }
