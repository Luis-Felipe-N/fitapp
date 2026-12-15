"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  Apple,
  Bell,
  Coffee,
  Flame,
  Moon,
  MoreVertical,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { createMealLog, deleteMealLog, updateGoals } from "@/app/actions";
import { BottomNav } from "@/components/BottomNav";
import { MEAL_TYPES, type MealType } from "@/lib/schemas";

const MEAL_META: Record<
  MealType,
  { label: string; icon: typeof Coffee; range: string }
> = {
  cafe: { label: "Café da Manhã", icon: Coffee, range: "400–550 kcal" },
  almoco: { label: "Almoço", icon: UtensilsCrossed, range: "550–750 kcal" },
  lanche: { label: "Lanche", icon: Apple, range: "250–400 kcal" },
  jantar: { label: "Jantar", icon: Moon, range: "500–650 kcal" },
};

interface LogItem {
  id: string;
  grams: number;
  mealType: string;
  food: {
    name: string;
    kcalPer100g: number;
    proteinPer100g: number;
    carbsPer100g: number;
    fatPer100g: number;
  };
}

interface FoodOption {
  id: string;
  name: string;
  kcalPer100g: number;
  proteinPer100g: number;
}

interface Goals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia,";
  if (h < 18) return "Boa tarde,";
  return "Boa noite,";
}

