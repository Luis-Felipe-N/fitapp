"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Code,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteMealLog,
  importHistoryJson,
  upsertDailyMetric,
} from "@/app/actions";

interface HistoryLog {
  id: string;
  grams: number;
  mealType: string;
  consumedAt: string;
  food: {
    name: string;
    kcalPer100g: number;
    proteinPer100g: number;
    carbsPer100g: number;
    fatPer100g: number;
  };
}

interface MetricRow {
  date: string;
  waterMl: number;
  steps: number;
  sleepHours: number;
  workoutMinutes: number;
}

interface DaySummary {
  dateKey: string;
  label: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  items: HistoryLog[];
}

const WEEK_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const MEAL_LABELS: Record<string, string> = {
  cafe: "Café",
  almoco: "Almoço",
  lanche: "Lanche",
  jantar: "Jantar",
};

export function HistoryClient({
  kcalGoal,
  todayStr,
  metrics,
  logs,
}: {
  kcalGoal: number;
  todayStr: string;
  metrics: MetricRow[];
  logs: HistoryLog[];
}) {
  const [period, setPeriod] = useState<"D" | "S" | "M">("S");
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [showMetricModal, setShowMetricModal] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const todayMetric = metrics.find((m) => m.date === todayStr) ?? {
    date: todayStr,
    waterMl: 0,
    steps: 0,
    sleepHours: 0,
    workoutMinutes: 0,
  };

  const [stepsInput, setStepsInput] = useState(String(todayMetric.steps));
  const [sleepInput, setSleepInput] = useState(String(todayMetric.sleepHours));
  const [workoutInput, setWorkoutInput] = useState(
    String(todayMetric.workoutMinutes)
  );

  const dayMap = new Map<string, DaySummary>();
  for (const log of logs) {
    const d = new Date(log.consumedAt);
    const dateKey = d.toLocaleDateString("sv-SE");
    const label = d.toLocaleDateString("pt-BR", {
      weekday: "short",
      day: "2-digit",
      month: "short",
    });

    const f = log.grams / 100;
    const existing = dayMap.get(dateKey) ?? {
      dateKey,
      label,
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      items: [],
    };

    existing.kcal += log.food.kcalPer100g * f;
    existing.protein += log.food.proteinPer100g * f;
    existing.carbs += log.food.carbsPer100g * f;
    existing.fat += log.food.fatPer100g * f;
    existing.items.push(log);
    dayMap.set(dateKey, existing);
  }

  const days = Array.from(dayMap.values());

  // Build 7-day capsule chart data (last 7 days ending today)
  const chartBars = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toLocaleDateString("sv-SE");
    const summary = dayMap.get(key);
    const kcal = Math.round(summary?.kcal ?? 0);
    const pct = Math.min(100, Math.round((kcal / kcalGoal) * 100));
    return {
      key,
      label: WEEK_LABELS[d.getDay()],
      kcal,
      pct,
    };
  });

  const avgMetric = (key: keyof Omit<MetricRow, "date">) => {
    if (metrics.length === 0) return 0;
    const sum = metrics.reduce((acc, m) => acc + m[key], 0);
    return Math.round((sum / metrics.length) * 10) / 10;
  };

  const waterGlasses = Math.min(4, Math.floor(todayMetric.waterMl / 250));

  function handleAddWater() {
    startTransition(async () => {
      await upsertDailyMetric({
        date: todayStr,
        waterMl: todayMetric.waterMl + 250,
      });
    });
  }

  function handleSaveMetrics(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      await upsertDailyMetric({
        date: todayStr,
        steps: stepsInput,
        sleepHours: sleepInput,
        workoutMinutes: workoutInput,
      });
      setShowMetricModal(false);
    });
  }

  function handleImport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setImportError(null);
    const raw =
      jsonText || String(new FormData(e.currentTarget).get("json") ?? "");
    startTransition(async () => {
      try {
        await importHistoryJson(raw);
        setJsonText("");
        setShowImport(false);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : "JSON inválido");
      }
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
        <h1 className="text-base font-bold tracking-[-0.02em]">Estatísticas</h1>
        <button
          type="button"
          onClick={() => {
            setImportError(null);
            setShowImport(!showImport);
          }}
          aria-label="Importar JSON"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[#151824] border border-white/5 text-[#7C8AF8] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-[#1E2233] active:scale-[0.94]"
        >
          <Code className="h-4 w-4" />
        </button>
      </header>

      {showImport && (
        <form
          onSubmit={handleImport}
          className="space-y-3 rounded-3xl border border-white/10 bg-[#151824] p-4 animate-[sheet-up_240ms_var(--ease-drawer)]"
        >
          <textarea
            name="json"
            rows={4}
            placeholder='[{"date":"2026-12-10","kcal":1378,"protein":137,"carbs":127.5,"fat":32}]'
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            required
            className="w-full rounded-2xl border border-white/5 bg-[#1E2233] p-3 font-mono text-xs text-[#F3F5FA] outline-none focus:border-[#5B6CF6]"
          />
          {importError && (
            <p className="rounded-xl border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-300">
              {importError}
            </p>
          )}
          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-2xl bg-[#4B5CF0] py-2.5 text-sm font-semibold text-white active:scale-[0.97] disabled:opacity-50"
          >
            {isPending ? "Importando..." : "Importar Dias"}
          </button>
        </form>
      )}

      {/* 2. Capsule Bar Chart Card */}
      <section className="rounded-3xl bg-[#151824] border border-white/5 p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#F3F5FA]">Calorias</h2>
          <div className="flex items-center gap-1.5">
            {(["D", "S", "M"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`h-7 w-7 rounded-full text-xs font-semibold transition-[background-color,color,transform] duration-150 active:scale-95 ${
                  period === p
                    ? "bg-[#4B5CF0] text-white"
                    : "bg-[#1E2233] text-[#8E95A9]"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="relative flex gap-3 pt-2">
          {/* Y-axis */}
          <div className="flex flex-col justify-between pb-6 text-[10px] text-[#8E95A9] tabular-nums">
            <span>3k</span>
            <span>2k</span>
            <span>1k</span>
            <span>0</span>
          </div>

          {/* Bars */}
          <div className="relative flex-1 grid grid-cols-7 gap-2 items-end h-36 pb-6 border-b border-white/5">
            {chartBars.map((bar, idx) => {
              const isToday = idx === chartBars.length - 1;
              const heightPct = Math.min(
                100,
                Math.max(8, Math.round((bar.kcal / 3000) * 100))
              );
              return (
                <div
                  key={bar.key}
                  className="flex flex-col items-center justify-end h-full gap-2"
                >
                  <div
                    className={`w-full max-w-[26px] rounded-t-xl transition-[height] duration-300 ease-[var(--ease-out)] ${
                      isToday ? "bg-[#4B5CF0]" : "bg-[#1E2233]"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="absolute bottom-0 text-[10px] text-[#8E95A9]">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Indicadores Nutricionais */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#F3F5FA]">
            Indicadores de Nutrição
          </h2>
          <Link
            href="/schedule"
            className="text-xs font-medium text-[#4B5CF0] hover:underline"
          >
            Ver histórico
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Média 7 dias */}
          <div className="rounded-2xl bg-[#151824] border border-white/5 p-4 space-y-1">
            <p className="text-xs text-[#8E95A9]">Média 7 dias</p>
            <p className="text-xl font-bold tabular-nums text-[#F3F5FA]">
              {days.length
                ? Math.round(
                    days.slice(0, 7).reduce((s, d) => s + d.kcal, 0) /
                      Math.min(7, days.length)
                  )
                : 0}{" "}
              <span className="text-[10px] font-normal text-[#8E95A9]">
                KCAL
              </span>
            </p>
            <p className="text-xs text-[#F5A623] tabular-nums">
              {days.length
                ? Math.round(
                    days.slice(0, 7).reduce((s, d) => s + d.protein, 0) /
                      Math.min(7, days.length)
                  )
                : 0}
              g proteína/dia
            </p>
          </div>

          {/* Média 30 dias */}
          <div className="rounded-2xl bg-[#151824] border border-white/5 p-4 space-y-1">
            <p className="text-xs text-[#8E95A9]">Média 30 dias</p>
            <p className="text-xl font-bold tabular-nums text-[#F3F5FA]">
              {days.length
                ? Math.round(
                    days.reduce((s, d) => s + d.kcal, 0) / days.length
                  )
                : 0}{" "}
              <span className="text-[10px] font-normal text-[#8E95A9]">
                KCAL
              </span>
            </p>
            <p className="text-xs text-[#F5A623] tabular-nums">
              {days.length
                ? Math.round(
                    days.reduce((s, d) => s + d.protein, 0) / days.length
                  )
                : 0}
              g proteína/dia
            </p>
          </div>

          {/* Dias na Meta */}
          <div className="rounded-2xl bg-[#151824] border border-white/5 p-4 space-y-1">
            <p className="text-xs text-[#8E95A9]">Dias na Meta</p>
            <p className="text-xl font-bold tabular-nums text-[#F3F5FA]">
              {days.filter((d) => Math.round(d.kcal) <= kcalGoal).length}{" "}
              <span className="text-[10px] font-normal text-[#8E95A9]">
                / {days.length} DIAS
              </span>
            </p>
            <p className="text-xs text-[#8BC82B] tabular-nums">
              {days.length
                ? Math.round(
                    (days.filter((d) => Math.round(d.kcal) <= kcalGoal).length /
                      days.length) *
                      100
                  )
                : 0}
              % de adesão
            </p>
          </div>

          {/* Média de Macros */}
          <div className="rounded-2xl bg-[#151824] border border-white/5 p-4 space-y-1">
            <p className="text-xs text-[#8E95A9]">Média de Macros</p>
            <div className="space-y-0.5 text-xs tabular-nums pt-0.5">
              <p className="text-[#F5A623]">
                Proteína:{" "}
                <strong className="text-[#F3F5FA]">
                  {days.length
                    ? Math.round(
                        days.reduce((s, d) => s + d.protein, 0) / days.length
                      )
                    : 0}
                  g
                </strong>
              </p>
              <p className="text-[#8BC82B]">
                Carbo:{" "}
                <strong className="text-[#F3F5FA]">
                  {days.length
                    ? Math.round(
                        days.reduce((s, d) => s + d.carbs, 0) / days.length
                      )
                    : 0}
                  g
                </strong>
              </p>
              <p className="text-[#9B85F5]">
                Gordura:{" "}
                <strong className="text-[#F3F5FA]">
                  {days.length
                    ? Math.round(
                        days.reduce((s, d) => s + d.fat, 0) / days.length
                      )
                    : 0}
                  g
                </strong>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
