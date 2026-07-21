import type { Metadata } from "next";
import { InviteCampusButton } from "@/components/people/invite-campus-button";
import { PeopleDirectory } from "@/components/people/people-directory";
import { PageHeader } from "@/components/page-header";
import { getCampusPeople } from "@/lib/campus-people";
import { getCampusExperienceViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Öğrenciler" };

export default async function PeoplePage() {
  const [viewer, people] = await Promise.all([getCampusExperienceViewer(), getCampusPeople()]);
  if (!viewer?.university) return null;

  return (
    <>
      <PageHeader
        eyebrow="Öğrenci ağı"
        title="Kampüsündeki insanları bul"
        description="Aynı üniversitedeki öğrencileri bölüm ve ilgi alanlarına göre keşfet; ortak zeminini görüp doğru ekiplere daha hızlı ulaş."
        action={<InviteCampusButton universityName={viewer.university.name} />}
      />
      <PeopleDirectory people={people} />
    </>
  );
}
