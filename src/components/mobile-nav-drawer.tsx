"use client";

import { LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { logout } from "@/app/login/actions";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { CAFE_NAME } from "@/lib/brand";
import { BOTTOM_NAV_LINKS, SECONDARY_NAV_LINKS, type NavLinkItem } from "@/lib/nav-links";

function DrawerLinkList({
  links,
  pathname,
  onNavigate,
}: {
  links: NavLinkItem[];
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <ul className="flex flex-col gap-1">
      {links.map(({ href, label, icon: Icon }) => {
        const current = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              onClick={onNavigate}
              className="flex min-h-11 items-center gap-3 rounded-control px-3 text-sm text-ink-2 transition-colors hover:bg-raised hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:font-medium aria-[current=page]:text-ink aria-[current=page]:shadow-[inset_0_1px_0_var(--hairline)]"
            >
              <Icon size={18} strokeWidth={1.5} aria-hidden className="shrink-0" />
              <span>{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Mobile-only slide-over navigation drawer built on a native modal <dialog>
 * with CSS scroll-snap for swipe-to-dismiss and IntersectionObserver state sync.
 */
export function MobileNavDrawer({ ownerName }: { ownerName: string }) {
  const pathname = usePathname();
  const drawerId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);

  const openDrawer = useCallback(async () => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller || dialog.open) return;

    dialog.showModal();

    // Fallback for browsers without CSS scroll-initial-target: jump to the closed stop
    // (left: 0, spacer) before smooth-scrolling the right-side sheet into view.
    if (!CSS.supports("scroll-initial-target", "nearest")) {
      scroller.scrollTo({ left: 0, behavior: "instant" });
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
    }

    if (!dialog.open) return;
    scroller.scrollTo({ left: scroller.scrollWidth, behavior: "auto" });
  }, []);

  const closeDrawer = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollTo({ left: 0, behavior: "auto" });
  }, []);

  const closeImmediately = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    setExpanded(false);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    const visibleThreshold = Math.min(0.05, 1 / Math.max(window.innerWidth, 1));
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry || !dialog.open) return;
        if (entry.intersectionRatio < visibleThreshold) {
          dialog.close();
          setExpanded(false);
        } else if (entry.intersectionRatio >= 0.99) {
          setExpanded(true);
        }
      },
      { root: dialog, threshold: [visibleThreshold, 1] },
    );
    observer.observe(sheet);

    // Fallback backdrop fade for browsers without scroll-driven animations.
    const needsBackdropFallback = !CSS.supports("animation-timeline: scroll()");
    function handleScroll() {
      if (!dialog || !scroller || !sheet) return;
      const width = sheet.offsetWidth || 1;
      const ratio = Math.min(1, Math.max(0, scroller.scrollLeft / width));
      dialog.style.setProperty("--drawer-backdrop", String(ratio));
    }
    if (needsBackdropFallback) {
      scroller.addEventListener("scroll", handleScroll, { passive: true });
    }

    function handleCancel(event: Event) {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      } else {
        setExpanded(false);
      }
    }
    dialog.addEventListener("cancel", handleCancel);

    return () => {
      observer.disconnect();
      if (needsBackdropFallback) {
        scroller.removeEventListener("scroll", handleScroll);
      }
      dialog.removeEventListener("cancel", handleCancel);
    };
  }, [closeDrawer]);

  return (
    <>
      <button
        type="button"
        onClick={() => void openDrawer()}
        aria-label="Open menu"
        aria-expanded={expanded}
        aria-controls={drawerId}
        className="grid size-11 shrink-0 place-items-center rounded-control text-ink-2 transition-colors hover:bg-raised hover:text-ink"
      >
        <Menu size={20} strokeWidth={1.5} aria-hidden />
      </button>

      <dialog
        ref={dialogRef}
        id={drawerId}
        aria-label="Navigation menu"
        onClick={(event) => {
          if (sheetRef.current && !sheetRef.current.contains(event.target as Node)) {
            closeDrawer();
          }
        }}
        onClose={() => setExpanded(false)}
        className="nav-drawer"
      >
        <div ref={scrollerRef} className="nav-drawer-scroller">
          <div ref={sheetRef} className="nav-drawer-sheet">
            <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandLogo size={28} />
                <div className="min-w-0 leading-tight">
                  <span className="block truncate text-sm font-medium">{CAFE_NAME}</span>
                  <span className="block truncate text-xs text-ink-3">{ownerName}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close menu"
                autoFocus
                className="grid size-11 shrink-0 place-items-center rounded-control text-ink-3 transition-colors hover:bg-raised hover:text-ink"
              >
                <X size={18} strokeWidth={1.5} aria-hidden />
              </button>
            </div>

            <nav aria-label="Menu" className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
              <div className="flex flex-col gap-2">
                <p className="px-3 text-xs text-ink-3">Manage</p>
                <DrawerLinkList
                  links={SECONDARY_NAV_LINKS}
                  pathname={pathname}
                  onNavigate={closeImmediately}
                />
              </div>

              <div className="flex flex-col gap-2 border-t border-hairline pt-4">
                <p className="px-3 text-xs text-ink-3">Counter</p>
                <DrawerLinkList
                  links={BOTTOM_NAV_LINKS}
                  pathname={pathname}
                  onNavigate={closeImmediately}
                />
              </div>
            </nav>

            <div className="flex flex-col gap-1 border-t border-hairline p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <ThemeToggle />
              <form action={logout}>
                <button
                  type="submit"
                  className="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-sm text-ink-2 transition-colors hover:bg-raised hover:text-ink"
                >
                  <LogOut size={18} strokeWidth={1.5} aria-hidden />
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
