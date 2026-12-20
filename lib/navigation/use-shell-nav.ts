"use client";

import { usePathname } from "next/navigation";
import { isAiFeatureAvailable } from "@/lib/api/ai-features";
import {
  useAiAvailability,
  useAttendanceState,
  useDirectoryOrganizations,
} from "@/lib/api/queries";
import { directoryNavEntry } from "@/lib/directory/directory-access";
import { useTranslation } from "@/lib/i18n/use-translation";
import { useSupportAdmin } from "@/lib/support/use-support-admin";
import { useViewerRoles } from "@/lib/viewer/use-viewer-roles";
import {
  buildSections,
  buildUtilityLinks,
  findActive,
  isLinkActive,
  type ActiveNav,
  type NavLink,
  type NavSection,
} from "./shell-links";
import { useAppMode } from "@/lib/use-app-mode";

export type ShellNav = {
  sections: NavSection[];
  utility: NavLink[];
  active: ActiveNav;
  isActive: (href: string) => boolean;
};

/** The sections, footer links and active page for whichever part of the shell asks. */
export function useShellNav(): ShellNav {
  const pathname = usePathname();
  const { t } = useTranslation();
  const roles = useViewerRoles();
  const { supportAdmin } = useSupportAdmin();
  const attendance = useAttendanceState();
  const directoryOrganizations = useDirectoryOrganizations();
  const aiAvailability = useAiAvailability();
  const appMode = useAppMode();

  const access = {
    rolesLoading: roles.isLoading,
    administersSomething: roles.isOrgAdmin || roles.isGroupAdmin,
    supportAdmin,
    attendanceActive: attendance.data?.active ?? false,
    attendanceOpen: attendance.data?.openSession != null,
    directory: directoryNavEntry(directoryOrganizations.data),
    aiUsage:
      roles.isOrgAdmin &&
      (isAiFeatureAvailable(aiAvailability.data, "assistant") ||
        isAiFeatureAvailable(aiAvailability.data, "aiConnections")),
    billing: !appMode,
  };
  const sections = buildSections(t, access);
  const utility = buildUtilityLinks(t, access);

  return {
    sections,
    utility,
    active: findActive(sections, utility, pathname),
    isActive: (href) => isLinkActive(pathname, href),
  };
}