export function DashboardClient({
  userName,
  userImage,
  goals,
  logs,
  foods,
}: {
  userName: string;
  userImage: string | null;
  goals: Goals;
  logs: LogItem[];
  foods: FoodOption[];
}) {
  const [greeting, setGreeting] = useState("Olá,");
  useEffect(() => {
    setGreeting(getGreeting());
  }, []);

  const [search, setSearch] = useState("");
  const [collapsedMeals, setCollapsedMeals] = useState<Record<string, boolean>>({});
  const [openAdd, setOpenAdd] = useState(false);
  const [openGoals, setOpenGoals] = useState(false);

  const [foodId, setFoodId] = useState(foods[0]?.id ?? "");
  const [grams, setGrams] = useState("");
  const [mealType, setMealType] = useState<MealType>("almoco");

  const [kcalGoal, setKcalGoal] = useState(String(goals.kcal));
  const [proteinGoal, setProteinGoal] = useState(String(goals.protein));
  const [carbsGoal, setCarbsGoal] = useState(String(goals.carbs));
  const [fatGoal, setFatGoal] = useState(String(goals.fat));

  const [isPending, startTransition] = useTransition();

  const totals = logs.reduce(
    (acc, log) => {
      const f = log.grams / 100;
      acc.kcal += log.food.kcalPer100g * f;
      acc.protein += log.food.proteinPer100g * f;
      acc.carbs += log.food.carbsPer100g * f;
      acc.fat += log.food.fatPer100g * f;
      return acc;
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const kcalConsumed = Math.round(totals.kcal);
  const proteinConsumed = Math.round(totals.protein);
  const carbsConsumed = Math.round(totals.carbs);
  const fatConsumed = Math.round(totals.fat);

  const remaining = goals.kcal - kcalConsumed;
  const kcalPct = Math.min(100, Math.round((kcalConsumed / goals.kcal) * 100));
  const carbsPct = Math.min(100, Math.round((carbsConsumed / goals.carbs) * 100));
  const proteinPct = Math.min(
    100,
    Math.round((proteinConsumed / goals.protein) * 100)
  );
  const fatPct = Math.min(100, Math.round((fatConsumed / goals.fat) * 100));

  const selectedFoodId = foodId || foods[0]?.id || "";
  const searchResults = search.trim()
    ? foods
        .filter((f) => f.name.toLowerCase().includes(search.toLowerCase()))
        .slice(0, 5)
    : [];

  function openModalWith(type: MealType, preselectFoodId?: string) {
    setMealType(type);
    if (preselectFoodId) setFoodId(preselectFoodId);
    setOpenAdd(true);
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      await createMealLog({ foodId: selectedFoodId, grams, mealType });
      setGrams("");
      setSearch("");
      setOpenAdd(false);
    });
  }

  function handleSaveGoals(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      await updateGoals({
        dailyKcalGoal: kcalGoal,
        dailyProteinGoal: proteinGoal,
        dailyCarbsGoal: carbsGoal,
        dailyFatGoal: fatGoal,
      });
      setOpenGoals(false);
    });
  }

  return (
    <>
      <div className="px-4 pt-5 space-y-5">
        {/* 1. Header */}
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs text-[#8E95A9]">{greeting}</p>
            <h1 className="text-lg font-bold tracking-[-0.02em] text-[#F3F5FA]">
              {userName}
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/schedule"
              aria-label="Agenda"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#151824] border border-white/5 text-[#F3F5FA] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-[#1E2233] active:scale-[0.94]"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <Link
              href="/foods"
              aria-label="Perfil e Alimentos"
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1E2233] border border-white/10 text-xs font-bold text-[#F3F5FA]"
            >
              {userImage ? (
                <img
                  src={userImage}
                  alt={userName}
                  className="h-full w-full object-cover"
                />
              ) : (
                userName.slice(0, 2).toUpperCase()
              )}
            </Link>
          </div>
        </header>

        {/* 2. Search Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-3.5 h-4 w-4 text-[#8E95A9]" />
          <input
            type="search"
            placeholder="Buscar alimento para registrar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-2xl bg-[#151824] border border-white/5 pl-10 pr-4 py-3 text-sm text-[#F3F5FA] placeholder:text-[#8E95A9] outline-none focus:border-[#5B6CF6]"
          />
          {searchResults.length > 0 && (
            <div className="absolute left-0 right-0 top-13 z-30 rounded-2xl bg-[#151824] border border-white/10 shadow-2xl divide-y divide-white/5 overflow-hidden">
              {searchResults.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => openModalWith("almoco", f.id)}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs hover:bg-[#1E2233]"
                >
                  <span className="font-medium text-[#F3F5FA]">{f.name}</span>
                  <span className="text-[#8E95A9] tabular-nums">
                    {f.kcalPer100g} kcal/100g
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 3. Hero Card — Calorias Diárias */}
        <section className="rounded-3xl bg-[#4B5CF0] p-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-sm font-medium text-white/95">
              <span>Calorias Diárias</span>
              <Flame className="h-4 w-4 text-[#F7B136] fill-[#F7B136]" />
            </div>
            <button
              type="button"
              onClick={() => setOpenGoals(true)}
              aria-label="Editar metas"
              className="rounded-full p-1 text-white/80 hover:bg-white/10 active:scale-95"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-0.5">
            <p className="text-xs text-white/80 tabular-nums">
              Consumido {kcalConsumed} kcal
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold tracking-[-0.03em] tabular-nums">
                {Math.abs(remaining)}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-white/85">
                {remaining >= 0 ? "KCAL RESTANTES" : "KCAL ACIMA"}
              </span>
            </div>
          </div>

          {/* Solid Progress Bar */}
          <div className="mt-5 overflow-hidden rounded-full bg-black/25">
            <div
              className="flex h-full items-center justify-end rounded-full bg-[#1E2B99] px-2 transition-[width] duration-300 ease-[var(--ease-out)]"
              style={{ width: `${Math.max(16, kcalPct)}%` }}
            >
              <span className="text-[10px] font-bold text-white tabular-nums">
                {kcalPct}%
              </span>
            </div>
          </div>
        </section>

        {/* 4. Cards de Macros (3 colunas) */}
        <section className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-[#151824] border border-white/5 p-3.5 space-y-2">
            <p className="text-[11px] text-[#8E95A9]">Carbos</p>
            <p className="text-xs font-bold tabular-nums text-[#F3F5FA]">
              {carbsConsumed} <span className="text-[#8E95A9] font-normal">/ {goals.carbs}g</span>
            </p>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1E2233]">
              <div
                className="h-full rounded-full bg-[#8BC82B] transition-[width] duration-300 ease-[var(--ease-out)]"
                style={{ width: `${carbsPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#151824] border border-white/5 p-3.5 space-y-2">
            <p className="text-[11px] text-[#8E95A9]">Proteína</p>
            <p className="text-xs font-bold tabular-nums text-[#F3F5FA]">
              {proteinConsumed} <span className="text-[#8E95A9] font-normal">/ {goals.protein}g</span>
            </p>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1E2233]">
              <div
                className="h-full rounded-full bg-[#F5A623] transition-[width] duration-300 ease-[var(--ease-out)]"
                style={{ width: `${proteinPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#151824] border border-white/5 p-3.5 space-y-2">
            <p className="text-[11px] text-[#8E95A9]">Gordura</p>
            <p className="text-xs font-bold tabular-nums text-[#F3F5FA]">
              {fatConsumed} <span className="text-[#8E95A9] font-normal">/ {goals.fat}g</span>
            </p>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1E2233]">
              <div
                className="h-full rounded-full bg-[#9B85F5] transition-[width] duration-300 ease-[var(--ease-out)]"
                style={{ width: `${fatPct}%` }}
              />
            </div>
          </div>
        </section>

        {/* 5. Seção "Refeições do Dia" */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F3F5FA]">
              Refeições do Dia
            </h2>
            <Link
              href="/history"
              className="text-xs font-medium text-[#7C8AF8] hover:underline"
            >
              Ver tudo
            </Link>
          </div>

          <div className="space-y-2.5">
            {[...MEAL_TYPES].reverse().map((type) => {
              const mealLogs = logs.filter((l) => l.mealType === type);
              if (mealLogs.length === 0) return null;
              const mealKcal = Math.round(
                mealLogs.reduce(
                  (sum, l) => sum + (l.food.kcalPer100g * l.grams) / 100,
                  0
                )
              );
              const isExpanded = !collapsedMeals[type];
              const meta = MEAL_META[type];
              const MealIcon = meta.icon;

              return (
                <div
                  key={type}
                  className="rounded-2xl bg-[#151824] border border-white/5 overflow-hidden"
                >
                  <div className="flex items-center justify-between p-3.5">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setCollapsedMeals((prev) => ({
                          ...prev,
                          [type]: !prev[type],
                        }))
                      }
                      className="flex flex-1 items-center gap-3 text-left min-w-0"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1E2233] text-[#7C8AF8]">
                        <MealIcon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F3F5FA]">
                          {meta.label}
                        </p>
                        <p className="truncate text-xs text-[#8E95A9] tabular-nums">
                          Consumido {mealKcal} kcal • Meta {meta.range}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => openModalWith(type)}
                      disabled={foods.length === 0}
                      aria-label={`Adicionar em ${meta.label}`}
                      className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#F3F5FA] transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[#1E2233] active:scale-[0.92] disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  {isExpanded && mealLogs.length > 0 && (
                    <ul className="border-t border-white/5 divide-y divide-white/5 bg-[#0B0D14]/40">
                      {mealLogs.map((log) => {
                        const f = log.grams / 100;
                        return (
                          <li
                            key={log.id}
                            className="flex items-center justify-between px-4 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium text-[#F3F5FA]">
                                {log.food.name}{" "}
                                <span className="text-[#8E95A9]">
                                  ({log.grams}g)
                                </span>
                              </p>
                              <p className="text-[#8E95A9] tabular-nums">
                                {Math.round(log.food.kcalPer100g * f)} kcal · P{" "}
                                {Math.round(log.food.proteinPer100g * f)}g
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                startTransition(() => deleteMealLog(log.id))
                              }
                              className="p-1.5 text-[#8E95A9] hover:text-red-400"
                              aria-label="Excluir registro"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
            {logs.length === 0 && (
              <p className="rounded-2xl bg-[#151824] border border-white/5 py-8 text-center text-xs text-[#8E95A9]">
                Nenhuma refeição registrada hoje. Toque no + para adicionar.
              </p>
            )}
          </div>
        </section>
      </div>

      <BottomNav onQuickAdd={() => openModalWith("almoco")} />

      {/* Modal: Registrar Consumo */}
      {openAdd && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 animate-[fade-in_180ms_var(--ease-out)]">
          <form
            onSubmit={handleAdd}
            className="w-full max-w-md space-y-4 rounded-3xl border border-white/10 bg-[#151824] p-5 animate-[sheet-up_240ms_var(--ease-drawer)]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F3F5FA]">
                Registrar Consumo
              </h2>
              <button
                type="button"
                onClick={() => setOpenAdd(false)}
                className="text-[#8E95A9] hover:text-[#F3F5FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {foods.length === 0 ? (
              <p className="text-xs text-[#8E95A9]">
                Cadastre um alimento primeiro em{" "}
                <Link href="/foods" className="text-[#7C8AF8] underline">
                  Alimentos
                </Link>
                .
              </p>
            ) : (
              <>
                <select
                  value={selectedFoodId}
                  onChange={(e) => setFoodId(e.target.value)}
                  className="w-full rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-3 text-sm text-[#F3F5FA] outline-none focus:border-[#5B6CF6]"
                >
                  {foods.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.kcalPer100g} kcal/100g)
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="number"
                    step="1"
                    placeholder="Gramas (ex: 150)"
                    value={grams}
                    onChange={(e) => setGrams(e.target.value)}
                    required
                    className="rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-3 text-sm text-[#F3F5FA] placeholder:text-[#8E95A9] outline-none focus:border-[#5B6CF6]"
                  />
                  <select
                    value={mealType}
                    onChange={(e) => setMealType(e.target.value as MealType)}
                    className="rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-3 text-sm text-[#F3F5FA] outline-none focus:border-[#5B6CF6]"
                  >
                    {MEAL_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {MEAL_META[t].label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full rounded-2xl bg-[#8BC82B] py-3 text-sm font-semibold text-[#0B0D14] transition-[transform,filter] duration-150 ease-[var(--ease-out)] hover:brightness-105 active:scale-[0.97] disabled:opacity-50"
                >
                  {isPending ? "Salvando..." : "Salvar"}
                </button>
              </>
            )}
          </form>
        </div>
      )}

      {/* Modal: Editar Metas */}
      {openGoals && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 animate-[fade-in_180ms_var(--ease-out)]">
          <form
            onSubmit={handleSaveGoals}
            className="w-full max-w-md space-y-4 rounded-3xl border border-white/10 bg-[#151824] p-5 animate-[sheet-up_240ms_var(--ease-drawer)]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F3F5FA]">
                Metas Diárias
              </h2>
              <button
                type="button"
                onClick={() => setOpenGoals(false)}
                className="text-[#8E95A9] hover:text-[#F3F5FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 text-xs text-[#8E95A9]">
                <span>Calorias (kcal)</span>
                <input
                  type="number"
                  value={kcalGoal}
                  onChange={(e) => setKcalGoal(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-white/5 bg-[#1E2233] px-3 py-2.5 text-sm text-[#F3F5FA] outline-none"
                />
              </label>
              <label className="space-y-1 text-xs text-[#8E95A9]">
                <span>Proteína (g)</span>
                <input
                  type="number"
                  value={proteinGoal}
                  onChange={(e) => setProteinGoal(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-white/5 bg-[#1E2233] px-3 py-2.5 text-sm text-[#F3F5FA] outline-none"
                />
              </label>
              <label className="space-y-1 text-xs text-[#8E95A9]">
                <span>Carbos (g)</span>
                <input
                  type="number"
                  value={carbsGoal}
                  onChange={(e) => setCarbsGoal(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-white/5 bg-[#1E2233] px-3 py-2.5 text-sm text-[#F3F5FA] outline-none"
                />
              </label>
              <label className="space-y-1 text-xs text-[#8E95A9]">
                <span>Gordura (g)</span>
                <input
                  type="number"
                  value={fatGoal}
                  onChange={(e) => setFatGoal(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-white/5 bg-[#1E2233] px-3 py-2.5 text-sm text-[#F3F5FA] outline-none"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-2xl bg-[#4B5CF0] py-3 text-sm font-semibold text-white transition-[transform,filter] duration-150 ease-[var(--ease-out)] hover:brightness-110 active:scale-[0.97] disabled:opacity-50"
            >
              {isPending ? "Salvando..." : "Salvar Metas"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
