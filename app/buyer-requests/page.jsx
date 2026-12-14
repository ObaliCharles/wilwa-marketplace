import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BuyerRequestsBrowse from "@/components/buyer-requests/BuyerRequestsBrowse";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { notFound } from "next/navigation";
export const metadata = { title: "Buyer Requests | Wilwa", description: "Find local buyer requests and offer products you can supply." };
export default function BuyerRequestsPage() { if (!isSecondHandEnabled()) notFound(); return <><Navbar hideMobileHeader mobilePageTitle="Buyer Requests" showMobilePageSearch={false} mobilePageHeaderVariant="compact" /><BuyerRequestsBrowse /><Footer /></>; }
