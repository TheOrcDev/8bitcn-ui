// The mobile menu's component links: `node scripts/nav-items.mjs` writes them.
import components from "./nav-items.generated.json";

export const navItems = {
  header: [
    {
      label: "Docs",
      href: "/docs",
    },
    {
      label: "Components",
      href: "/docs/components",
    },
    {
      label: "Blocks",
      href: "/docs/blocks",
    },
    {
      label: "Themes",
      href: "/themes",
    },
    {
      label: "Sponsors",
      href: "/sponsors",
    },
  ],
  components,
};

export const TOP_LEVEL_SECTIONS = [
  { name: "Get Started", href: "/docs" },
  {
    name: "Components",
    href: "/docs/components",
  },
  {
    name: "Blocks",
    href: "/docs/blocks",
  },
  {
    name: "Agents",
    href: "/docs/agents",
  },
  {
    name: "Migrate to UI SDK",
    href: "/docs/migration-ui-sdk",
  },
  // {
  //   name: "Changelog",
  //   href: "/docs/changelog",
  // },
];
