"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart2, Calendar, Home, Plus, Utensils } from "lucide-react";

export function BottomNav({ onQuickAdd }: { onQuickAdd?: () => void }) {
  const pathname = usePathname();

  const tabClass = (href: string) =>
    `flex flex-col items-center gap-1 px-2 py-1 text-[10px] font-medium transition-[color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.94] ${
      pathname === href ? "text-[#4B5CF0]" : "text-[#8E95A9] hover:text-[#F3F5FA]"
    }`;

  return (
    <nav className="fixed bottom-0 inset-x-0 max-w-md mx-auto bg-[#151824] border-t border-white/5 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex items-center justify-around z-40">
      <Link href="/" className={tabClass("/")}>
        <Home className="h-5 w-5 shrink-0" />
        <span>Home</span>
      </Link>

      <Link href="/history" className={tabClass("/history")}>
        <BarChart2 className="h-5 w-5 shrink-0" />
        <span>Estatísticas</span>
      </Link>

      {onQuickAdd ? (
        <button
          type="button"
          onClick={onQuickAdd}
          aria-label="Registrar refeição"
          className="flex items-center justify-center w-14 h-14 rounded-full -mt-7 bg-[#4B5CF0] text-white shadow-lg transition-[transform,filter] duration-150 ease-[var(--ease-out)] hover:brightness-110 active:scale-[0.94]"
        >
          <Plus className="h-6 w-6 stroke-[2.5]" />
        </button>
      ) : (
        <Link
          href="/?add=1"
          aria-label="Registrar refeição"
          className="flex items-center justify-center w-14 h-14 rounded-full -mt-7 bg-[#4B5CF0] text-white shadow-lg transition-[transform,filter] duration-150 ease-[var(--ease-out)] hover:brightness-110 active:scale-[0.94]"
        >
          <Plus className="h-6 w-6 stroke-[2.5]" />
        </Link>
      )}

      <Link href="/schedule" className={tabClass("/schedule")}>
        <Calendar className="h-5 w-5 shrink-0" />
        <span>Histórico</span>
      </Link>

      <Link href="/foods" className={tabClass("/foods")}>
        <Utensils className="h-5 w-5 shrink-0" />
        <span>Alimentos</span>
      </Link>
    </nav>
  );
}
