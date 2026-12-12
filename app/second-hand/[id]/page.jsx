import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SecondHandDetail from "@/components/second-hand/SecondHandDetail";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { notFound } from "next/navigation";
import connectDB from "@/config/db";
import SecondHandListing from "@/models/SecondHandListing";
export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!isSecondHandEnabled()) return { title: "Second-Hand | Wilwa" };
  try {
    await connectDB();
    const listing = await SecondHandListing.findOne({ _id: id, status: "ACTIVE", expiresAt: { $gt: new Date() } }).select("title price description images").lean();
    if (!listing) return { title: "Item not found | Wilwa" };
    const title = `${listing.title} · UGX ${Number(listing.price).toLocaleString("en-UG")} | Wilwa`;
    const description = String(listing.description || "Pre-owned item on Wilwa.").slice(0, 155);
    const image = listing.images?.[0];
    return { title, description, openGraph: { title, description, images: image ? [image] : [] }, twitter: { card: "summary_large_image", title, description, images: image ? [image] : [] } };
  } catch { return { title: "Second-Hand | Wilwa" }; }
}
export default async function SecondHandItemPage({ params }) { if (!isSecondHandEnabled()) notFound(); const { id } = await params; return <><Navbar hideMobileHeader mobilePageTitle="Item details" showMobilePageSearch={false} mobilePageHeaderVariant="compact" /><SecondHandDetail id={id} /><Footer /></>; }
