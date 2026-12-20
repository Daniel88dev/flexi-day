import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Building2,
  Calendar,
  Contact,
  CreditCard,
  LayoutGrid,
  LifeBuoy,
  RefreshCw,
  Settings,
  Sparkles,
  Timer,
  Users,
  UsersRound,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { DirectoryNavEntry } from "@/lib/directory/directory-access";

export type NavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** A short chip beside the label, such as the plan a link needs. */
  badge?: string;
};

export type NavSectionId = "timeOff" | "attendance" | "people" | "organization";

export type NavSection = { id: NavSectionId; label: string; links: NavLink[] };

export type ShellAccess = {
  /** While `useViewerRoles` is still answering, nothing admin-shaped may render. */
  rolesLoading: boolean;
  /** Org admin (owner or delegate) or group admin. */
  administersSomething: boolean;
  supportAdmin: boolean;
  /**
   * The viewer's own clock is usable: attendance switched on and the plan still
   * paying for it. Read from the employee's own state endpoint, not from the
   * org-admin settings — most people who need the link administer nothing.
   */
  attendanceActive: boolean;
  /**
   * The viewer has a session still running. A lapse can leave one open, and the
   * clock still closes what it will no longer open, so the link has to survive
   * the lapse that stranded it.
   */
  attendanceOpen: boolean;
  /** The Directory entry of the People section, or null when the viewer gets none. */
  directory: DirectoryNavEntry | null;
  /** The viewer is an org admin and an AI feature is available to them. */
  aiUsage: boolean;
  /** Billing may be linked: false inside the iPhone app's web sheet (App Review 3.1.1(a)). */
  billing: boolean;
};

export const BOTTOM_BAR_CLOCK_INDEX = 2;

export type ActiveNav = { section: NavSection | null; link: NavLink | null };

/**
 * Exact match for the dashboard, prefix match for everything else. The app
 * exports with trailing slashes, so `usePathname` reports `/dashboard/`; the
 * slash is dropped before comparing.
 */
export function isLinkActive(pathname: string, href: string): boolean {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return path === href || (href !== "/dashboard" && path.startsWith(href));
}

/**
 * The sidebar's sections in mockup order. A section is returned only when it
 * has at least one link, so Attendance stays out until its screens exist and
 * Organization stays out for a plain member.
 */
export function buildSections(t: Dictionary, access: ShellAccess): NavSection[] {
  const admin = !access.rolesLoading && access.administersSomething;
  const sections: NavSection[] = [
    {
      id: "timeOff",
      label: t.nav.sections.timeOff,
      links: [
        { href: "/dashboard", label: t.nav.dashboard, icon: LayoutGrid },
        { href: "/requests", label: t.nav.requests, icon: Calendar },
        { href: "/report", label: t.nav.report, icon: BarChart3 },
        { href: "/groups", label: t.nav.groups, icon: Users },
        { href: "/calendar-sync", label: t.nav.calendarSync, icon: RefreshCw },
      ],
    },
    {
      id: "attendance",
      label: t.nav.sections.attendance,
      links: access.attendanceActive
        ? [
            { href: "/my-attendance", label: t.nav.myAttendance, icon: Timer },
            ...(admin
              ? [{ href: "/team-attendance", label: t.nav.teamAttendance, icon: UsersRound }]
              : []),
          ]
        : access.attendanceOpen
          ? [{ href: "/my-attendance", label: t.nav.myAttendance, icon: Timer }]
          : [],
    },
    {
      id: "people",
      label: t.nav.sections.people,
      links: access.directory
        ? [
            {
              href: "/directory",
              label: t.nav.directory,
              icon: Contact,
              ...(access.directory.enterpriseChip ? { badge: t.nav.enterpriseChip } : {}),
            },
          ]
        : [],
    },
    {
      id: "organization",
      label: t.nav.sections.organization,
      links: admin
        ? [
            { href: "/organization", label: t.nav.organization, icon: Building2 },
            ...(access.billing
              ? [{ href: "/billing", label: t.nav.billing, icon: CreditCard }]
              : []),
            ...(access.aiUsage
              ? [{ href: "/ai-usage", label: t.nav.aiUsage, icon: Sparkles }]
              : []),
          ]
        : [],
    },
  ];
  return sections.filter((section) => section.links.length > 0);
}

/** The links below the sections: the viewer's own settings, and Support for a support admin. */
export function buildUtilityLinks(t: Dictionary, access: ShellAccess): NavLink[] {
  return [
    { href: "/settings", label: t.nav.settings, icon: Settings },
    ...(access.supportAdmin ? [{ href: "/support", label: t.nav.support, icon: LifeBuoy }] : []),
  ];
}

/**
 * Which links sit on the bottom bar and which go behind More. The bar takes
 * the first two Time off links, then the first Attendance link when there is
 * one, else the next Time off link; everything else stays in its section for
 * the sheet.
 */
export function splitForBottomBar(sections: NavSection[]): {
  bar: NavLink[];
  sheet: NavSection[];
} {
  const timeOff = sections.find((section) => section.id === "timeOff")?.links ?? [];
  const attendance = sections.find((section) => section.id === "attendance")?.links ?? [];
  const bar = timeOff.slice(0, 2);
  const third = attendance[0] ?? timeOff[2];
  if (third) bar.push(third);
  const onBar = new Set(bar.map((link) => link.href));
  const sheet = sections
    .map((section) => ({
      ...section,
      links: section.links.filter((link) => !onBar.has(link.href)),
    }))
    .filter((section) => section.links.length > 0);
  return { bar, sheet };
}

/** The section and link the current path belongs to, for the top bar's breadcrumb. */
export function findActive(
  sections: NavSection[],
  utility: NavLink[],
  pathname: string
): ActiveNav {
  for (const section of sections) {
    const link = section.links.find((candidate) => isLinkActive(pathname, candidate.href));
    if (link) return { section, link };
  }
  const link = utility.find((candidate) => isLinkActive(pathname, candidate.href)) ?? null;
  return { section: null, link };
}
