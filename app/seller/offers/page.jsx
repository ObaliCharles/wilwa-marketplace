import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SellerOffers from "@/components/buyer-requests/SellerOffers";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { notFound } from "next/navigation";
export default function SellerOffersPage() { if (!isSecondHandEnabled()) notFound(); return <><Navbar hideMobileHeader mobilePageTitle="My Offers" showMobilePageSearch={false} mobilePageHeaderVariant="compact" /><SellerOffers /><Footer /></>; }
