import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { NotificationsPageSkeleton } from "@/components/PageSkeletons";

export default function NotificationsLoading() {
  return (
    <>
      <Navbar hideMobileHeader mobilePageTitle="Notifications" mobilePageHeaderVariant="compact" />
      <NotificationsPageSkeleton />
      <Footer />
    </>
  );
}
