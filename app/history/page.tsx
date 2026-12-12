import { Suspense } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { BottomNav } from "@/components/BottomNav";
import { LoginScreen } from "@/components/LoginScreen";
import { HistoryClient } from "@/components/HistoryClient";

async function HistoryContent() {
  const session = await auth();
  if (!session?.user?.id) {
    return <LoginScreen />;
  }

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  const todayStr = new Date().toLocaleDateString("sv-SE");

  const [user, logs, metrics] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { dailyKcalGoal: true },
    }),
    prisma.mealLog.findMany({
      where: {
        userId: session.user.id,
        consumedAt: { gte: thirtyDaysAgo },
      },
      include: { food: true },
      orderBy: { consumedAt: "desc" },
    }),
    prisma.dailyMetric.findMany({
      where: { userId: session.user.id },
      orderBy: { date: "desc" },
      take: 7,
    }),
  ]);

  return (
    <div className="mx-auto w-full max-w-md min-h-dvh pb-28 bg-[#0B0D14] text-[#F3F5FA]">
      <HistoryClient
        kcalGoal={user?.dailyKcalGoal ?? 2100}
        todayStr={todayStr}
        metrics={metrics}
        logs={logs.map((l) => ({
          id: l.id,
          grams: l.grams,
          mealType: l.mealType,
          consumedAt: l.consumedAt.toISOString(),
          food: l.food,
        }))}
      />
      <BottomNav />
    </div>
  );
}

export default function HistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-center text-sm text-[#8E95A9]">
          Carregando...
        </div>
      }
    >
      <HistoryContent />
    </Suspense>
  );
}
