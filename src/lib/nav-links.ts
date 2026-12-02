import {
  BarChart3,
  ChefHat,
  ClipboardList,
  LayoutGrid,
  Package,
  PlusCircle,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavLinkItem = {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  bottomNav: boolean;
};

/**
 * Single source of truth for app navigation.
 * Bottom tab bar on phones shows the 5 primary counter links;
 * the desktop sidebar and mobile drawer expose all 7.
 */
export const NAV_LINKS: NavLinkItem[] = [
  { href: "/live", label: "Live orders", shortLabel: "Live", icon: ChefHat, bottomNav: true },
  { href: "/pos", label: "New order", shortLabel: "New order", icon: PlusCircle, bottomNav: true },
  {
    href: "/orders",
    label: "All orders",
    shortLabel: "All orders",
    icon: ClipboardList,
    bottomNav: true,
  },
  { href: "/inventory", label: "Inventory", shortLabel: "Stock", icon: Package, bottomNav: true },
  { href: "/dashboard", label: "Dashboard", shortLabel: "Stats", icon: BarChart3, bottomNav: true },
  { href: "/customers", label: "Customers", shortLabel: "Customers", icon: Users, bottomNav: false },
  { href: "/menu", label: "Menu", shortLabel: "Menu", icon: LayoutGrid, bottomNav: false },
];

export const BOTTOM_NAV_LINKS = NAV_LINKS.filter((link) => link.bottomNav);
export const SECONDARY_NAV_LINKS = NAV_LINKS.filter((link) => !link.bottomNav);
