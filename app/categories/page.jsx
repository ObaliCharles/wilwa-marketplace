import CategoryBrowserPage from "@/components/CategoryBrowserPage";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { getStorefrontProductsSafe } from "@/lib/getStorefrontProducts";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Shop by Category | Wilwa",
  description: "Browse fashion, electronics, beauty, home essentials, groceries and more from trusted sellers on Wilwa Uganda.",
  alternates: { canonical: "/categories" },
};

const CategoriesPage = async () => {
  const initialProducts = await getStorefrontProductsSafe({ limit: 120 });

  return (
    <>
      <Navbar hideMobileHeader mobilePageTitle="Categories" mobilePageHeaderVariant="directory" />
      <CategoryBrowserPage initialProducts={initialProducts} />
      <div className="hidden lg:block">
        <Footer />
      </div>
    </>
  );
};

export default CategoriesPage;
