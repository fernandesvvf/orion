# Skill: api-endpoint

> Use quando: criar ou editar rotas Fastify e services do backend Orion.

---

## Arquitetura obrigatória

```
Route (HTTP + Zod)  →  Service (lógica)  →  Prisma / LangGraph Agent
```

- **Route:** valida input com Zod, chama UM service, retorna resposta serializada. Sem lógica de negócio.
- **Service:** contém toda lógica. Nunca importa `FastifyRequest/Reply`. Lança erros de domínio.
- **Agent:** acessado apenas pelo `query.service.ts`. Nunca pela route diretamente.

---

## Checklist de segurança — responder ANTES de escrever o handler

```
1. Input do usuário chega ao agente?
   └── Sim → garantir que passa pelo guardrailsNode ANTES de qualquer LLM

2. Query Cypher usa dados do usuário?
   └── Sim → usar parâmetros nomeados no driver Neo4j (NUNCA interpolação de string)
   └── Exemplo seguro: session.run("MATCH (s:Sale {id: $id})", { id: input.id })

3. LLM retorna dados que vão ao cliente?
   └── Sim → validar com AgentResponseSchema.parse() antes de enviar

4. Body tem campos que o cliente não deve controlar?
   └── Usar .pick() ou .omit() no schema Zod
```

---

## Template de rota — POST /api/query

```typescript
// apps/api/src/routes/query/ask.route.ts
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { QueryService } from "../../services/query.service";

const BodySchema = z.object({
  question: z.string().min(1).max(500),
  conversationId: z.string().uuid().optional(),
});

const ResponseSchema = z.object({
  prose: z.string(),
  chart: z.object({
    type: z.enum(['bar', 'line', 'pie', 'area', 'scatter']),
    title: z.string(),
    data: z.array(z.record(z.unknown())),
    xKey: z.string(),
    yKeys: z.array(z.string()),
  }).nullable(),
  blocked: z.boolean(),
  blockReason: z.string().optional(),
  conversationId: z.string().uuid(),
});

export async function askRoute(app: FastifyInstance) {
  app.post<{ Body: z.infer<typeof BodySchema> }>(
    "/query",
    {
      schema: {
        tags: ["Query"],
        summary: "Fazer uma pergunta ao agente de vendas",
        body: BodySchema,
        response: { 200: ResponseSchema },
      },
    },
    async (request, reply) => {
      const result = await QueryService.ask(request.body);
      return reply.status(200).send(result);
    },
  );
}
```

---

## Template de service — query.service.ts

```typescript
// apps/api/src/services/query.service.ts
import { buildAgent } from "../agent/factory";
import { prisma } from "../utils/prisma";
import type { AgentResponse } from "@orion/types";

interface AskInput {
  question: string;
  conversationId?: string;
}

export async function ask(input: AskInput): Promise<AgentResponse & { conversationId: string }> {
  // Garante ou cria conversa no histórico
  const conversation = input.conversationId
    ? await prisma.conversation.findUniqueOrThrow({ where: { id: input.conversationId } })
    : await prisma.conversation.create({ data: {} });

  // Salva pergunta
  await prisma.message.create({
    data: { conversationId: conversation.id, role: "user", content: input.question },
    select: { id: true },
  });

  // Executa o agente
  const agent = buildAgent();
  const response = await agent.invoke({ question: input.question });

  // Salva resposta
  await prisma.message.create({
    data: { conversationId: conversation.id, role: "assistant", content: JSON.stringify(response) },
    select: { id: true },
  });

  return { ...response, conversationId: conversation.id };
}
```

---

## Erros de domínio disponíveis

```typescript
throw new NotFoundError("Conversa não encontrada")    // 404
throw new ValidationError("Dados inválidos", details) // 422
throw new InternalError("Falha no agente")            // 500
```

---

## Checklist de conclusão

- [ ] Schema Zod definido antes da implementação
- [ ] `turbo typecheck && turbo lint` passando
- [ ] Select explícito no Prisma (sem campos desnecessários)
- [ ] Input do usuário nunca interpolado em Cypher
- [ ] Output do LLM validado com Zod antes de retornar
