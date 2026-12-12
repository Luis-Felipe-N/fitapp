"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  FoodBatchInputSchema,
  FoodInputSchema,
  RecipeInputSchema,
} from "@/lib/schemas";

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Não autorizado");
  return session.user.id;
}

export async function createFood(data: unknown) {
  const userId = await requireUserId();
  const parsed = FoodInputSchema.parse(data);

  await prisma.food.create({
    data: { ...parsed, userId },
  });

  revalidatePath("/foods");
}

export async function createFoodsFromJson(rawJson: string) {
  const userId = await requireUserId();
  const parsed = FoodBatchInputSchema.parse(JSON.parse(rawJson));
  const items = Array.isArray(parsed) ? parsed : [parsed];

  await prisma.food.createMany({
    data: items.map((item) => ({ ...item, userId })),
  });

  revalidatePath("/foods");
}

export async function createRecipe(data: unknown) {
  const userId = await requireUserId();
  const parsed = RecipeInputSchema.parse(data);

  const foods = await prisma.food.findMany({
    where: {
      userId,
      id: { in: parsed.ingredients.map((i) => i.foodId) },
    },
  });

  const foodMap = new Map(foods.map((f) => [f.id, f]));

  let totalKcal = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;

  for (const ing of parsed.ingredients) {
    const food = foodMap.get(ing.foodId);
    if (!food) throw new Error("Ingrediente não encontrado");
    const factor = ing.grams / 100;
    totalKcal += food.kcalPer100g * factor;
    totalProtein += food.proteinPer100g * factor;
    totalCarbs += food.carbsPer100g * factor;
    totalFat += food.fatPer100g * factor;
  }

  const per100gFactor = 100 / parsed.finalWeightGrams;

  await prisma.food.create({
    data: {
      userId,
      name: parsed.name,
      kcalPer100g: Math.round(totalKcal * per100gFactor * 10) / 10,
      proteinPer100g: Math.round(totalProtein * per100gFactor * 10) / 10,
      carbsPer100g: Math.round(totalCarbs * per100gFactor * 10) / 10,
      fatPer100g: Math.round(totalFat * per100gFactor * 10) / 10,
      isRecipe: true,
    },
  });

  revalidatePath("/foods");
}

export async function deleteFood(id: string) {
  const userId = await requireUserId();
  await prisma.food.deleteMany({ where: { id, userId } });
  revalidatePath("/foods");
}
