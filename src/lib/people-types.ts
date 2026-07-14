import type { Viewer } from "@/lib/mock-data";
import type { ConnectionState } from "@/lib/social-types";

export interface CampusPerson {
  id: string;
  name: string;
  image: string | null;
  initials: string;
  headline: string;
  faculty: string;
  department: string;
  graduationYear: number | null;
  campusRole: Viewer["campusRole"];
  campusMembershipStatus: Viewer["campusMembershipStatus"];
  bio: string;
  portfolioUrl: string;
  skills: string[];
  commonSkills: string[];
  sameDepartment: boolean;
}

export interface CampusPersonProfile extends CampusPerson {
  university: {
    name: string;
    location: string | null;
  };
  stats: {
    postCount: number;
    resourceCount: number;
    communityCount: number;
    eventCount: number;
  };
  connection: ConnectionState | null;
}
