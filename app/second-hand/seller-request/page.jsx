import SecondHandSellerApplication from "@/components/second-hand/SecondHandSellerApplication";
import { isSecondHandEnabled } from "@/lib/secondHandConfig";
import { notFound } from "next/navigation";

export default function SecondHandSellerRequestPage() {
  if (!isSecondHandEnabled()) notFound();
  return <SecondHandSellerApplication />;
}
