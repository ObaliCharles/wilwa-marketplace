"use client";
import { useParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BuyerRequestDetail from "@/components/buyer-requests/BuyerRequestDetail";
export default function BuyerRequestDetailPage() { const { id } = useParams(); return <><Navbar hideMobileHeader mobilePageTitle="Buyer Request" showMobilePageSearch={false} mobilePageHeaderVariant="compact" /><BuyerRequestDetail id={id} /><Footer /></>; }
