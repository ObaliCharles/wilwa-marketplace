import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BuyerRequestPost from "@/components/buyer-requests/BuyerRequestPost";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { notFound } from "next/navigation";
export default function BuyerRequestPostPage() { if (!isSecondHandEnabled()) notFound(); return <><Navbar hideMobileHeader mobilePageTitle="Post a Request" showMobilePageSearch={false} mobilePageHeaderVariant="compact" /><BuyerRequestPost /><Footer /></>; }
