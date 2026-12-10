# DesenroscaIA — Registro de Progresso do Desenvolvimento

> **Projeto:** DesenroscaIA (evolução full-stack da proposta inicial TriagemIA)  
> **Início:** 2026-11-29  
> **Arquitetura Backend:** Node.js + TypeScript + Express.js + Drizzle ORM (PostgreSQL / Neon) — DDD + Clean Architecture + MVC  
> **Arquitetura Frontend:** React + Vite + TypeScript + React Router + Vite PWA Plugin + QRCode.react + Lucide React + CSS Modules  
> **Custo de Infraestrutura / APIs:** 100% Free Tier

---

## Índice da Documentação (`Docs/`)

| Arquivo | Descrição | Status |
| :--- | :--- | :--- |
| [00-progresso.md](./00-progresso.md) | Roadmap, checklist de entregas e log contínuo de progresso | Concluído (v1) |
| [01-requisitos.md](./01-requisitos.md) | Requisitos Funcionais (RF), Não Funcionais (RNF) e Regras de Negócio (RN) | Concluído (v1.1) |
| [02-arquitetura.md](./02-arquitetura.md) | Arquitetura Backend (DDD + Clean Arch + MVC), Banco (Drizzle) e Frontend | Concluído (v1.1) |
| [03-api-keys-e-servicos-free.md](./03-api-keys-e-servicos-free.md) | Passo a passo para obter API Keys e serviços 100% gratuitos | Concluído (v1.1) |
| [04-diario-de-ia.md](./04-diario-de-ia.md) | Diário de IA (melhor prompt, erros reais, correções e aprendizados) | Concluído (v1) |
| [05-deploy-vercel-e-docker.md](./05-deploy-vercel-e-docker.md) | Guia de deploy 100% free na Vercel, Docker e GitHub Actions CI | Concluído (v2) |
| [06-plano-de-orientacao-v2.4.md](./06-plano-de-orientacao-v2.4.md) | Plano de orientação: Brevo, IA 3 frentes, cota 3/dia e roteiro de testes | Concluído (v2.4) |

---

## Roadmap de Desenvolvimento

### Fase 0 — Planejamento e Documentação
- [x] Revisão da proposta inicial no `README.md`
- [x] Alinhamento de escopo, nome oficial (**DesenroscaIA**), stack e modelo de domínio
- [x] Levantamento completo de RF, RNF e RN (`Docs/01-requisitos.md`)
- [x] Definição da arquitetura DDD + Clean Architecture + MVC + Frontend (`Docs/02-arquitetura.md`)
- [x] Mapeamento das API Keys e serviços 100% free (`Docs/03-api-keys-e-servicos-free.md`)
- [x] Atualizar `README.md` raiz refletindo o nome **DesenroscaIA** e a estrutura do monorepo

### Fase 1 — Setup do Monorepo e Infraestrutura Base
- [x] Estruturar monorepo (`backend/`, `frontend/`, `Docs/`) com npm workspaces
- [x] Configurar `backend/` (TypeScript strict, Express 5, Zod, Drizzle ORM + Neon PostgreSQL, `.env.example`, `/api/health`)
- [x] Configurar `frontend/` (Vite 6, React 19, TypeScript strict, React Router, Vite PWA Plugin, CSS Modules, Lucide React, QRCode.react)
- [x] Configurar `.gitignore` para proteção de credenciais (`.env`)
- [x] Validar `npm install` e builds de produção (`backend` + `frontend` + Service Worker PWA)

### Fase 2 — Domínio e Autenticação (Backend) — Branch: `feat/backend-domain-auth`
- [x] Modelar entidades e Value Objects de Domínio (`User`, `Triage`, `Demand`, `Email`, `Urgency`, `Effort`, `Category`)
- [x] Criar schemas Drizzle e repositórios (`DrizzleUserRepository`, `DrizzleTriageRepository`)
- [x] Implementar casos de uso de Autenticação (`RegisterUserUseCase`, `LoginUserUseCase`, `GetProfileUseCase`) com Bcrypt e JWT
- [x] Implementar middleware de autenticação JWT, `UserPresenter`, `AuthController` (MVC), rotas `/api/auth` e `container.ts`
- [x] Tabelas `users`, `triages` e `demands` verificadas no Neon PostgreSQL

### Fase 3 — Motor de Triagem com IA e Gestão de Demandas (Backend) — Branch: `feat/backend-ai-triages`
- [x] Implementar porta `IAiTriageProvider` com suporte a `mode: 'auto' | 'demo'`
- [x] Implementar adaptadores: `GeminiAiProvider` (principal), `GroqAiProvider` (fallback), `MockAiProvider` (modo demo) e `FallbackAiProvider`
- [x] Implementar parser/sanitizador resiliente de JSON da IA (`parseAiResponse.ts`)
- [x] Implementar CRUD de Triagens e Demandas (`CreateTriageWithAi`, `ListUserTriages`, `GetTriageById`, `DeleteTriage`, `AddDemand`, `UpdateDemand`, `DeleteDemand`)
- [x] Implementar geração/revogação de token público somente-leitura (`ToggleShareTriage`, `GetPublicTriage`) e rota `/api/public/triages/:shareToken`
- [x] Implementar exportação em Markdown (`ExportTriageMarkdownUseCase` + `/api/triages/:id/export/markdown`)
- [x] Escrever testes unitários para parser da IA e casos de uso de Triagem/Demanda (20/20 testes passando)

