import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Topbar } from "@/components/layout/topbar";
import { getCampusSearchData, getNotificationData } from "@/lib/campus-data";
import type { CampusSearchData } from "@/lib/campus-data";
import { getCurrentViewer } from "@/lib/viewer";
import { getUnreadMessageCount } from "@/lib/social-data";

export const dynamic = "force-dynamic";

export default async function CampusLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getCurrentViewer();
  if (!viewer) redirect("/giris");
  if (viewer.accountStatus !== "ACTIVE") redirect("/hesap-kisitli");
  if (!viewer.onboardingCompleted || !viewer.university) redirect("/baslangic");
  const emptySearchData: CampusSearchData = { people: [], resources: [], events: [], communities: [] };
  const isAdmin = viewer.systemRole === "ADMIN";
  const [searchData, notificationData, unreadMessageCount] = await Promise.all([
    isAdmin ? Promise.resolve(emptySearchData) : getCampusSearchData(),
    getNotificationData(),
    isAdmin ? Promise.resolve(0) : getUnreadMessageCount(viewer),
  ]);

  const rawDate = new Intl.DateTimeFormat("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Istanbul",
  }).format(new Date());
  const dateLabel = rawDate.charAt(0).toLocaleUpperCase("tr-TR") + rawDate.slice(1);

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      <AppSidebar viewer={viewer} />
      <div className="min-w-0">
        <Topbar
          viewer={viewer}
          dateLabel={dateLabel}
          searchData={searchData}
          notificationData={notificationData}
          unreadMessageCount={unreadMessageCount}
        />
        <main className="mx-auto w-full max-w-[1480px] px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-10">
          {children}
        </main>
      </div>
      <MobileNav systemRole={viewer.systemRole} />
    </div>
  );
}
