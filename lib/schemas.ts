import { z } from "zod";

export const FoodInputSchema = z.object({
  name: z.string().trim().min(1, "Nome obrigatório"),
  kcalPer100g: z.coerce.number().min(0),
  proteinPer100g: z.coerce.number().min(0),
  carbsPer100g: z.coerce.number().min(0),
  fatPer100g: z.coerce.number().min(0),
  isRecipe: z.boolean().optional().default(false),
});

export type FoodInput = z.infer<typeof FoodInputSchema>;

export const FoodBatchInputSchema = z.union([
  FoodInputSchema,
  z.array(FoodInputSchema).min(1),
]);

export const RecipeInputSchema = z.object({
  name: z.string().trim().min(1, "Nome obrigatório"),
  finalWeightGrams: z.coerce.number().positive("Peso final deve ser maior que zero"),
  ingredients: z
    .array(
      z.object({
        foodId: z.string().min(1),
        grams: z.coerce.number().positive(),
      })
    )
    .min(1, "Adicione ao menos um ingrediente"),
});

export const MEAL_TYPES = ["cafe", "almoco", "lanche", "jantar"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const MealLogInputSchema = z.object({
  foodId: z.string().min(1, "Selecione um alimento"),
  grams: z.coerce.number().positive("Informe os gramas"),
  mealType: z.enum(MEAL_TYPES),
  consumedAt: z.string().optional(),
});

export const HistoryImportItemSchema = z.object({
  name: z.string().trim().min(1),
  grams: z.coerce.number().positive(),
  mealType: z.enum(MEAL_TYPES).default("jantar"),
  kcal: z.coerce.number().min(0),
  protein: z.coerce.number().min(0),
  carbs: z.coerce.number().min(0),
  fat: z.coerce.number().min(0),
});

export const HistoryImportSchema = z
  .array(
    z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (YYYY-MM-DD)"),
      kcal: z.coerce.number().min(0),
      protein: z.coerce.number().min(0),
      carbs: z.coerce.number().min(0),
      fat: z.coerce.number().min(0),
      items: z.array(HistoryImportItemSchema).optional(),
    })
  )
  .min(1, "Informe ao menos um dia");

export const GoalsInputSchema = z.object({
  dailyKcalGoal: z.coerce.number().int().positive(),
  dailyProteinGoal: z.coerce.number().int().positive(),
  dailyCarbsGoal: z.coerce.number().int().positive(),
  dailyFatGoal: z.coerce.number().int().positive(),
});

export const DailyMetricInputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  waterMl: z.coerce.number().int().min(0).optional(),
  steps: z.coerce.number().int().min(0).optional(),
  sleepHours: z.coerce.number().min(0).max(24).optional(),
  workoutMinutes: z.coerce.number().int().min(0).optional(),
});

export const SCHEDULE_CATEGORIES = ["cardio", "meal", "workout"] as const;
export type ScheduleCategory = (typeof SCHEDULE_CATEGORIES)[number];

export const ScheduleItemInputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().trim().min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  category: z.enum(SCHEDULE_CATEGORIES),
});
