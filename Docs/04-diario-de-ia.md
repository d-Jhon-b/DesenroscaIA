# DesenroscaIA — Diário de IA (Relatório de Construção)

> **Projeto:** DesenroscaIA — Triagem e Priorização Adaptativa com IA  
> **Data:** 2026-11-29  
> **Stack:** Node.js + TypeScript + Express + Drizzle ORM (Neon PostgreSQL) | React + Vite + PWA + QRCode.react + CSS Modules  
> **Provedores de IA (100% Free Tier):** Google Gemini (`gemini-3.8-flash`) + Groq Fallback (`openai/gpt-oss-20b`) + Mock Demo offline

---

## 1. Melhor Prompt e Por Que Funcionou

O ponto de virada da qualidade do **DesenroscaIA** foi evoluir o `TRIAGE_SYSTEM_PROMPT` (`backend/src/infrastructure/ai/prompts.ts`) de um classificador rígido de tarefas corporativas para um **orquestrador de triagem adaptativa com precedência explícita e profundidade calibrada por contexto**.

### O que tornou o prompt altamente confiável
- **Contrato JSON estrito + `responseMimeType: "application/json"`:** Exigir exclusivamente um objeto JSON (`contextoInferido` + `demandas[]`) combinado a um parser defensivo com Zod e Value Objects de Domínio (`Urgency`, `Effort`, `Category`, `TriageContext`) eliminou quebras de tela por variações de acentuação ou cercas Markdown.
- **Hierarquia explícita de priorização em 3 níveis:**
  1. **Ressalvas e direcionamento adicional do usuário (`caveats`):** critério máximo de priorização.
  2. **Prazos e bloqueios explícitos:** impacto crítico ou dependência de terceiros.
  3. **Conteúdos abstratos sem ressalvas nem prazo:** em vez de marcar tudo como `Baixa`, a IA compara **semelhança estrutural, recorrência e sinergia** entre as opções (ex.: receitas que compartilham base de chocolate).
- **Calibração de detalhamento por contexto (`TriageContext`):**
  - `TRABALHO` e `DIA A DIA` → cards diretos e objetivos (`detalhes: null`).
  - `EVENTO` e `SERVIÇO` → campo expansível `detalhes` preenchido com receitas completas, ingredientes, preparo, roteiros ou escopo.
  - `OUTROS` → adaptativo conforme a riqueza do texto original.

---

## 2. Erros da IA e das APIs, Diagnóstico e Correção

Durante os testes reais ponta a ponta, enfrentamos três problemas concretos que fortaleceram a arquitetura:

1. **Modelos descontinuados nas APIs externas (`404 NOT_FOUND` no Gemini e modelo depreciado na Groq):**
   - *Como percebemos:* Ao rodar o primeiro teste local com `npm run dev`, o `FallbackAiProvider` capturou e exibiu o erro exato retornado pelo Google (`models/gemini-2.5-flash is no longer available... use models/gemini-3.8-flash`) e pela Groq (`llama-3.3-70b-versatile` descontinuado).
   - *Como corrigimos:* Como a IA está isolada atrás da porta `IAiTriageProvider` (Clean Architecture) e os nomes dos modelos ficam em variáveis de ambiente (`env.ts`), atualizamos apenas os defaults para `gemini-3.8-flash` e `openai/gpt-oss-20b` sem alterar uma única linha de domínio ou caso de uso.
2. **Classificação homogênea em textos abstratos (teste real das 7 receitas de bolo):**
   - *Como percebemos:* Ao enviar uma lista de 7 sugestões de bolos dos funcionários (sem prazos explícitos), a versão inicial do prompt marcou todas as 7 receitas como `Urgência: Baixa` e descartou ingredientes e modo de preparo ao resumir os cards.
   - *Como corrigimos:* Criamos o bloco de **Ressalvas (`caveats`)**, o seletor de **Contexto (`TriageContext`)** com inferência automática e o campo expansível **`detalhes`** no `DemandCard`, resolvendo tanto a priorização quanto a preservação de conteúdo rico.
3. **Rota Express posicionada após o middleware 404 (`backend/src/app.ts`):**
   - *Como percebemos:* Durante revisão de código e execução do ESLint, identificamos `app.get("/")` após o handler 404 e imports não utilizados.
   - *Como corrigimos:* Movemos a rota antes do fallback 404, limpamos os imports e passamos a exigir `npm run lint` + `npm test` (24 testes unitários DDD) em toda branch antes do merge na `main`.

---

## 3. O Que Faríamos Diferente na Próxima Iteração

- **Testar mais cedo com entradas fora do domínio de TI:** O teste com receitas de bolos revelou rapidamente uma limitação de generalização que testes apenas com tarefas de software não teriam exposto.
- **Validação automática de modelos disponíveis no startup:** Adicionar um diagnóstico opcional no `/api/health` para alertar rapidamente quando um modelo configurado for depreciado pelo provedor.
- **Testes de integração HTTP e E2E:** Além dos 24 testes unitários puros de Domínio/Application (que rodam em menos de 1 segundo), incluir testes de integração nas rotas Express e testes de interface na v2.
