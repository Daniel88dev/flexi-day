import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import {
  BOTTOM_BAR_CLOCK_INDEX,
  buildSections,
  buildUtilityLinks,
  findActive,
  isLinkActive,
  splitForBottomBar,
  type ShellAccess,
} from "../shell-links";

const member: ShellAccess = {
  rolesLoading: false,
  administersSomething: false,
  supportAdmin: false,
  attendanceActive: false,
  attendanceOpen: false,
  directory: null,
  aiUsage: false,
  billing: true,
};
const admin: ShellAccess = { ...member, administersSomething: true };
const loading: ShellAccess = { ...admin, rolesLoading: true };
const clocking: ShellAccess = { ...member, attendanceActive: true };
/** Attendance lapsed while this person was still clocked in. */
const stranded: ShellAccess = { ...admin, attendanceOpen: true };

const labels = (links: { label: string }[]) => links.map((link) => link.label);

describe("isLinkActive", () => {
  it("matches the exact path", () => {
    expect(isLinkActive("/dashboard", "/dashboard")).toBe(true);
    expect(isLinkActive("/requests", "/requests")).toBe(true);
  });

  it("matches nested paths except under the dashboard", () => {
    expect(isLinkActive("/groups/detail", "/groups")).toBe(true);
    expect(isLinkActive("/dashboard/anything", "/dashboard")).toBe(false);
  });

  it("does not match unrelated paths", () => {
    expect(isLinkActive("/report", "/requests")).toBe(false);
  });

  it("ignores the trailing slash the static export adds", () => {
    expect(isLinkActive("/dashboard/", "/dashboard")).toBe(true);
    expect(isLinkActive("/groups/", "/groups")).toBe(true);
    expect(isLinkActive("/dashboard/x/", "/dashboard")).toBe(false);
  });
});

describe("buildSections", () => {
  it("puts the People section between Attendance and Organization", () => {
    const sections = buildSections(en, {
      ...clocking,
      administersSomething: true,
      directory: { enterpriseChip: false },
    });

    expect(sections.map((section) => section.id)).toEqual([
      "timeOff",
      "attendance",
      "people",
      "organization",
    ]);
    expect(sections[2]).toMatchObject({
      label: "People",
      links: [{ href: "/directory", label: "Directory" }],
    });
    expect(sections[2]!.links[0]!.badge).toBeUndefined();
  });

  it("marks the Directory entry Enterprise when it is only an upsell", () => {
    const sections = buildSections(en, { ...admin, directory: { enterpriseChip: true } });
    const people = sections.find((section) => section.id === "people");

    expect(people?.links[0]).toMatchObject({ href: "/directory", badge: "Enterprise" });
  });

  it("leaves the People section out without a Directory entry", () => {
    expect(buildSections(en, admin).some((section) => section.id === "people")).toBe(false);
  });

  it("returns Time off and Organization for an admin, in mockup order", () => {
    const sections = buildSections(en, admin);

    expect(sections.map((section) => section.id)).toEqual(["timeOff", "organization"]);
    expect(labels(sections[0]!.links)).toEqual([
      "Dashboard",
      "Requests",
      "Report",
      "Groups",
      "Calendar sync",
    ]);
    expect(labels(sections[1]!.links)).toEqual(["Organization", "Billing"]);
  });

  it("leaves Billing out of Organization inside the app's sheet", () => {
    const sections = buildSections(en, { ...admin, billing: false });

    const organization = sections.find((section) => section.id === "organization")!;
    expect(labels(organization.links)).toEqual(["Organization"]);
  });

  it("adds AI usage under Organization for an org admin while an AI feature is available", () => {
    const sections = buildSections(en, { ...admin, aiUsage: true });

    const organization = sections.find((section) => section.id === "organization")!;
    expect(labels(organization.links)).toEqual(["Organization", "Billing", "AI usage"]);
    expect(organization.links[2]!.href).toBe("/ai-usage");
  });

  it("keeps AI usage out while roles are loading", () => {
    expect(buildSections(en, { ...loading, aiUsage: true }).map((section) => section.id)).toEqual([
      "timeOff",
    ]);
  });

  it("returns only Time off for a plain member", () => {
    expect(buildSections(en, member).map((section) => section.id)).toEqual(["timeOff"]);
  });

  it("leaves the Organization section out while roles are loading", () => {
    expect(buildSections(en, loading).map((section) => section.id)).toEqual(["timeOff"]);
  });

  it("adds Attendance, between Time off and Organization, once the viewer's clock is live", () => {
    const sections = buildSections(en, { ...admin, attendanceActive: true });

    expect(sections.map((section) => section.id)).toEqual([
      "timeOff",
      "attendance",
      "organization",
    ]);
    expect(sections[1]!.links).toEqual([
      expect.objectContaining({ href: "/my-attendance", label: "My attendance" }),
      expect.objectContaining({ href: "/team-attendance", label: "Team attendance" }),
    ]);
  });

  it("gives a plain member only their own attendance", () => {
    const [, attendance] = buildSections(en, clocking);

    expect(labels(attendance!.links)).toEqual(["My attendance"]);
  });

  it("holds Team attendance back while roles are loading", () => {
    const sections = buildSections(en, { ...loading, attendanceActive: true });

    expect(labels(sections.find((section) => section.id === "attendance")!.links)).toEqual([
      "My attendance",
    ]);
  });

  it("leaves Attendance out for a viewer whose organization has it switched off", () => {
    expect(buildSections(en, admin).map((section) => section.id)).toEqual([
      "timeOff",
      "organization",
    ]);
  });

  it("keeps My attendance reachable for a session the lapse caught open", () => {
    const attendance = buildSections(en, stranded).find((section) => section.id === "attendance");

    // Their own clock, to close it — and not the team, which needs a live plan.
    expect(labels(attendance!.links)).toEqual(["My attendance"]);
  });

  it("never returns a section without links", () => {
    for (const access of [member, admin, loading, clocking, stranded]) {
      for (const section of buildSections(en, access)) {
        expect(section.links.length).toBeGreaterThan(0);
      }
    }
  });
});

