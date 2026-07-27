import { redirect } from "next/navigation";
import { AdminPreviewBanner } from "@/components/admin-preview/admin-preview-banner";
import { AdminPreviewProvider } from "@/components/admin-preview/admin-preview-context";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Topbar } from "@/components/layout/topbar";
import { DemoAccountBanner } from "@/components/layout/demo-account-banner";
import { getNotificationData } from "@/lib/campus-data";
import { getCampusExperienceViewer, getCurrentViewer } from "@/lib/viewer";
import { getUnreadMessageCount } from "@/lib/social-data";
import { getAdminPreviewUniversityOptions } from "@/lib/admin-student-preview";

export const dynamic = "force-dynamic";

export default async function CampusLayout({ children }: { children: React.ReactNode }) {
  const [viewer, actor] = await Promise.all([getCampusExperienceViewer(), getCurrentViewer()]);
  if (!viewer) redirect("/giris");
  if (viewer.accountStatus !== "ACTIVE") redirect("/hesap-kisitli");
  if (!viewer.onboardingCompleted || !viewer.university) redirect("/baslangic");
  const isAdmin = viewer.systemRole === "ADMIN";
  const isAdminPreview = Boolean(viewer.adminPreview);
  const [notificationData, unreadMessageCount, previewUniversities] = await Promise.all([
    isAdmin || isAdminPreview
      ? Promise.resolve({ items: [], unreadCount: 0 })
      : getNotificationData(),
    isAdmin || isAdminPreview ? Promise.resolve(0) : getUnreadMessageCount(viewer),
    isAdminPreview && actor ? getAdminPreviewUniversityOptions(actor) : Promise.resolve([]),
  ]);

  const rawDate = new Intl.DateTimeFormat("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Istanbul",
  }).format(new Date());
  const dateLabel = rawDate.charAt(0).toLocaleUpperCase("tr-TR") + rawDate.slice(1);

  return (
    <AdminPreviewProvider active={isAdminPreview}>
      <div className="min-h-dvh md:grid md:grid-cols-[248px_minmax(0,1fr)]">
        <AppSidebar viewer={viewer} />
        <div className="min-w-0">
          {isAdminPreview ? (
            <div className="sticky top-0 z-50">
              <AdminPreviewBanner
                universityId={viewer.university.id}
                universityName={viewer.university.name}
                universities={previewUniversities}
              />
              <Topbar
                viewer={viewer}
                dateLabel={dateLabel}
                notificationData={notificationData}
                unreadMessageCount={unreadMessageCount}
                embedded
              />
            </div>
          ) : viewer.isDemoStudent ? (
            <div className="sticky top-0 z-50">
              <DemoAccountBanner universityName={viewer.university.name} />
              <Topbar
                viewer={viewer}
                dateLabel={dateLabel}
                notificationData={notificationData}
                unreadMessageCount={unreadMessageCount}
                embedded
              />
            </div>
          ) : (
            <Topbar
              viewer={viewer}
              dateLabel={dateLabel}
              notificationData={notificationData}
              unreadMessageCount={unreadMessageCount}
            />
          )}
          <main className="mx-auto w-full max-w-[1480px] px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-10">
            {children}
          </main>
        </div>
        <MobileNav
          systemRole={viewer.systemRole}
          unreadMessageCount={unreadMessageCount}
        />
      </div>
    </AdminPreviewProvider>
  );
}
