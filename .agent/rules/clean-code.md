# Padrão de Código (Simplicidade)

- Escreva código enxuto, direto e idiomático em TypeScript/Next.js. Evite abstrações prematuras, repositórios desnecessários ou camadas extras entre rota e Prisma.
- Não crie funções auxiliares defensivas (`toNumber`, `normalizeString`, `safeParse*`, etc.) espalhadas em componentes, serviços ou rotas.
- Valide e tipifique dados apenas na fronteira (Route Handlers e Server Actions) usando **Zod**. Depois de validado, confie nos tipos.
- Evite classes para lógica de negócio; prefira funções simples. Se uma função utilitária for realmente reutilizada em mais de um lugar, coloque em `lib/utils.ts`.
- Sem comentários óbvios e sem tratamento de erro verboso para casos impossíveis.
