import { Suspense } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { LoginScreen } from "@/components/LoginScreen";
import { DashboardClient } from "@/components/DashboardClient";

async function DashboardContent() {
  const session = await auth();
  if (!session?.user?.id) {
    return <LoginScreen />;
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [user, logs, foods] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        name: true,
        email: true,
        image: true,
        dailyKcalGoal: true,
        dailyProteinGoal: true,
        dailyCarbsGoal: true,
        dailyFatGoal: true,
      },
    }),
    prisma.mealLog.findMany({
      where: {
        userId: session.user.id,
        consumedAt: { gte: startOfDay, lte: endOfDay },
      },
      include: { food: true },
      orderBy: { consumedAt: "asc" },
    }),
    prisma.food.findMany({
      where: { userId: session.user.id },
      orderBy: { name: "asc" },
      select: { id: true, name: true, kcalPer100g: true, proteinPer100g: true },
    }),
  ]);

  const displayName =
    user?.name || user?.email?.split("@")[0] || "Atleta";

  return (
    <div className="mx-auto w-full max-w-md min-h-dvh pb-28 bg-[#0B0D14] text-[#F3F5FA]">
      <DashboardClient
        userName={displayName}
        userImage={user?.image ?? null}
        goals={{
          kcal: user?.dailyKcalGoal ?? 2100,
          protein: user?.dailyProteinGoal ?? 165,
          carbs: user?.dailyCarbsGoal ?? 200,
          fat: user?.dailyFatGoal ?? 60,
        }}
        logs={logs}
        foods={foods}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-center text-sm text-[#8E95A9]">
          Carregando...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