describe("buildUtilityLinks", () => {
  it("returns Settings for everyone", () => {
    expect(labels(buildUtilityLinks(en, member))).toEqual(["Settings"]);
  });

  it("adds Support for a support admin", () => {
    expect(labels(buildUtilityLinks(en, { ...member, supportAdmin: true }))).toEqual([
      "Settings",
      "Support",
    ]);
  });
});

describe("splitForBottomBar", () => {
  it("puts Dashboard, Requests and Report on the bar and the rest in the sheet", () => {
    const { bar, sheet } = splitForBottomBar(buildSections(en, admin));

    expect(labels(bar)).toEqual(["Dashboard", "Requests", "Report"]);
    expect(sheet.map((section) => [section.id, labels(section.links)])).toEqual([
      ["timeOff", ["Groups", "Calendar sync"]],
      ["organization", ["Organization", "Billing"]],
    ]);
  });

  it("holds the centre slot for the clock", () => {
    expect(BOTTOM_BAR_CLOCK_INDEX).toBe(2);
  });

  it("prefers the first Attendance link over the third Time off link", () => {
    const { bar, sheet } = splitForBottomBar(buildSections(en, clocking));

    expect(labels(bar)).toEqual(["Dashboard", "Requests", "My attendance"]);
    expect(sheet.map((section) => section.id)).toEqual(["timeOff"]);
    expect(labels(sheet[0]!.links)).toEqual(["Report", "Groups", "Calendar sync"]);
  });

  it("keeps Team attendance in the sheet so the bar is the same for every role", () => {
    const { bar, sheet } = splitForBottomBar(
      buildSections(en, { ...admin, attendanceActive: true })
    );

    expect(labels(bar)).toEqual(["Dashboard", "Requests", "My attendance"]);
    expect(labels(sheet.find((section) => section.id === "attendance")!.links)).toEqual([
      "Team attendance",
    ]);
  });
});

describe("findActive", () => {
  const sections = buildSections(en, admin);
  const utility = buildUtilityLinks(en, { ...admin, supportAdmin: true });

  it("returns the section and link for a section path", () => {
    const { section, link } = findActive(sections, utility, "/billing");
    expect(section?.id).toBe("organization");
    expect(link?.label).toBe("Billing");
  });

  it("returns the utility link without a section", () => {
    const { section, link } = findActive(sections, utility, "/support/group");
    expect(section).toBeNull();
    expect(link?.label).toBe("Support");
  });

  it("returns nothing for an unknown path", () => {
    expect(findActive(sections, utility, "/nowhere")).toEqual({ section: null, link: null });
  });
});