### Fase 4 — Interface Web, PWA e QR Code (Frontend) — Branch: `feat/frontend-pwa-qrcode`
- [x] Criar sistema visual com CSS Modules (tokens CSS, layout responsivo, acessibilidade)
- [x] Implementar rotas (`React Router`): Login (`/login`), Cadastro (`/register`), Dashboard/Nova Triagem (`/`), Detalhe da Triagem (`/triages/:id`), Visualização Pública (`/share/:shareToken`)
- [x] Implementar formulário de entrada + botão *"Carregar exemplo"* + seletor de modo Demo/IA real
- [x] Implementar cards de demanda (`DemandCard`) com edição inline, toggle de conclusão, filtros combinados e ordenação por urgência
- [x] Implementar modal de Compartilhamento (`ShareQrModal`) com `QRCode.react` (ativar/revogar link público + copiar link)
- [x] Implementar modal de Exportação (`ExportModal`) em Markdown (`.md`) e JSON (`.json`) com cópia e download
- [x] Configurar `Vite PWA Plugin` (`registerSW`, manifest, Service Worker, banner offline e `offlineCache.ts` para consulta sem internet)

### Fase 5 — Testes, Validação e Diário de IA — Branch: `docs/phase-5-final-docs-and-ai-diary`
- [x] Testes unitários da camada de Domínio, Application e AI Parser (24/24 passando com Vitest)
- [x] Validação do fluxo ponta a ponta com Gemini (`gemini-3.8-flash`) e Groq (`openai/gpt-oss-20b`) + Neon PostgreSQL
- [x] Verificação de segurança (`.env` fora do Git, isolamento entre contas via JWT)
- [x] Consolidação do Diário de IA (`Docs/04-diario-de-ia.md`) e atualização final de `Docs/01-requisitos.md` e `Docs/02-arquitetura.md`
- [x] Push final da `main` para o GitHub (`origin/main`)

---

## Log de Progresso

### 2026-11-29 — Sessão 01: Alinhamento e Documentação Inicial
- **O que foi feito:**
  - Analisada a proposta original do `README.md` (TriagemIA).
  - Definido o nome oficial **DesenroscaIA**.
  - Definido o modelo de autenticação (cadastro/login com e-mail, senha e JWT).
  - Definido o agrupamento em `Usuario` (1:N) `Triagem` (1:N) `Demanda`.
  - Definido o papel do `QRCode.react` (compartilhamento público somente-leitura sob demanda com revogação) e do `Vite PWA Plugin` (app instalável com cache offline para consulta).
  - Definida a infraestrutura 100% free: Neon PostgreSQL + Google Gemini API (principal) + Groq API (fallback) + Modo Demo offline.
  - Criada a pasta `Docs/` com os documentos `00-progresso.md`, `01-requisitos.md`, `02-arquitetura.md` e `03-api-keys-e-servicos-free.md`.
- **Próximo passo:** Obter as API keys seguindo `Docs/03-api-keys-e-servicos-free.md` e iniciar a Fase 1 (Setup do Monorepo).

### 2026-11-29 — Sessão 02: Setup Completo do Monorepo (Fase 1)
- **O que foi feito:**
  - Criado `.gitignore` raiz protegendo `.env`, `node_modules` e artefatos de build/PWA.
  - Configurado `package.json` raiz com npm workspaces (`backend` e `frontend`).
  - Criado `backend/` com TypeScript strict, Express 5, Helmet, CORS, Zod, Drizzle ORM (`schema.ts` com `users`, `triages`, `demands`), Neon Serverless driver, `drizzle.config.ts`, `.env.example`, `errorHandler` e rota `/api/health`.
  - Criado `frontend/` com React 19, Vite 6, TypeScript strict, React Router, `vite-plugin-pwa` (manifest + Workbox runtime caching), `qrcode.react`, `lucide-react`, CSS Modules (`tokens.css`, `global.css`, `App.module.css`) e ícone SVG PWA.
  - Atualizado `README.md` raiz para o **DesenroscaIA**.
  - Validados `npm install`, `npm run build:backend` (`tsc`) e `npm run build:frontend` (`tsc --noEmit && vite build` + geração de `sw.js` e `manifest.webmanifest`) com zero erros.
- **Próximo passo:** Iniciar a **Fase 2 — Domínio (DDD) e Autenticação JWT** no backend.

