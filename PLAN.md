# Plano: App de Controle de Calorias e Macros (PWA iOS)

## Stack
- **Framework:** Next.js (App Router + TypeScript + Tailwind CSS)
- **Banco / ORM:** Supabase (PostgreSQL) + Prisma
- **Auth:** NextAuth (Auth.js) com Prisma Adapter (Google Provider)
- **Validação:** Zod (apenas nas fronteiras de API/Actions)
- **OCR (Foto):** `@google/genai` (Gemini Flash com Structured Output)

## Regras de Arquitetura
- Mobile-first otimizado para tela do iPhone (PWA com `manifest.json` e meta tags `apple-mobile-web-app-capable`).
- Todos os alimentos armazenados normalizados **por 100g** (`kcal`, `protein`, `carbs`, `fat`).
- Consultas diretas com Prisma em Server Components e Server Actions/Route Handlers — sem camadas extras.

---

## Fase 1: Setup, PWA e Auth
1. Inicializar Next.js + Tailwind + Prisma + Zod + NextAuth.
2. Configurar `app/manifest.ts` e meta tags iOS no `app/layout.tsx` para rodar em tela cheia ao adicionar à tela inicial do iPhone.
3. Criar `prisma/schema.prisma` com:
   - Modelos padrão do NextAuth (`User`, `Account`, `Session`, `VerificationToken`).
   - Campos extras em `User`: `dailyKcalGoal` (Int, default `2100`), `dailyProteinGoal` (Int, default `165`).
   - `Food`: `id`, `userId`, `name`, `kcalPer100g`, `proteinPer100g`, `carbsPer100g`, `fatPer100g`, `isRecipe` (Boolean, default `false`), `createdAt`.
   - `MealLog`: `id`, `userId`, `foodId`, `grams` (Float), `mealType` (String: cafe, almoco, lanche, jantar), `consumedAt` (DateTime).
4. Configurar NextAuth com Google Login e proteção das rotas privadas.

## Fase 2: Cadastro de Alimentos (Manual, JSON e Foto)
1. Criar schema Zod único `FoodInputSchema` (`name`, `kcalPer100g`, `proteinPer100g`, `carbsPer100g`, `fatPer100g`).
2. Criar página `/foods` com lista pesquisável e 3 formas de adicionar:
   - **Manual:** formulário simples por 100g.
   - **Colar JSON:** textarea que aceita um objeto ou array de objetos no formato do `FoodInputSchema` (para colar saídas de agentes externos).
   - **Foto da Tabela:** input `<input type="file" accept="image/*" capture="environment" />` que envia para `POST /api/ocr`. A rota usa Gemini Flash para extrair os valores convertidos para 100g no formato do `FoodInputSchema` e devolve para o formulário preenchido (usuário só revisa e salva).
3. **Receitas/Marmitas:** modal simples para somar vários `Food` com seus pesos em gramas, informar o peso final pronto da panela e salvar o resultado calculado por 100g como um novo `Food` (`isRecipe: true`).

## Fase 3: Dashboard do Dia e Registro Rápido
1. Criar página principal `/` focada no dia atual:
   - Barras de progresso de **Calorias** e **Proteína** (consumido, meta e saldo restante).
   - Lista de registros do dia agrupados por refeição (`MealLog`), com botão de excluir.
   - Botão flutuante **"+"** para adicionar consumo: selecionar `Food`, digitar gramas, escolher refeição e salvar.

## Fase 4: Histórico
1. Criar página `/history` listando os dias anteriores (agrupados por data local) com:
   - Total de kcal, proteína, carbo e gordura de cada dia.
   - Indicador visual se ficou dentro da meta.
   - Média de calorias e proteína dos últimos 7 e 30 dias.
   - Clique no dia para ver ou editar os itens consumidos naquela data.

---

## Ordem de Execução
Execute **uma fase por vez**. Ao final de cada fase, valide se o build (`npm run build`) passa sem erros antes de avançar para a próxima.
