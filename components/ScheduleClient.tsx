"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  Dumbbell,
  Footprints,
  Plus,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import {
  createScheduleItem,
  deleteScheduleItem,
  toggleScheduleItem,
} from "@/app/actions";
import {
  SCHEDULE_CATEGORIES,
  type ScheduleCategory,
} from "@/lib/schemas";

interface ScheduleRow {
  id: string;
  date: string;
  title: string;
  startTime: string;
  endTime: string;
  category: string;
  completed: boolean;
}

const CATEGORY_STYLE: Record<
  ScheduleCategory,
  {
    label: string;
    card: string;
    circle: string;
    check: string;
    icon: typeof Footprints;
  }
> = {
  cardio: {
    label: "Cardio / Caminhada",
    card: "bg-[#8BC82B]/12 border-[#8BC82B]/20",
    circle: "bg-[#8BC82B] text-[#0B0D14]",
    check: "border-[#8BC82B] bg-[#8BC82B] text-[#0B0D14]",
    icon: Footprints,
  },
  meal: {
    label: "Refeição / Lanche",
    card: "bg-[#4B5CF0]/15 border-[#4B5CF0]/25",
    circle: "bg-[#4B5CF0] text-white",
    check: "border-[#4B5CF0] bg-[#4B5CF0] text-white",
    icon: Utensils,
  },
  workout: {
    label: "Treino / Musculação",
    card: "bg-[#F7B136]/12 border-[#F7B136]/20",
    circle: "bg-[#F7B136] text-[#0B0D14]",
    check: "border-[#F7B136] bg-[#F7B136] text-[#0B0D14]",
    icon: Dumbbell,
  },
};

const WEEK_INITIALS = ["D", "S", "T", "Q", "Q", "S", "S"];

export function ScheduleClient({
  todayStr,
  items,
}: {
  todayStr: string;
  items: ScheduleRow[];
}) {
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("07:00");
  const [endTime, setEndTime] = useState("07:45");
  const [category, setCategory] = useState<ScheduleCategory>("cardio");
  const [isPending, startTransition] = useTransition();

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${todayStr}T12:00:00`);
    d.setDate(d.getDate() - 3 + i);
    return {
      dateStr: d.toLocaleDateString("sv-SE"),
      initial: WEEK_INITIALS[d.getDay()],
      dayNum: d.getDate(),
    };
  });

  const monthLabel = new Date(`${selectedDate}T12:00:00`).toLocaleDateString(
    "pt-BR",
    { month: "long", year: "numeric" }
  );

  const dayItems = items.filter((i) => i.date === selectedDate);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      await createScheduleItem({
        date: selectedDate,
        title,
        startTime,
        endTime,
        category,
      });
      setTitle("");
      setShowAdd(false);
    });
  }

  return (
    <div className="px-4 pt-5 space-y-5">
      {/* 1. Header */}
      <header className="flex items-center justify-between">
        <Link
          href="/"
          aria-label="Voltar"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[#151824] border border-white/5 text-[#F3F5FA] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-[#1E2233] active:scale-[0.94]"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-base font-bold capitalize tracking-[-0.02em]">
          {monthLabel} ⌄
        </h1>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          aria-label="Nova atividade"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[#151824] border border-white/5 text-[#F3F5FA] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-[#1E2233] active:scale-[0.94]"
        >
          <Plus className="h-5 w-5" />
        </button>
      </header>

      {/* 2. Seletor Semanal Horizontal */}
      <div className="grid grid-cols-7 gap-1.5">
        {weekDays.map((d) => {
          const active = d.dateStr === selectedDate;
          return (
            <button
              key={d.dateStr}
              type="button"
              onClick={() => setSelectedDate(d.dateStr)}
              className="flex flex-col items-center gap-2 rounded-2xl bg-[#151824] border border-white/5 py-2.5 transition-[transform] duration-150 active:scale-[0.95]"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  active ? "bg-[#8BC82B]" : "bg-transparent"
                }`}
              />
              <span className="text-[11px] font-medium text-[#8E95A9]">
                {d.initial}
              </span>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                  active
                    ? "bg-[#4B5CF0] text-white"
                    : "text-[#F3F5FA]"
                }`}
              >
                {d.dayNum}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. Timeline por Horário */}
      <section className="space-y-3">
        {dayItems.map((item) => {
          const style =
            CATEGORY_STYLE[item.category as ScheduleCategory] ??
            CATEGORY_STYLE.meal;
          const Icon = style.icon;

          return (
            <div key={item.id} className="flex items-stretch gap-3">
              <div className="w-12 shrink-0 border-r border-white/5 py-2 text-right pr-3">
                <span className="text-xs font-medium text-[#8E95A9] tabular-nums">
                  {item.startTime}
                </span>
              </div>

              <div
                className={`flex flex-1 items-center justify-between rounded-2xl border p-3.5 ${style.card}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${style.circle}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-sm font-semibold ${
                        item.completed
                          ? "line-through text-[#8E95A9]"
                          : "text-[#F3F5FA]"
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-[#8E95A9] tabular-nums">
                      {item.startTime} - {item.endTime}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      startTransition(() =>
                        toggleScheduleItem(item.id, !item.completed)
                      )
                    }
                    aria-label="Concluir atividade"
                    className={`flex h-6 w-6 items-center justify-center rounded-lg border transition-[background-color,transform] duration-150 active:scale-90 ${
                      item.completed
                        ? style.check
                        : "border-white/25 bg-transparent"
                    }`}
                  >
                    {item.completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      startTransition(() => deleteScheduleItem(item.id))
                    }
                    aria-label="Excluir atividade"
                    className="p-1 text-[#8E95A9] hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {dayItems.length === 0 && (
          <p className="py-12 text-center text-sm text-[#8E95A9]">
            Nenhuma atividade agendada para este dia. Toque no + para adicionar.
          </p>
        )}
      </section>

      {/* Modal: Nova Atividade */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 animate-[fade-in_180ms_var(--ease-out)]">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-4 rounded-3xl border border-white/10 bg-[#151824] p-5 animate-[sheet-up_240ms_var(--ease-drawer)]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F3F5FA]">
                Nova Atividade
              </h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-[#8E95A9] hover:text-[#F3F5FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <input
              type="text"
              placeholder="Título (ex: Caminhada Matinal)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-3 text-sm text-[#F3F5FA] placeholder:text-[#8E95A9] outline-none focus:border-[#5B6CF6]"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-2.5 text-sm text-[#F3F5FA] outline-none"
              />
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-2.5 text-sm text-[#F3F5FA] outline-none"
              />
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ScheduleCategory)}
              className="w-full rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-3 text-sm text-[#F3F5FA] outline-none"
            >
              {SCHEDULE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_STYLE[c].label}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-2xl bg-[#4B5CF0] py-3 text-sm font-semibold text-white active:scale-[0.97] disabled:opacity-50"
            >
              {isPending ? "Salvando..." : "Salvar Atividade"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
