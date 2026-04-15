import type { NavItem } from "@/types/nav";

export const siteConfig = {
  name: "Freedom AI",
  description: "Multi-agent SaaS foundation inspired by Antigravity-style UX.",
};

export const appNavigation: NavItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Chat", href: "/chat" },
  { label: "Agents", href: "/agents" },
  { label: "Settings", href: "/settings" },
  { label: "Billing", href: "/billing" },
];
