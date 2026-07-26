import type { SpotlightStep } from "@/components/guides/spotlight-tour";

/** Bump when step copy/targets change so users see the guide again. */
export const GUIDE_VERSIONS = {
  sidebar_nav: 1,
  upload_tabs: 1,
} as const;

export type GuideKey = keyof typeof GUIDE_VERSIONS;

export const SIDEBAR_GUIDE_STEPS: SpotlightStep[] = [
  {
    id: "learn-nav",
    selectors: ['[data-guide="learn-nav"]'],
    title: "Browse content",
    description:
      "Recipes, Favorites, Skills, and Tips live here — your main library for cooking and learning.",
    placement: "right",
  },
  {
    id: "manage-people",
    selectors: [
      '[data-guide="manage-users"]',
      '[data-guide="manage-clients"]',
    ],
    title: "Users & clients",
    description:
      "Under Manage, open Users for participant accounts and Clients for organization accounts.",
    placement: "right",
    beforeShow: () => {
      document
        .querySelector<HTMLElement>('[data-guide="manage-group"]')
        ?.dispatchEvent(new CustomEvent("guide:expand", { bubbles: true }));
    },
  },
  {
    id: "manage-programs",
    selectors: ['[data-guide="manage-programs"]'],
    title: "Programs",
    description: "Create and configure multi-week programs from Manage → Programs.",
    placement: "right",
  },
  {
    id: "manage-recipes",
    selectors: ['[data-guide="manage-recipes"]'],
    title: "Manage recipes",
    description: "Edit the recipe catalog under Manage → Recipes.",
    placement: "right",
  },
  {
    id: "manage-skills-tips",
    selectors: [
      '[data-guide="manage-skills"]',
      '[data-guide="manage-tips"]',
    ],
    title: "Skills & tips",
    description: "Update culinary skills and cooking tips from these Manage links.",
    placement: "right",
  },
  {
    id: "upload",
    selectors: ['[data-guide="upload"]'],
    title: "Upload",
    description: "Create new recipes, skills, and tips from the Upload page.",
    placement: "right",
  },
  {
    id: "invites",
    selectors: ['[data-guide="invites"]'],
    title: "Invites",
    description: "Send secure invitation links so new users can join EatWell.",
    placement: "right",
  },
  {
    id: "trash",
    selectors: ['[data-guide="trash"]'],
    title: "Trash",
    description: "Restore or permanently delete soft-deleted content from Trash.",
    placement: "right",
  },
  {
    id: "profile",
    selectors: ['[data-guide="profile-menu"]'],
    title: "Your profile",
    description:
      "Open this menu for Profile settings, account details, and to log out.",
    placement: "right",
  },
];

export const UPLOAD_TABS_GUIDE_STEPS: SpotlightStep[] = [
  {
    id: "upload-recipe",
    selectors: ['[data-guide="upload-tab-recipe"]'],
    title: "Recipe tab",
    description:
      "Use Recipe to upload a full dish — ingredients, steps, and images.",
    placement: "bottom",
  },
  {
    id: "upload-skill",
    selectors: ['[data-guide="upload-tab-skill"]'],
    title: "Skill tab",
    description: "Use Skill for culinary techniques and how-to content.",
    placement: "bottom",
  },
  {
    id: "upload-tip",
    selectors: ['[data-guide="upload-tab-tip"]'],
    title: "Tip tab",
    description: "Use Tip for short cooking tips and kitchen advice.",
    placement: "bottom",
  },
];
