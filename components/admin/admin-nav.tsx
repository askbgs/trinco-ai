"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Bot, FolderTree, LayoutDashboard, MapPin, MessageSquareHeart, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/destinations", label: "Destinations", icon: MapPin },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/feedback", label: "Feedback", icon: MessageSquareHeart },
  { href: "/admin/ai-settings", label: "AI model settings", icon: Bot },
  { href: "/admin/ai-usage", label: "AI usage & analytics", icon: Activity },
];

export function AdminNav({ name }: { name: string }) {
  const pathname = usePathname();
  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-navy/45">Admin · {name}</p>
      <nav className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col" aria-label="Admin">
        {links.map((l) => {
          const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
          return (
            <Link key={l.href} href={l.href} className={cn("flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition", active ? "bg-navy text-white" : "text-navy/70 hover:bg-navy/5")}>
              <l.icon className="size-4" /> {l.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