### 2026-11-29 — Sessão 03: Fase 2 — Domínio (DDD) e Autenticação JWT (`feat/backend-domain-auth`)
- **Padrão de Git adotado:** Feature Branch Workflow (`feat/...`, `fix/...`, `docs/...`) + Conventional Commits atômicos a cada entrega.
- **O que foi feito:**
  - Criada a branch `feat/backend-domain-auth` a partir de `main`.
  - Implementada camada `domain/` 100% isolada: `DomainError` (+ subclasses), Value Objects (`Email`, `Urgency`, `Effort`, `Category`), Entidades (`User`, `Demand`, `Triage` como Aggregate Root) e interfaces de repositório (`IUserRepository`, `ITriageRepository`).
  - Implementada camada `application/`: portas (`IPasswordHasher`, `ITokenService`, `IAiTriageProvider`) e casos de uso de autenticação (`RegisterUserUseCase`, `LoginUserUseCase`, `GetProfileUseCase`).
  - Implementada camada `infrastructure/`: `BcryptPasswordHasher`, `JwtTokenService`, `DrizzleUserRepository` e `DrizzleTriageRepository`.
  - Implementada camada `presentation/` (MVC): `UserPresenter`, `authMiddleware`, `errorHandler` mapeando erros de domínio, `AuthController`, `authRoutes` (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`) e Composition Root em `main/container.ts`.
  - Validado `npm run build:backend` (`tsc`) com zero erros.
- **Próximo passo:** Merge/PR da `feat/backend-domain-auth` na `main` e criação da branch `feat/backend-ai-triages` para a Fase 3 (Motor de IA Gemini/Groq/Mock + CRUD de Triagens/Demandas + Share QR Code + Export Markdown).

### 2026-11-29 — Sessão 04: ESLint, Clean Code (Zero Comentários) e Testes Unitários DDD (`chore/lint-unit-tests-clean-code`)
- **Padrões reforçados:**
  - Branches, commits e merges padronizados em inglês (Conventional Commits + Feature Branch Workflow).
  - Código autoexplicativo sem comentários desnecessários (Clean Code / Clean Architecture).
  - ESLint (`npm run lint`) + Vitest (`npm test`) obrigatórios antes de cada merge.
- **O que foi feito:**
  - Merge da `feat/backend-domain-auth` na `main` (`--no-ff`).
  - Criada branch `chore/lint-unit-tests-clean-code`.
  - Configurado ESLint 9 flat config (`eslint.config.mjs`) para `backend/` e `frontend/` com `typescript-eslint` e plugins React.
  - Removidos comentários inline de código em `backend/src/`.
  - Configurado `vitest` no backend e criados 15 testes unitários cobrindo Value Objects (`Email`, `Urgency`, `Effort`, `Category`), Entidades/Agregado (`User`, `Demand`, `Triage`) e Use Cases de autenticação (`RegisterUserUseCase`, `LoginUserUseCase`, `GetProfileUseCase`) com repositórios/portas em memória.
  - Validados `npm run lint`, `npm test` (15/15) e `npm run build:backend` com zero erros.
- **Próximo passo:** Merge na `main` e abertura da branch `feat/backend-ai-triages` para a Fase 3.

### 2026-11-29 — Sessão 05: Fase 3 — Motor de IA, Triagens, Demandas, Share Público e Export Markdown (`feat/backend-ai-triages`)
- **O que foi feito:**
  - Merge da `chore/lint-unit-tests-clean-code` na `main` (`--no-ff`) e validação das tabelas `users`, `triages` e `demands` no Neon PostgreSQL.
  - Criada branch `feat/backend-ai-triages`.
  - Implementada camada de IA (`GeminiAiProvider`, `GroqAiProvider`, `MockAiProvider`, `FallbackAiProvider`, `prompts.ts`, `parseAiResponse.ts`).
  - Implementados todos os casos de uso de Triagem e Demanda (criação com IA, histórico, detalhe, exclusão, ativar/revogar share token público, visualização pública, exportação Markdown, adicionar/editar/excluir demandas).
  - Implementados `TriagePresenter`, `TriageController`, `DemandController`, `PublicTriageController`, `triageRoutes`, `publicRoutes` e Composition Root atualizado em `container.ts`.
  - Adicionados testes unitários para o parser da IA e use cases de Triagem/Demanda (`20/20` testes passando, `0` erros no ESLint e `0` erros no `tsc`).
- **Próximo passo:** Merge da `feat/backend-ai-triages` na `main` e abertura da branch `feat/frontend-pwa-qrcode` para a Fase 4 (Interface Web React + CSS Modules + QRCode.react + PWA).

### 2026-11-29 — Sessão 06: Fase 4 — Interface Web React, CSS Modules, QRCode.react e PWA (`feat/frontend-pwa-qrcode`)
- **O que foi feito:**
  - Merge da `feat/backend-ai-triages` na `main` (`--no-ff`) e criação da branch `feat/frontend-pwa-qrcode`.
  - Implementados serviços HTTP (`api.ts`, `authService.ts`, `triageService.ts`), cache offline (`offlineCache.ts`), `AuthContext` + `useAuth` e `useOnlineStatus`.
  - Implementados componentes modulares com CSS Modules: `AppHeader` (com indicador offline), `ProtectedRoute`, `DemandCard` (edição inline, toggle de conclusão, exclusão e modo somente-leitura), `ShareQrModal` (`QRCodeSVG` via `qrcode.react` + ativar/revogar/copiar link) e `ExportModal` (Markdown `.md` e JSON `.json`).
  - Implementadas todas as telas: `LoginPage`, `RegisterPage`, `DashboardPage` (formulário de triagem + botão exemplo + modo Demo/IA + histórico), `TriageDetailPage` (filtros combinados + adicionar demanda + QR Code + Exportar) e `PublicSharePage` (`/share/:shareToken`).
  - Registrado Service Worker PWA (`virtual:pwa-register`) e validados `npm run lint` (0 erros, 0 warnings), `npm run typecheck`, `npm test` (20/20) e `npm run build:frontend` (PWA `sw.js` gerado).
- **Próximo passo:** Merge da `feat/frontend-pwa-qrcode` na `main` e testes ponta a ponta rodando backend + frontend localmente (Fase 5).

### 2026-11-29 — Sessão 07: Evolução de Produto — Ressalvas & Priorização Abstrata (`feat/triage-caveats-abstract-prioritization`)
- **Motivação (teste real):** Ao enviar uma lista abstrata de 7 sugestões de bolos sem prazos explícitos, o prompt anterior classificou todos os itens como `Urgência: Baixa`.
- **O que foi feito:**
  - Atualizado modelo Gemini para `gemini-3.8-flash` (branch `fix/update-gemini-model` integrada na `main`) e adicionado `npm run dev` unificado com `concurrently`.
  - Adicionada coluna `caveats` (nullable) na tabela `triages` (Neon PostgreSQL + Drizzle `schema.ts`) e limite de entrada ampliado para 15.000 caracteres.
  - Evoluído o `TRIAGE_SYSTEM_PROMPT` para lidar com entradas abstratas (demandas, sugestões, receitas, ideias) com precedência clara: (1) Ressalvas do usuário → (2) Prazos/bloqueios explícitos → (3) Semelhança estrutural, convergência e sinergia entre opções (nunca marcando tudo como `Baixa`).
  - Adicionado bloco de **Ressalvas / Pontos de importância (opcional)** no `DashboardPage`, exibição destacada no `TriageDetailPage` e `PublicSharePage`, e inclusão no export Markdown.
  - Adicionados novos testes unitários (22/22 passando).

### 2026-11-29 — Sessão 08: Contexto da Triagem & Detalhamento Adaptativo (`feat/triage-context-adaptive-details`)
- **O que foi feito:**
  - Adicionado Value Object `TriageContext` (`TRABALHO`, `DIA A DIA`, `SERVIÇO`, `EVENTO`, `OUTROS`) com inferência automática por palavras-chave e fallback para `OUTROS`.
  - Adicionadas colunas `triages.context_type` e `demands.detalhes` no Neon PostgreSQL e no Drizzle `schema.ts`.
  - Prompt da IA evoluído para calibrar a profundidade do campo `detalhes`: `TRABALHO` e `DIA A DIA` diretos/enxutos; `EVENTO` e `SERVIÇO` ricos/completos (receitas, ingredientes, preparo, roteiros, escopo); `OUTROS` adaptativo.
  - Adicionado seletor visual de chips de contexto no `DashboardPage`, badge de contexto no histórico/detalhe/página pública e seção expansível **"Ver detalhes"** (com edição inline) no `DemandCard` + suporte no export Markdown.
  - Atualizados testes unitários (24/24 passando).

### 2026-11-29 — Sessão 09: Fechamento da Fase 5 — Documentação Final, Diário de IA e Push (`docs/phase-5-final-docs-and-ai-diary`)
- **O que foi feito:**
  - Merge da `feat/triage-context-adaptive-details` na `main` (`--no-ff`).
  - Atualizados `Docs/01-requisitos.md` e `Docs/02-arquitetura.md` com `TriageContext`, `caveats` (Ressalvas), `detalhes` adaptativos e os modelos ativos (`gemini-3.8-flash` / `openai/gpt-oss-20b`).
  - Criado `Docs/04-diario-de-ia.md` com os aprendizados reais do desenvolvimento pronto para entrega/PDF.
  - Executada auditoria final: `npm run lint` (0 erros/warnings), `npm run typecheck` (0 erros), `npm test` (24/24), verificação de `.env` fora do Git e `git push origin main`.

### 2026-11-29 — Sessão 10: v2 — Prazos, Dashboard Mobile-First com Tab Bar, CI GitHub Actions, Vercel & Docker
- **Branches integradas na `main`:**
  1. `feat/due-dates-and-dashboard-api`: coluna `demands.due_date` no Neon, extração automática de prazos pela IA (`prazoEm`), `GetDashboardOverviewUseCase` (`GET /api/triages/dashboard/overview`) e 25 testes unitários passando.
  2. `feat/mobile-first-dashboard-tabbar`: Bottom Tab Bar fixa mobile-first + 4 abas (`Início`, `Nova Triagem`, `Histórico` com busca/filtro por contexto e `Perfil` com status PWA/instalação), alertas de demandas vencidas/48h e seletor de data nos cards.
  3. `chore/ci-docker-vercel-deploy`: GitHub Actions CI (`.github/workflows/ci.yml`), Vercel Serverless (`vercel.json`, `api/index.ts`), Docker multi-stage (`backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml`) e `Docs/05-deploy-vercel-e-docker.md`.

### 2026-11-29 — Sessão 11: Vercel Multi-Services & Blindagem de Segurança (`feat/vercel-services-and-security-hardening`)
- **O que foi feito:**
  - Criada branch `feat/vercel-services-and-security-hardening`.
  - Atualizado `vercel.json` para o modelo **Vercel Services** com `anunciaaiapi` (`root: "backend"`, `framework: "express"`, `entrypoint: "src/index.ts"`, interno por padrão e exposto apenas via rewrite `/api/(.*)`) e `anunciaaiinterface` (`root: "frontend"`, `framework: "vite"`, com binding `PUBLIC_BACKEND_URL` apontando para `anunciaaiapi`).
  - Atualizado cliente HTTP do frontend (`frontend/src/services/api.ts`) e configuração do Vite (`frontend/vite.config.ts`) para ler `PUBLIC_BACKEND_URL` com fallback seguro para `/api`.
  - Removidos comentários inline de código em `backend/src/app.ts` (padrão Clean Code do projeto).
  - Blindagem de segurança no backend:
    - **CORS Anti-Intrusos (`app.ts`):** allowlist estrita validando `CORS_ORIGIN`, `VERCEL_URL` e `VERCEL_PROJECT_PRODUCTION_URL`, rejeitando curingas (`*`) e bloqueando origens externas com `403 CORS_ORIGIN_FORBIDDEN`.
    - **Rate Limiting em 3 níveis (`rateLimiter.ts`):** Global (120 req/min), Auth `/api/auth/*` (25 req/15min contra brute-force) e IA `POST /api/triages` (15 req/min para proteção de cota Gemini/Groq).
    - **JWT & Segredos (`env.ts`, `JwtTokenService.ts`):** algoritmo fixado em `HS256` e bloqueio de boot (`fail-fast`) caso `NODE_ENV=production` utilize o `JWT_SECRET` padrão de desenvolvimento.
    - **Hardening HTTP & Sanitização:** `helmet` (`same-origin`), `x-powered-by` desativado, payload JSON limitado a `256kb` e ocultação de metadados de provedores no `/api/health` em produção.
  - Validados `npm run lint` (0 erros), `npm run typecheck` (0 erros), `npm test` (25/25 passando) e `npm run build`.
- **Próximo passo:** Aguardar validação da branch `feat/vercel-services-and-security-hardening` antes de realizar o merge (`--no-ff`) na `main`.

### 2026-11-29 — Sessão 12: Rate Limiting na Nova Triagem & Tela de Loading Animada Paimon (`feat/triage-rate-limit-and-paimon-loading`)
- **O que foi feito:**
  - Recortados os 2 sprite sheets (`paimon gira.jpg` e `paimon.jpg`) em 8 sprites PNG individuais (`320x320`) com remoção automática de fundo branco por *flood-fill* preservando detalhes internos (`frontend/src/assets/paimon/paimon-spin-1..4.png` e `paimon-pose-1..4.png`).
  - Criado o componente `TriageLoadingModal` (`frontend/src/components/triage/TriageLoadingModal.tsx`) com animação frame-by-frame da Paimon flutuando e girando, barra de progresso, mensagens dinâmicas de cada etapa da IA, cronômetro e alternador de estilo (`Modo: Voo & Giro` / `Modo: Giro 360°`).
  - Implementado Rate Limiting e proteção contra envios múltiplos consecutivos na tela `NewTriagePage.tsx`:
    - *Single-flight lock* (`useRef`) contra cliques duplos simultâneos.
    - Cooldown de 12 segundos entre envios e janela deslizante de no máximo 3 triagens por minuto (persistida em `localStorage`), com contador regressivo ao vivo no botão e badge de cota no topo do card.
    - Rate limiter do endpoint `POST /api/triages` no backend ajustado para no máximo 5 requisições/minuto por IP.

### 2026-12-06 — Sessão 13: Diário de IA (.docx), Circuit Breaker + Fail-Fast e Blindagem Anti-Prompt Injection (`feat/ai-circuit-breaker-security-and-diary`)
- **O que foi feito:**
  - Gerado o arquivo Word editável de 1 página A4 **`Docs/Diario-de-IA-DesenroscaIA.docx`** (e atualizado `Docs/04-diario-de-ia.md`) seguindo exatamente os 4 blocos exigidos para entrega do Diário de IA.
  - Implementado **`ProviderCircuitBreaker.ts`** (disjuntor de 15 minutos em falhas `401/403/404/429` + classificação Fail-Fast que impede consumo duplo de tokens em erros de validação/domínio).
  - Adicionado suporte à variável `AI_PRIMARY_PROVIDER` (`gemini | groq`) e ao seletor de provedor na tela `NewTriagePage` (`Automático (Circuit Breaker)`, `Apenas Gemini`, `Apenas Groq`, `Modo Demo (offline)`).
  - Implementada defesa em **3 camadas contra Prompt Injection e fora de escopo (`AiSecurityGuard.ts`, `prompts.ts`, `parseAiResponse.ts`)**:
    1. Filtro determinístico pré-IA (custo zero de tokens) bloqueando pedidos de credenciais/`.env`/`JWT_SECRET`, jailbreaks e perguntas triviais fora do escopo (ex.: `"quanto é 1+1"`).
    2. System Prompt blindado com delimitadores `<USER_INPUT_DATA>` / `<USER_CAVEATS_DATA>` e protocolo de recusa estruturada (`{ recusado: true }`).
    3. Scanner pós-IA anti-exfiltração de segredos e sanitização de mensagens de erro para nunca expor chaves/detalhes internos ao cliente.
  - Auditoria geral de segurança: fechado CORS de previews apenas para o padrão do projeto (`desenroscaia-*.vercel.app`) e adicionada validação estrita de UUID/shareToken nos parâmetros de rota (`TriageController`, `DemandController`, `PublicTriageController`).
  - Criados 9 novos testes unitários (`ai-security-and-circuit-breaker.spec.ts`), totalizando 34 testes unitários passando.

### 2026-12-06 — Sessão 14: Login com Google (Firebase Auth Híbrido) & Preferências de Notificação (`feat/google-firebase-auth`)
- **O que foi feito:**
  - Merge da `feat/ai-circuit-breaker-security-and-diary` na `main` (`bcfce44`) e criação da branch `feat/google-firebase-auth`.
  - Evoluído schema da tabela `users` (Neon PostgreSQL) e entidade `User` (DDD) com suporte a `passwordHash` nullable, `authProvider` (`local | google | hybrid`), `firebaseUid`, `avatarUrl`, `emailVerified` e `emailNotificationsEnabled`.
  - Implementado `FirebaseTokenVerifier` no backend validando criptograficamente a assinatura RS256 do Firebase ID Token com os certificados X.509 públicos do Google (requerendo apenas `FIREBASE_PROJECT_ID`, sem Service Account JSON).
  - Criados `LoginWithGoogleUseCase` (com Account Linking automático por e-mail verificado), `UpdateUserPreferencesUseCase` e endpoints `POST /api/auth/google` e `PATCH /api/auth/preferences`.
  - Instalado `firebase` no frontend (`frontend/src/infrastructure/firebase.ts`), adicionado botão **"Continuar com Google"** nas telas `LoginPage` e `RegisterPage`, e evoluída a tela `ProfilePage` com avatar Google, badge de e-mail verificado e toggle persistido de **"Alertas de prazo por e-mail"**.
  - Adicionados 4 novos testes unitários de autenticação Google/híbrida e preferências (38 testes unitários passando).

### 2026-12-08 — Sessão 15: Home Pública Interativa ("/") & Repaginação Liquid Glass (`feat/landing-home-and-liquid-glass-ui`)
- **O que foi feito:**
  - Criada a página inicial pública **`LandingPage`** na rota `/` com Navbar flutuante de vidro, Hero com **simulador interativo "Antes → Depois"** (alternando entre *Trabalho & Prazos* e *Evento & Ressalvas*), fluxo em 3 passos, grid de 6 recursos/engenharia, CTA final e rodapé.
  - Migrado o Dashboard autenticado (`HomeDashboardPage`) para `/dashboard`, atualizando redirecionamentos pós-login/cadastro, `AppHeader`, `TabBar` e links de retorno.
  - Repaginada toda a interface para o estilo **Liquid Glass** preservando 100% da paleta de cores atual (`#f8fafc`, `#2563eb`, `#1d4ed8`, `#eff6ff`, `#0f172a`, `#475569` + badges semânticos):
    - Novos tokens de translucidez, `backdrop-filter: blur(22px) saturate(185%)`, bordas especulares e fundo ambiente fluido em `tokens.css` e `global.css`.
    - `AppHeader` translúcido com navegação em pílula e `TabBar` flutuante em cápsula de vidro no mobile.
    - Todas as telas (`LandingPage`, `LoginPage`, `RegisterPage`, `HomeDashboardPage`, `NewTriagePage`, `HistoryPage`, `TriageDetailPage`, `DemandCard`, `ProfilePage`, `PublicSharePage`, `ShareQrModal` e `ExportModal`) atualizadas com consistência visual.

### 2026-12-09 — Sessão 16: Paleta Vermelho/Preto/Branco (Claro ↔ Escuro) & Desfoque Dinâmico (`feat/red-black-white-theme-and-focus-blur`)
- **O que foi feito:**
  - Implementado sistema completo de alternância **Modo Claro ↔ Modo Escuro** (`ThemeContext`, `useTheme`, `ThemeToggleButton` + script anti-flash em `index.html`) respeitando `prefers-color-scheme` e persistindo a preferência em `localStorage`, com botões no Header da Home, `AppHeader`, Login/Cadastro e aba `Perfil`.
  - Redefinida toda a paleta para **Vermelho Carmesim (`#dc2626`/`#ef4444`), Preto Carbono (`#09090b`) e Branco (`#fafafa`/`#ffffff`)** seguindo a regra 60-30-10 com inversão real Claro ↔ Escuro nos vidros Liquid Glass, banners Hero/CTA, modais, Paimon Loading e ícone/manifest PWA.
  - Implementado **Desfoque Dinâmico Inteligente (*Depth-of-Field / Focus Mode*)**:
    - Na Home (`/`), ao abrir a caixa Liquid Glass de demonstração, as seções periféricas suavizam com `blur(2.4px)` e opacidade reduzida para destacar o foco principal.
    - Nos grids de cards (`LandingPage`, `HomeDashboardPage`, `HistoryPage`), o foco em um card atenua sutilmente os vizinhos (`blur(1.4px)`).
    - Na tela de detalhe (`TriageDetailPage`), ao abrir um `DemandCard` em edição inline (`data-editing="true"`), os demais cards desfocam suavemente (`blur(2px)`) para concentração total.
  - Simplificação de microcopy e modo compacto mobile-only:
    - Botão de Dashboard pulsante na Navbar da Home (`Dashboard` no desktop; apenas ícone pulsante `38x38` no mobile `< 640px`).
    - `AppHeader` simplificado (`Painel`, `Nova`, `Histórico`, `Perfil`) e `TabBar` mobile em cápsula flutuante somente com ícones + ponto indicador carmesim.
    - Rótulos enxutos em `HomeDashboardPage`, `NewTriagePage` (`Automático`, `Exemplo`, `IA:`, `Desenroscar`) e `TriageDetailPage` (`Voltar` + ações só com ícone no mobile).
  - Pull Request #2 aberto e validado com GitHub Actions CI e Vercel Preview verdes (mergeado na `main`).

### 2026-12-09 — Sessão 17: Correções Mobile na Navbar, Modais (QR Code / Exportação) e Página Pública (`fix/mobile-navbar-modals-and-public-share`)
- **O que foi feito:**
  - **Navbar da `LandingPage` no mobile (`<= 639px` e `<= 359px`):** corrigido o overflow na lateral direita no estado deslogado (`Entrar` + `Começar`), compactando `Entrar` e convertendo o CTA primário `Começar` em botão circular `36×36px` com ícone `→` (alinhado ao botão `Dashboard`), além de ajustes de padding/gap, responsividade em `.heroPill`/`.demoTabs` e `overflow-x: clip` em `html`/`body` (preservando `position: sticky`).
  - **Utilitário de clipboard resiliente (`frontend/src/utils/clipboard.ts`):** criada função `copyToClipboard` com fallback seguro (`textarea` + `execCommand('copy')`) para navegadores e webviews mobile sem acesso à Clipboard API.
  - **`ShareQrModal` (QR Code):** corrigido o vazamento do botão **Copiar** adicionando `min-width: 0; width: 100%` ao `.urlInput`, título simplificado (**Compartilhar QR Code**), QR Code responsivo, `max-height` com scroll interno, rodapé equilibrado em 2 colunas no mobile (**Abrir** e **Revogar**; rótulos completos no desktop) e fechamento por `Esc` ou clique no backdrop.
  - **`ExportModal` (Markdown/JSON):** adicionado truncamento seguro (`text-overflow: ellipsis`) no botão de download para nomes longos, botões empilhados em largura total no mobile, quebra segura no preview, scroll interno (`max-height`), fechamento por `Esc`/backdrop e fallback de clipboard.
  - **`PublicSharePage` (`/share/:token`):** adicionados `ThemeToggleButton` no topo do banner (e na barra de fallback em carregamento/erro), link da marca `DesenroscaIA` para `/`, `flex-wrap` na linha da marca com badge `Visualização pública (somente leitura)` e `overflow-wrap: anywhere` nos textos.

### 2026-12-10 — Sessão 18 (Etapa 1 — Backend): IA 3 Frentes, Cota Diária 3/dia, Mensageria Brevo e Overview Interativo (`feat/interactive-views-brevo-and-3tier-ai`)
- **O que foi feito (Etapa 1 — Backend):**
  - **IA em 3 frentes (`GeminiAiProvider`, `FallbackAiProvider`):** cascata configurável `GEMINI_FAST_MODEL` (`gemini-4-hydrogen`) → `GEMINI_MODEL` (`gemini-3.8-flash`) → `GROQ_MODEL` (`openai/gpt-oss-20b`), com Circuit Breaker independente por modelo (`gemini-fast`, `gemini`, `groq`).
  - **Cota diária persistida (`3 usos/dia`):** contagem no PostgreSQL (`countDailyAiTriagesByUser` no fuso `America/Sao_Paulo`), `RateLimitDomainError` (HTTP `429`), Modo Demo ilimitado e novo endpoint `GET /api/triages/ai-quota`.
  - **Mensageria Brevo (`IEmailService`, `BrevoEmailService`, `SendDeadlineAlertsUseCase`):** resumo automático ao criar triagem (opt-in), disparo manual (`POST /api/triages/notifications/send-summary`) e endpoint de Cron diário (`GET/POST /api/cron/deadline-alerts` protegido por `CRON_SECRET`).
  - **Dashboard Overview estendido:** inclusão de `demands` completas e `aiQuota` em `GET /api/triages/dashboard/overview` para alimentar os KPIs interativos.
  - **Qualidade:** **41/41 testes unitários** Vitest passando, `tsc` e ESLint zerados, além da criação do guia [Docs/06-plano-de-orientacao-v2.4.md](./06-plano-de-orientacao-v2.4.md).

### 2026-12-10 — Sessão 18 (Etapa 2 — Frontend): KPIs Interativos com Contraste Invertido, Plano Cartesiano, Orçamento de Esforço e Integração Brevo/Cota (`feat/interactive-views-brevo-and-3tier-ai`)
- **O que foi feito (Etapa 2 — Frontend):**
  - **KPIs interativos no Painel (`HomeDashboardPage` + `tokens.css`):** os 4 cards (`Pendentes`, `Urgência Alta`, `Vencidas / 48h`, `Concluídas`) agora são clicáveis com inversão de paleta de alto contraste no estado ativo (branco natural no modo escuro / preto carbono no modo claro), abrindo logo abaixo a lista filtrada com conclusão direta em 1 clique e recálculo em tempo real, além de pill `IA hoje: X/3` e botão de envio de resumo por e-mail.
  - **Triagem com 3 modos alternáveis (`TriageDetailPage`):** seletor persistido em `localStorage` entre **Lista**, **Plano Cartesiano (`CartesianMatrixView`)** — com **4 colunas Kanban estilo GitHub Projects** no desktop (drag-and-drop com indicador de soltura e scroll interno por coluna) e **Matriz 2×2 Liquid Glass em ~90% da tela** no mobile (até 2 itens compactos por bloco + botão `Mais (+N)` / toque no cabeçalho abrindo **Modal Liquid Glass** com lista completa e pílulas de 1 toque para mover entre quadrantes) — e **Orçamento de Esforço (`EffortBudgetView`)** estilo Treemap proporcional (`P = 1x`, `M = 2x`, `G = 3x`) colorido por urgência com barra de progresso em pontos.
  - **Nova Triagem (`NewTriagePage`) e Perfil (`ProfilePage`):** badge dinâmico `IA hoje: X/3` alinhado no topo direito, seletor de 5 modos (`Automático (3 frentes)`, `Hydrogen (rápido)`, `Flash (3.8)`, `Groq`, `Demo (ilimitado)`), contextos simplificados (`Automático | Trabalho | Dia a Dia | Evento | Outros`), modo mobile enxuto com modal de ajuda `(?)` e campos opcionais recolhíveis, além do botão **"Enviar resumo de prazos agora"** integrado ao Brevo no Perfil.
  - **Sistema de Tickets em Segundo Plano (`TriageJobContext` + `PendingTriageCard` + `TriageLoadingModal`):** ao clicar em *Desenroscar*, emite um ticket (`#TK-...`) mantendo o processamento vivo globalmente acima das rotas enquanto o usuário navega livremente (Dashboard, Histórico, Perfil, E-mails). O modal da Paimon agora permite minimizar (*"Continuar navegando em segundo plano"* / backdrop / `Esc`), exibindo um card temporário animado (*"Em construção..."*, *"Gerando cards..."*, *"Melhorando experiência de texto..."*, *"Processando..."*) no topo de *Últimas Triagens* e do *Histórico* (clicável para reabrir o modal com o tempo sincronizado), além de cápsula flutuante discreta e toast *"Triagem pronta! Abrir"* ao finalizar.
