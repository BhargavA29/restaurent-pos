"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS } from "@/lib/nav-links";

/** One list of links. Full sidebar on laptops; 5 counter tabs on phones (rest live in the drawer). */
export function Nav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="contents">
      <ul className="flex w-full justify-around gap-1 md:flex-col md:justify-start md:gap-0.5">
        {NAV_LINKS.map(({ href, label, shortLabel, icon: Icon, bottomNav }) => {
          const current = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li
              key={href}
              className={bottomNav ? "min-w-0 flex-1 md:flex-none" : "hidden md:block"}
            >
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-control px-1 text-[11px] leading-none text-ink-3 transition-colors hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:text-ink aria-[current=page]:shadow-[inset_0_1px_0_var(--hairline)] md:min-h-9 md:flex-row md:justify-start md:gap-2.5 md:px-3 md:text-sm md:leading-normal"
              >
                <Icon size={18} strokeWidth={1.5} aria-hidden className="shrink-0" />
                <span className="truncate md:hidden">{shortLabel}</span>
                <span className="hidden md:inline">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
