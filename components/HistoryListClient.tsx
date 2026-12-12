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
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  createMealLog,
  deleteMealLog,
  importHistoryJson,
  updateMealLog,
} from "@/app/actions";
import { MEAL_TYPES, type MealType } from "@/lib/schemas";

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

interface DaySummary {
  dateKey: string;
  label: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  items: HistoryLog[];
}

const MEAL_LABELS: Record<string, string> = {
  cafe: "Café",
  almoco: "Almoço",
  lanche: "Lanche",
  jantar: "Jantar",
};

interface FoodOption {
  id: string;
  name: string;
  kcalPer100g: number;
}

export function HistoryListClient({
  kcalGoal,
  foods,
  logs,
}: {
  kcalGoal: number;
  foods: FoodOption[];
  logs: HistoryLog[];
}) {
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);

  const [addForDate, setAddForDate] = useState<string | null>(null);
  const [addFoodId, setAddFoodId] = useState(foods[0]?.id ?? "");
  const [addGrams, setAddGrams] = useState("");
  const [addMealType, setAddMealType] = useState<MealType>("almoco");

  const [editingItem, setEditingItem] = useState<HistoryLog | null>(null);
  const [editGrams, setEditGrams] = useState("");
  const [editMealType, setEditMealType] = useState<MealType>("almoco");

  const [isPending, startTransition] = useTransition();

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
      <header className="flex items-center justify-between">
        <Link
          href="/"
          aria-label="Voltar"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[#151824] border border-white/5 text-[#F3F5FA] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-[#1E2233] active:scale-[0.94]"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-base font-bold tracking-[-0.02em]">Histórico</h1>
        <button
          type="button"
          onClick={() => {
            setImportError(null);
            setShowImport(!showImport);
          }}
          aria-label="Importar JSON"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[#151824] border border-white/5 text-[#4B5CF0] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-[#1E2233] active:scale-[0.94]"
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
            className="w-full rounded-2xl border border-white/5 bg-[#1E2233] p-3 font-mono text-xs text-[#F3F5FA] outline-none focus:border-[#4B5CF0]"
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

      <section className="space-y-2.5">
        {days.map((day) => {
          const isOpen = expandedDay === day.dateKey;
          const withinGoal = Math.round(day.kcal) <= kcalGoal;

          return (
            <div
              key={day.dateKey}
              className="rounded-2xl border border-white/5 bg-[#151824] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedDay(isOpen ? null : day.dateKey)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold capitalize text-[#F3F5FA]">
                      {day.label}
                    </span>
                    {withinGoal ? (
                      <CheckCircle2 className="h-4 w-4 text-[#8BC82B]" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-[#F5A623]" />
                    )}
                  </div>
                  <p className="text-xs text-[#8E95A9] tabular-nums">
                    {Math.round(day.kcal)} kcal · P {Math.round(day.protein)}g · C{" "}
                    {Math.round(day.carbs)}g · G {Math.round(day.fat)}g
                  </p>
                </div>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#8E95A9]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#8E95A9]" />
                )}
              </button>

              {isOpen && (
                <ul className="border-t border-white/5 divide-y divide-white/5 bg-[#0B0D14]/40">
                  {day.items.map((item) => {
                    const f = item.grams / 100;
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between px-4 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-medium text-[#F3F5FA]">
                            <span className="mr-1.5 rounded-md bg-[#1E2233] px-1.5 py-0.5 text-[10px] text-[#4B5CF0]">
                              {MEAL_LABELS[item.mealType] ?? item.mealType}
                            </span>
                            {item.food.name}{" "}
                            <span className="text-[#8E95A9]">
                              ({item.grams}g)
                            </span>
                          </p>
                          <p className="text-[#8E95A9] tabular-nums">
                            {Math.round(item.food.kcalPer100g * f)} kcal · P{" "}
                            {Math.round(item.food.proteinPer100g * f)}g
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItem(item);
                              setEditGrams(String(item.grams));
                              setEditMealType(
                                (item.mealType as MealType) || "almoco"
                              );
                            }}
                            className="p-1.5 text-[#8E95A9] hover:text-[#4B5CF0]"
                            aria-label="Editar item"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              startTransition(() => deleteMealLog(item.id))
                            }
                            disabled={isPending}
                            className="p-1.5 text-[#8E95A9] hover:text-red-400"
                            aria-label="Excluir item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                  {foods.length > 0 && (
                    <li className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAddForDate(day.dateKey);
                          setAddFoodId(foods[0]?.id ?? "");
                          setAddGrams("");
                          setAddMealType("almoco");
                        }}
                        className="flex items-center gap-1.5 text-xs font-medium text-[#4B5CF0] hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Adicionar item neste dia
                      </button>
                    </li>
                  )}
                </ul>
              )}
            </div>
          );
        })}

        {days.length === 0 && (
          <p className="py-12 text-center text-sm text-[#8E95A9]">
            Nenhum registro nos últimos 30 dias.
          </p>
        )}
      </section>

      {/* Modal: Adicionar item em dia passado */}
      {addForDate && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 animate-[fade-in_180ms_var(--ease-out)]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              startTransition(async () => {
                await createMealLog({
                  foodId: addFoodId || foods[0]?.id || "",
                  grams: addGrams,
                  mealType: addMealType,
                  consumedAt: `${addForDate}T12:00:00-03:00`,
                });
                setAddForDate(null);
              });
            }}
            className="w-full max-w-md space-y-4 rounded-3xl border border-white/10 bg-[#151824] p-5 animate-[sheet-up_240ms_var(--ease-drawer)]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F3F5FA]">
                Adicionar em {addForDate}
              </h2>
              <button
                type="button"
                onClick={() => setAddForDate(null)}
                className="text-[#8E95A9] hover:text-[#F3F5FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <select
              value={addFoodId || foods[0]?.id || ""}
              onChange={(e) => setAddFoodId(e.target.value)}
              className="w-full rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-3 text-sm text-[#F3F5FA] outline-none"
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
                placeholder="Gramas"
                value={addGrams}
                onChange={(e) => setAddGrams(e.target.value)}
                required
                className="rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-3 text-sm text-[#F3F5FA] outline-none"
              />
              <select
                value={addMealType}
                onChange={(e) => setAddMealType(e.target.value as MealType)}
                className="rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-3 text-sm text-[#F3F5FA] outline-none"
              >
                {MEAL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {MEAL_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-2xl bg-[#4B5CF0] py-3 text-sm font-semibold text-white active:scale-[0.97] disabled:opacity-50"
            >
              {isPending ? "Salvando..." : "Salvar"}
            </button>
          </form>
        </div>
      )}

      {/* Modal: Editar item */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 animate-[fade-in_180ms_var(--ease-out)]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              startTransition(async () => {
                await updateMealLog(
                  editingItem.id,
                  Number(editGrams),
                  editMealType
                );
                setEditingItem(null);
              });
            }}
            className="w-full max-w-md space-y-4 rounded-3xl border border-white/10 bg-[#151824] p-5 animate-[sheet-up_240ms_var(--ease-drawer)]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F3F5FA]">
                Editar {editingItem.food.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-[#8E95A9] hover:text-[#F3F5FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                step="1"
                value={editGrams}
                onChange={(e) => setEditGrams(e.target.value)}
                required
                className="rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-3 text-sm text-[#F3F5FA] outline-none"
              />
              <select
                value={editMealType}
                onChange={(e) => setEditMealType(e.target.value as MealType)}
                className="rounded-2xl border border-white/5 bg-[#1E2233] px-3.5 py-3 text-sm text-[#F3F5FA] outline-none"
              >
                {MEAL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {MEAL_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-2xl bg-[#4B5CF0] py-3 text-sm font-semibold text-white active:scale-[0.97] disabled:opacity-50"
            >
              {isPending ? "Salvando..." : "Atualizar"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
