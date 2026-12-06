import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PressPage from "@/components/company/PressPage";

export const metadata = {
  title: "Wilwa | Press & Media",
  description:
    "Media enquiries, brand assets and fast facts about Wilwa, Uganda's marketplace for everyday essentials.",
};

const Press = () => (
  <>
      <Navbar hideMobileHeader mobilePageTitle="Press & Media" showMobilePageSearch={false} mobilePageHeaderVariant="compact" />
    <PressPage />
    <Footer />
  </>
);

export default Press;
