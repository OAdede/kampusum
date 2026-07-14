import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { universityCatalog } from "@/data/universities";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { universityDetails } from "@/lib/universities";
import { getCurrentViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Kampüsünü seç" };
export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const viewer = await getCurrentViewer();
  if (!viewer) redirect("/giris");
  if (viewer.accountStatus === "SUSPENDED") redirect("/hesap-kisitli");
  if (viewer.onboardingCompleted) redirect("/dashboard");

  const universities = universityCatalog.map((item) => universityDetails(item));

  return <OnboardingForm viewer={viewer} universities={universities} />;
}
