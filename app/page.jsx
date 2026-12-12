import Footer from "@/components/Footer";
import MegaStoreHome from "@/components/MegaStoreHome";
import Navbar from "@/components/Navbar";
import { getResolvedSiteContentFromBanners } from "@/lib/getSiteContent";
import { getStorefrontProductsSafe } from "@/lib/getStorefrontProducts";

export const dynamic = "force-dynamic";

export const metadata = {
  alternates: { canonical: "/" },
};

const Home = async () => {
  const [siteContent, initialProducts] = await Promise.all([
    getResolvedSiteContentFromBanners(),
    getStorefrontProductsSafe({ limit: 120 }),
  ]);

  return (
    <>
      <Navbar />
      <MegaStoreHome siteContent={siteContent} initialProducts={initialProducts} secondHandEnabled={process.env.SECOND_HAND_ENABLED === "true"} />
      <Footer />
    </>
  );
};

export default Home;
