import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import LegalCenterPage from "@/components/legal/LegalCenterPage";

export const metadata = {
  title: "Wilwa | Legal Center",
  description:
    "Explore Wilwa's privacy policy, terms of service, marketplace role rules, and frequently asked questions.",
};

const LegalPage = () => {
  return (
    <>
      <Navbar hideMobileHeader mobilePageTitle="Legal Center" showMobilePageSearch={false} mobilePageHeaderVariant="compact" />
      <LegalCenterPage />
      <Footer />
    </>
  );
};

export default LegalPage;
