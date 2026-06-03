"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BookText, Network, Settings, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/calendar", icon: Calendar, label: "Calendario" },
  { href: "/notebooks", icon: BookText, label: "Notebooks" },
  { href: "/knowledge-graph", icon: Network, label: "Bussola" },
  { href: "/settings", icon: Settings, label: "Config" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-[68px] border-r border-[#1e1e1e] bg-[#0a0a0a] flex flex-col items-center py-6 gap-2">
      <div className="mb-6">
        <div className="h-10 w-10 bg-[#f3701e] flex items-center justify-center">
          <span className="text-[#111111] font-black text-base leading-none">M</span>
        </div>
      </div>

      <div className="w-8 border-t border-[#1e1e1e] mb-2" />

      <nav className="flex flex-col gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              className={cn(
                "group relative flex h-10 w-10 items-center justify-center transition-all duration-200",
                isActive
                  ? "bg-[#f3701e] text-[#111111]"
                  : "text-[#555] hover:text-[#e8d8c9] hover:bg-[#1a1a1a]"
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto">
        <div className="h-8 w-8 border border-[#2a2a2a] flex items-center justify-center text-[#555] text-xs font-mono">
          v0
        </div>
      </div>
    </aside>
  );
}
