"use client";
import { useParams } from "next/navigation";
import AdminBuyerRequestDetail from "@/components/buyer-requests/AdminBuyerRequestDetail";
export default function AdminBuyerRequestPage() { const { id } = useParams(); return <AdminBuyerRequestDetail id={id} />; }
