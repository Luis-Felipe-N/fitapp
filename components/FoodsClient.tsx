"use client";

import { useState, useTransition } from "react";
import { Camera, ChefHat, Code, Plus, Search, Trash2, X } from "lucide-react";
import {
  createFood,
  createFoodsFromJson,
  createRecipe,
  deleteFood,
} from "@/app/foods/actions";

interface Food {
  id: string;
  name: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  isRecipe: boolean;
}

type Tab = "manual" | "json" | "ocr";

export function FoodsClient({ foods }: { foods: Food[] }) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab | null>(null);
  const [showRecipeModal, setShowRecipeModal] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Manual / OCR form state
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [ocrLoading, setOcrLoading] = useState(false);

  // JSON state
  const [jsonText, setJsonText] = useState("");

  // Recipe state
  const [recipeName, setRecipeName] = useState("");
  const [finalWeight, setFinalWeight] = useState("");
  const [ingredients, setIngredients] = useState<{ foodId: string; grams: string }[]>([
    { foodId: foods[0]?.id ?? "", grams: "" },
  ]);

  const filtered = foods.filter((f) =>
    f.name.toLowerCase().includes(query.toLowerCase())
  );

  function resetManual() {
    setName("");
    setKcal("");
    setProtein("");
    setCarbs("");
    setFat("");
    setError(null);
  }

  async function handleOcrUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setOcrLoading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/ocr", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Falha ao ler tabela nutricional");
      const data = await res.json();
      setName(data.name ?? "");
      setKcal(String(data.kcalPer100g ?? ""));
      setProtein(String(data.proteinPer100g ?? ""));
      setCarbs(String(data.carbsPer100g ?? ""));
      setFat(String(data.fatPer100g ?? ""));
      setTab("manual");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro no OCR");
    } finally {
      setOcrLoading(false);
    }
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await createFood({
          name,
          kcalPer100g: kcal,
          proteinPer100g: protein,
          carbsPer100g: carbs,
          fatPer100g: fat,
        });
        resetManual();
        setTab(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao salvar alimento");
      }
    });
  }

  function handleJsonSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const raw =
      jsonText || String(new FormData(e.currentTarget).get("json") ?? "");
    startTransition(async () => {
      try {
        await createFoodsFromJson(raw);
        setJsonText("");
        setTab(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "JSON inválido");
      }
    });
  }

  function handleRecipeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await createRecipe({
          name: recipeName,
          finalWeightGrams: finalWeight,
          ingredients: ingredients.filter((i) => i.foodId && i.grams),
        });
        setRecipeName("");
        setFinalWeight("");
        setIngredients([{ foodId: foods[0]?.id ?? "", grams: "" }]);
        setShowRecipeModal(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao salvar receita");
      }
    });
  }

  return (
    <div className="p-4 space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-[-0.02em]">Alimentos (por 100g)</h1>
        <button
          onClick={() => {
            setError(null);
            setIngredients([{ foodId: foods[0]?.id ?? "", grams: "" }]);
            setShowRecipeModal(true);
          }}
          disabled={foods.length === 0}
          className="flex items-center gap-1.5 rounded-2xl bg-[#151824] border border-white/5 px-3 py-2 text-xs font-medium text-[#F3F5FA] hover:bg-[#1E2233] disabled:opacity-40"
        >
          <ChefHat className="h-4 w-4 text-[#8BC82B]" />
          Receita
        </button>
      </header>

      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => {
            setError(null);
            setTab(tab === "manual" ? null : "manual");
          }}
          className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-medium ${
            tab === "manual"
              ? "border-[#5B6CF6] bg-[#5B6CF6]/15 text-[#7C8AF8]"
              : "border-white/5 bg-[#151824] text-[#8E95A9]"
          }`}
        >
          <Plus className="h-4 w-4" />
          Manual
        </button>
        <button
          onClick={() => {
            setError(null);
            setTab(tab === "json" ? null : "json");
          }}
          className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-medium ${
            tab === "json"
              ? "border-[#5B6CF6] bg-[#5B6CF6]/15 text-[#7C8AF8]"
              : "border-white/5 bg-[#151824] text-[#8E95A9]"
          }`}
        >
          <Code className="h-4 w-4" />
          Colar JSON
        </button>
        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-white/5 bg-[#151824] py-2.5 text-xs font-medium text-[#8E95A9] hover:bg-[#1E2233]">
          <Camera className="h-4 w-4 text-[#8BC82B]" />
          {ocrLoading ? "Lendo..." : "Foto"}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleOcrUpload}
            disabled={ocrLoading}
          />
        </label>
      </div>

      {error && (
        <p className="rounded-xl border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      {tab === "manual" && (
        <form
          onSubmit={handleManualSubmit}
          className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4"
        >
          <input
            type="text"
            placeholder="Nome do alimento"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="0.1"
              placeholder="Kcal / 100g"
              value={kcal}
              onChange={(e) => setKcal(e.target.value)}
              required
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Proteína (g)"
              value={protein}
              onChange={(e) => setProtein(e.target.value)}
              required
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Carbo (g)"
              value={carbs}
              onChange={(e) => setCarbs(e.target.value)}
              required
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Gordura (g)"
              value={fat}
              onChange={(e) => setFat(e.target.value)}
              required
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {isPending ? "Salvando..." : "Salvar Alimento"}
          </button>
        </form>
      )}

      {tab === "json" && (
        <form
          onSubmit={handleJsonSubmit}
          className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4"
        >
          <textarea
            name="json"
            rows={5}
            placeholder='{"name":"Frango","kcalPer100g":165,"proteinPer100g":31,"carbsPer100g":0,"fatPer100g":3.6}'
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            required
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {isPending ? "Importando..." : "Importar JSON"}
          </button>
        </form>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
        <input
          type="search"
          placeholder="Buscar alimento..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-2xl border border-white/5 bg-[#151824] pl-9 pr-3 py-2.5 text-sm text-[#F3F5FA] placeholder:text-[#8E95A9] outline-none focus:border-[#5B6CF6]"
        />
      </div>

      <ul className="space-y-2">
        {filtered.map((food) => (
          <li
            key={food.id}
            className="flex items-center justify-between rounded-2xl border border-white/5 bg-[#151824] px-4 py-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-medium">{food.name}</p>
                {food.isRecipe && (
                  <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                    Receita
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400 tabular-nums">
                {food.kcalPer100g} kcal · P {food.proteinPer100g}g · C{" "}
                {food.carbsPer100g}g · G {food.fatPer100g}g
              </p>
            </div>
            <button
              onClick={() => startTransition(() => deleteFood(food.id))}
              className="p-2 text-zinc-500 hover:text-red-400"
              aria-label="Excluir alimento"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
        {filtered.length === 0 && (
          <p className="py-8 text-center text-sm text-zinc-500">
            Nenhum alimento encontrado.
          </p>
        )}
      </ul>

      {showRecipeModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 animate-[fade-in_180ms_var(--ease-out)]">
          <form
            onSubmit={handleRecipeSubmit}
            className="w-full max-w-md space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-5 animate-[sheet-up_240ms_var(--ease-drawer)]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Nova Receita / Marmita</h2>
              <button
                type="button"
                onClick={() => setShowRecipeModal(false)}
                className="text-zinc-400 hover:text-zinc-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <input
              type="text"
              placeholder="Nome da receita (ex: Marmita Frango)"
              value={recipeName}
              onChange={(e) => setRecipeName(e.target.value)}
              required
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {ingredients.map((ing, idx) => (
                <div key={idx} className="flex gap-2">
                  <select
                    value={ing.foodId}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[idx].foodId = e.target.value;
                      setIngredients(next);
                    }}
                    className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-2 py-2 text-xs outline-none"
                  >
                    {foods.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="1"
                    placeholder="g"
                    value={ing.grams}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[idx].grams = e.target.value;
                      setIngredients(next);
                    }}
                    required
                    className="w-20 rounded-xl border border-zinc-800 bg-zinc-950 px-2 py-2 text-xs outline-none"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setIngredients([
                    ...ingredients,
                    { foodId: foods[0]?.id ?? "", grams: "" },
                  ])
                }
                className="text-xs font-medium text-emerald-400 hover:underline"
              >
                + Adicionar ingrediente
              </button>
            </div>

            <input
              type="number"
              step="1"
              placeholder="Peso final pronto da panela (g)"
              value={finalWeight}
              onChange={(e) => setFinalWeight(e.target.value)}
              required
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {isPending ? "Calculando..." : "Salvar Receita (por 100g)"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
