"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  DailyMetricInputSchema,
  GoalsInputSchema,
  HistoryImportSchema,
  MealLogInputSchema,
  ScheduleItemInputSchema,
} from "@/lib/schemas";

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Não autorizado");
  return session.user.id;
}

export async function createMealLog(data: unknown) {
  const userId = await requireUserId();
  const parsed = MealLogInputSchema.parse(data);

  const food = await prisma.food.findFirst({
    where: { id: parsed.foodId, userId },
    select: { id: true },
  });
  if (!food) throw new Error("Alimento não encontrado");

  await prisma.mealLog.create({
    data: {
      userId,
      foodId: parsed.foodId,
      grams: parsed.grams,
      mealType: parsed.mealType,
      consumedAt: parsed.consumedAt ? new Date(parsed.consumedAt) : new Date(),
    },
  });

  revalidatePath("/");
  revalidatePath("/history");
}

export async function deleteMealLog(id: string) {
  const userId = await requireUserId();
  await prisma.mealLog.deleteMany({ where: { id, userId } });
  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/schedule");
}

export async function updateMealLog(
  id: string,
  grams: number,
  mealType: string
) {
  const userId = await requireUserId();
  const parsed = MealLogInputSchema.pick({
    grams: true,
    mealType: true,
  }).parse({ grams, mealType });

  await prisma.mealLog.updateMany({
    where: { id, userId },
    data: { grams: parsed.grams, mealType: parsed.mealType },
  });
  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/schedule");
}

export async function importHistoryJson(rawJson: string) {
  const userId = await requireUserId();
  const days = HistoryImportSchema.parse(JSON.parse(rawJson));

  const existingFoods = await prisma.food.findMany({
    where: { userId },
    select: { id: true, name: true },
  });
  const foodMap = new Map(
    existingFoods.map((f) => [f.name.toLowerCase(), f.id])
  );

  const logsToCreate: {
    userId: string;
    foodId: string;
    grams: number;
    mealType: string;
    consumedAt: Date;
  }[] = [];

  for (const day of days) {
    const startOfDay = new Date(`${day.date}T00:00:00-03:00`);
    const endOfDay = new Date(`${day.date}T23:59:59.999-03:00`);
    await prisma.mealLog.deleteMany({
      where: { userId, consumedAt: { gte: startOfDay, lte: endOfDay } },
    });

    const consumedAt = new Date(`${day.date}T20:00:00-03:00`);
    const entries = day.items?.length
      ? day.items
      : [
          {
            name: `Resumo ${day.date}`,
            grams: 100,
            mealType: "jantar" as const,
            kcal: day.kcal,
            protein: day.protein,
            carbs: day.carbs,
            fat: day.fat,
          },
        ];

    for (const entry of entries) {
      let cleanName = entry.name
        .replace(
          /^(Café(?:\s+da\s+manhã)?|Pré-treino|Pós-treino|Manhã|Almoço|Lanche(?:\s*\d+)?(?:\s+da\s+tarde)?|Tarde|Jantar|Doce)\s*:\s*/i,
          ""
        )
        .trim();
      const gramsPrefix = cleanName.match(/^(\d+(?:[.,]\d+)?)\s*g\s+(.+)$/i);
      const grams = gramsPrefix ? Number(gramsPrefix[1].replace(",", ".")) : entry.grams;
      if (gramsPrefix) {
        cleanName = gramsPrefix[2].trim();
      }
      cleanName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);

      let foodId = foodMap.get(cleanName.toLowerCase());
      if (!foodId) {
        const factor = 100 / grams;
        const created = await prisma.food.create({
          data: {
            userId,
            name: cleanName,
            kcalPer100g: Math.round(entry.kcal * factor * 10) / 10,
            proteinPer100g: Math.round(entry.protein * factor * 10) / 10,
            carbsPer100g: Math.round(entry.carbs * factor * 10) / 10,
            fatPer100g: Math.round(entry.fat * factor * 10) / 10,
          },
        });
        foodId = created.id;
        foodMap.set(cleanName.toLowerCase(), foodId);
      }

      logsToCreate.push({
        userId,
        foodId,
        grams,
        mealType: entry.mealType,
        consumedAt,
      });
    }
  }

  if (logsToCreate.length > 0) {
    await prisma.mealLog.createMany({ data: logsToCreate });
  }

  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/schedule");
  revalidatePath("/foods");
}

export async function updateGoals(data: unknown) {
  const userId = await requireUserId();
  const parsed = GoalsInputSchema.parse(data);
  await prisma.user.update({ where: { id: userId }, data: parsed });
  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/foods");
}

export async function upsertDailyMetric(data: unknown) {
  const userId = await requireUserId();
  const parsed = DailyMetricInputSchema.parse(data);
  await prisma.dailyMetric.upsert({
    where: { userId_date: { userId, date: parsed.date } },
    update: {
      ...(parsed.waterMl !== undefined && { waterMl: parsed.waterMl }),
      ...(parsed.steps !== undefined && { steps: parsed.steps }),
      ...(parsed.sleepHours !== undefined && { sleepHours: parsed.sleepHours }),
      ...(parsed.workoutMinutes !== undefined && {
        workoutMinutes: parsed.workoutMinutes,
      }),
    },
    create: {
      userId,
      date: parsed.date,
      waterMl: parsed.waterMl ?? 0,
      steps: parsed.steps ?? 0,
      sleepHours: parsed.sleepHours ?? 0,
      workoutMinutes: parsed.workoutMinutes ?? 0,
    },
  });
  revalidatePath("/history");
}

export async function createScheduleItem(data: unknown) {
  const userId = await requireUserId();
  const parsed = ScheduleItemInputSchema.parse(data);
  await prisma.scheduleItem.create({ data: { ...parsed, userId } });
  revalidatePath("/schedule");
}

export async function toggleScheduleItem(id: string, completed: boolean) {
  const userId = await requireUserId();
  await prisma.scheduleItem.updateMany({
    where: { id, userId },
    data: { completed },
  });
  revalidatePath("/schedule");
}

export async function deleteScheduleItem(id: string) {
  const userId = await requireUserId();
  await prisma.scheduleItem.deleteMany({ where: { id, userId } });
  revalidatePath("/schedule");
}
