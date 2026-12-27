"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/cn";
import {
  BoxIcon,
  FlameIcon,
  HomeIcon,
  MenuBookIcon,
  ReceiptIcon,
  TableIcon,
  UsersIcon,
} from "../icons";
import type { NavItem, NavKey } from "./nav-items";

const ICONS: Record<NavKey, ComponentType<SVGProps<SVGSVGElement>>> = {
  home: HomeIcon,
  orders: ReceiptIcon,
  tables: TableIcon,
  kitchen: FlameIcon,
  products: MenuBookIcon,
  inventory: BoxIcon,
  users: UsersIcon,
};

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

type Item = Pick<NavItem, "key" | "href" | "label">;

export function SidebarLinks({ items }: { items: Item[] }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-1">
      {items.map(({ key, href, label }) => {
        const Icon = ICONS[key];
        const active = isActive(pathname, href);
        return (
          <li key={key}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-white/10 text-white"
                  : "text-white/65 hover:bg-white/5 hover:text-white",
              )}
            >
              <Icon className={cn("size-5", active && "text-brand-500")} />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Barra inferior para móvil: máximo 5 accesos para que sean tocables. */
export function BottomLinks({ items }: { items: Item[] }) {
  const pathname = usePathname();
  return (
    <ul className="grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map(({ key, href, label }) => {
        const Icon = ICONS[key];
        const active = isActive(pathname, href);
        return (
          <li key={key}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-medium",
                active ? "text-brand-600" : "text-ink-700/70",
              )}
            >
              <Icon className="size-5" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
