import { Suspense } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { BottomNav } from "@/components/BottomNav";
import { LoginScreen } from "@/components/LoginScreen";
import { FoodsClient } from "@/components/FoodsClient";

async function FoodsContent() {
  const session = await auth();
  if (!session?.user?.id) {
    return <LoginScreen />;
  }

  const foods = await prisma.food.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto w-full max-w-md min-h-dvh pb-28 bg-[#0B0D14] text-[#F3F5FA]">
      <FoodsClient foods={foods} />
      <BottomNav />
    </div>
  );
}

export default function FoodsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-zinc-400">Carregando...</div>}>
      <FoodsContent />
    </Suspense>
  );
}
