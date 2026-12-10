# DesenroscaIA — Arquitetura do Sistema

> **Versão:** 2.4  
> **Última atualização:** 2026-12-10  

---

## 1. Estrutura do Monorepo

```text
desenroscaIA/
├── Docs/                        # Documentação viva do projeto e progresso
│   ├── 00-progresso.md
│   ├── 01-requisitos.md
│   ├── 02-arquitetura.md
│   └── 03-api-keys-e-servicos-free.md
├── backend/                     # API Node.js + TypeScript + Express + Drizzle
├── frontend/                    # PWA React + Vite + TypeScript + CSS Modules
├── .gitignore
└── README.md
```

---

## 2. Backend: DDD + Clean Architecture + MVC

No backend, os três padrões trabalham juntos com papéis complementares e sem conflito:

- **DDD (Domain-Driven Design):** Modela o coração do negócio — Entidades (`User`, `Triage`, `Demand`), Value Objects (`Email`, `Urgency`, `Effort`, `Category`, `ShareToken`), Agregados (`Triage` como raiz de agregado das `Demands`) e contratos de repositório.
- **Clean Architecture:** Define a regra de dependência (todas as setas apontam para o centro/Domínio). Casos de uso (`Application`) dependem apenas de **interfaces (Portas)**, nunca do Express, Drizzle ou SDK do Gemini/Groq.
- **MVC (Model-View-Controller):** Opera na borda HTTP (`Presentation/Interfaces`), onde **Controllers** recebem requisições Express, validam DTOs de entrada, invocam o **Use Case** correspondente e devolvem a resposta formatada (JSON / ViewModel / Presenter).

```mermaid
flowchart LR
    HTTP[Cliente HTTP / React PWA] --> MVC[Presentation / MVC<br/>Routes + Controllers + Middlewares + Presenters]
    MVC --> APP[Application<br/>Use Cases + DTOs + Ports]
    APP --> DOM[Domain / DDD<br/>Entities + Value Objects + Repository Interfaces]
    INFRA[Infrastructure<br/>Drizzle/Neon + Gemini/Groq + JWT + Bcrypt] -.->|Implementa Interfaces| DOM
    INFRA -.->|Implementa Ports| APP
```

### 2.1 Estrutura de Pastas do Backend (`backend/src/`)

```text
backend/
├── drizzle/                     # Migrations geradas pelo drizzle-kit
├── src/
│   ├── domain/                  # [DDD] Regras de negócio puras (zero libs externas)
│   │   ├── entities/
│   │   │   ├── User.ts
│   │   │   ├── Triage.ts        # Aggregate Root (contém Demands e ShareToken)
│   │   │   └── Demand.ts
│   │   ├── value-objects/
│   │   │   ├── Email.ts
│   │   │   ├── Urgency.ts       # 'Alta' | 'Média' | 'Baixa'
│   │   │   ├── Effort.ts        # 'P' | 'M' | 'G'
│   │   │   └── Category.ts      # 'Estudo' | 'Freela' | 'Equipe' | 'Pessoal'
│   │   ├── repositories/        # Interfaces (contratos de persistência)
│   │   │   ├── IUserRepository.ts
│   │   │   └── ITriageRepository.ts
│   │   └── errors/
│   │       └── DomainError.ts
│   │
│   ├── application/             # [Clean Architecture] Casos de uso e Portas
│   │   ├── ports/
│   │   │   ├── IAiTriageProvider.ts
│   │   │   ├── IPasswordHasher.ts
│   │   │   └── ITokenService.ts
│   │   └── use-cases/
│   │       ├── auth/
│   │       │   ├── RegisterUserUseCase.ts
│   │       │   ├── LoginUserUseCase.ts
│   │       │   └── GetProfileUseCase.ts
│   │       ├── triage/
│   │       │   ├── CreateTriageWithAiUseCase.ts
│   │       │   ├── ListUserTriagesUseCase.ts
│   │       │   ├── GetTriageByIdUseCase.ts
│   │       │   ├── DeleteTriageUseCase.ts
│   │       │   ├── ToggleShareTriageUseCase.ts
│   │       │   ├── GetPublicTriageUseCase.ts
│   │       │   └── ExportTriageMarkdownUseCase.ts
│   │       └── demand/
│   │           ├── AddDemandUseCase.ts
│   │           ├── UpdateDemandUseCase.ts
│   │           ├── ToggleDemandDoneUseCase.ts
│   │           └── DeleteDemandUseCase.ts
│   │
│   ├── infrastructure/          # [Clean Architecture] Adaptadores externos
│   │   ├── database/
│   │   │   ├── index.ts         # Conexão Neon + Drizzle
│   │   │   ├── schema.ts        # Tabelas Drizzle (users, triages, demands)
│   │   │   └── repositories/
│   │   │       ├── DrizzleUserRepository.ts
│   │   │       └── DrizzleTriageRepository.ts
│   │   ├── ai/
│   │   │   ├── prompts.ts       # System Prompt estruturado do DesenroscaIA
│   │   │   ├── parseAiResponse.ts # Sanitização e normalização resiliente
│   │   │   ├── GeminiAiProvider.ts
│   │   │   ├── GroqAiProvider.ts
│   │   │   ├── MockAiProvider.ts
│   │   │   └── FallbackAiProvider.ts # Orquestra Gemini -> Groq -> Erro/Demo
│   │   ├── security/
│   │   │   ├── BcryptPasswordHasher.ts
│   │   │   └── JwtTokenService.ts
│   │   └── config/
│   │       └── env.ts           # Validação de variáveis de ambiente com Zod
│   │
│   ├── presentation/            # [MVC] Interface HTTP Express
│   │   ├── controllers/
│   │   │   ├── AuthController.ts
│   │   │   ├── TriageController.ts
│   │   │   ├── DemandController.ts
│   │   │   └── PublicTriageController.ts
│   │   ├── presenters/          # Formatação de resposta (ViewModels JSON)
│   │   │   ├── UserPresenter.ts
│   │   │   └── TriagePresenter.ts
│   │   ├── middlewares/
│   │   │   ├── authMiddleware.ts
│   │   │   └── errorHandler.ts
│   │   └── routes/
│   │       ├── authRoutes.ts
│   │       ├── triageRoutes.ts
│   │       ├── publicRoutes.ts
│   │       └── index.ts
│   │
│   ├── main/                    # Composition Root (injeção de dependência)
│   │   ├── container.ts
│   │   └── server.ts
│   └── app.ts
├── drizzle.config.ts
├── package.json
├── tsconfig.json
└── .env.example
```

---

## 3. Modelo de Dados Relacional (Drizzle ORM + PostgreSQL / Neon)

```mermaid
erDiagram
    USERS ||--o{ TRIAGES : possui
    TRIAGES ||--o{ DEMANDS : contem

    USERS {
        uuid id PK
        varchar name
        varchar email UK
        varchar password_hash "nullable (Google-only)"
        varchar auth_provider "local | google | hybrid"
        varchar firebase_uid UK "nullable"
        text avatar_url "nullable"
        boolean email_verified
        boolean email_notifications_enabled
        timestamp created_at
    }

    TRIAGES {
        uuid id PK
        uuid user_id FK
        varchar title
        text raw_input
        text caveats "nullable"
        varchar context_type "TRABALHO | DIA A DIA | SERVIÇO | EVENTO | OUTROS"
        varchar ai_provider
        varchar share_token UK "nullable"
        boolean is_public
        timestamp created_at
        timestamp updated_at
    }

    DEMANDS {
        uuid id PK
        uuid triage_id FK
        varchar titulo
        text descricao_original
        varchar categoria "Estudo | Freela | Equipe | Pessoal"
        varchar urgencia "Alta | Média | Baixa"
        varchar esforco "P | M | G"
        text proximo_passo
        text justificativa
        text detalhes "nullable"
        timestamp due_date "nullable"
        boolean concluida
        integer ordem
        timestamp created_at
        timestamp updated_at
    }
```

---

## 4. Contrato Inicial de Endpoints (API REST)

| Método | Rota | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Não | Healthcheck da API (sanitizado em produção) |
| `POST` | `/api/auth/register` | Não | Criar conta com e-mail e senha |
| `POST` | `/api/auth/login` | Não | Autenticar por e-mail/senha e retornar JWT |
| `POST` | `/api/auth/google` | Não | Autenticar via Firebase ID Token (RS256), criando ou vinculando conta Google |
| `GET` | `/api/auth/me` | JWT | Dados do usuário autenticado (provider, avatar, verificação e preferências) |
| `PATCH` | `/api/auth/preferences` | JWT | Atualizar preferências do usuário (ex.: alertas de prazo por e-mail) |
| `GET` | `/api/triages/ai-quota` | JWT | Cota diária de uso de IA real do usuário (`X/3` no fuso `America/Sao_Paulo`) |
| `GET` | `/api/triages/dashboard/overview` | JWT | KPIs do Dashboard inicial, `demands` para KPIs interativos, `aiQuota`, alertas de prazos e triagens recentes |
| `POST` | `/api/triages/notifications/send-summary` | JWT | Dispara resumo de prazos/pendências sob demanda via Brevo para o usuário autenticado |
| `POST` | `/api/triages` | JWT | Criar nova triagem (3 frentes: Gemini 4 Hydrogen → Gemini 3.8 Flash → Groq + cota 3/dia + Demo ilimitado) |
| `GET` | `/api/triages` | JWT | Listar histórico de triagens do usuário |
| `GET` | `/api/triages/:id` | JWT | Obter detalhes de uma triagem e suas demandas |
| `DELETE` | `/api/triages/:id` | JWT | Excluir triagem (cascade nas demandas) |
| `PATCH` | `/api/triages/:id/share` | JWT | Ativar ou revogar compartilhamento público (`shareToken`) |
| `GET` | `/api/triages/:id/export/markdown` | JWT | Exportar triagem formatada em Markdown |
| `POST` | `/api/triages/:id/demands` | JWT | Adicionar demanda manual a uma triagem |
| `PATCH` | `/api/triages/:id/demands/:demandId` | JWT | Editar campos (incluindo `dueDate` e `detalhes`) ou alternar `concluida` |
| `DELETE` | `/api/triages/:id/demands/:demandId` | JWT | Excluir demanda |
| `GET` | `/api/public/triages/:shareToken` | Não | Visualizar triagem pública somente-leitura (via link/QR Code) |
| `GET/POST` | `/api/cron/deadline-alerts` | `CRON_SECRET` | Disparo diário em lote via Brevo para usuários opt-in com prazos vencidos ou em 48h |

---

## 5. Arquitetura do Frontend (`frontend/src/`)

- **React + Vite + TypeScript:** SPA rápida com tipagem forte.
- **React Router:** Home pública em `/` (`LandingPage`), rotas públicas (`/login`, `/register`, `/share/:shareToken`) e rotas protegidas por JWT (`/dashboard`, `/new`, `/history`, `/profile`, `/triages/:id`).
- **Liquid Glass & Tema Claro/Escuro (`ThemeContext`):** Paleta Vermelho Carmesim, Preto Carbono e Branco com inversão Claro ↔ Escuro (`prefers-color-scheme` + persistência em `localStorage`), `backdrop-filter: blur(22px) saturate(180%)` e Desfoque Dinâmico (*Depth-of-Field / Focus Mode*) em seções fora de foco e edição inline.
- **Firebase Authentication Web SDK:** Login com Google (`signInWithPopup` + troca de ID Token via RS256 no backend) integrado ao fluxo híbrido com e-mail/senha.
- **Vite PWA Plugin:** Gera `manifest.webmanifest` e Service Worker (Workbox) para instalação no celular/desktop e cache de ativos + consultas recentes para modo offline.
- **QRCode.react & Modais Responsivos:** Renderiza `<QRCodeSVG />` responsivo dentro do `ShareQrModal` para `${window.location.origin}/share/${shareToken}`, com fechamento por `Esc`/backdrop, scroll interno em telas pequenas e utilitário de cópia (`utils/clipboard.ts`) com fallback para webviews mobile.
- **Lucide React + CSS Modules:** Ícones leves, Tab Bar flutuante somente-ícone no mobile, ações responsivas compactas na Navbar da Home e `PublicSharePage` com alternância de tema Claro/Escuro.

```text
frontend/
├── public/
│   └── icons/                   # Ícones PWA (192x192, 512x512)
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── layout/              # Header, Sidebar/Nav, OfflineBanner
│   │   ├── triage/              # DemandCard, CartesianMatrixView, EffortBudgetView, TriageLoadingModal
│   │   └── modals/              # ShareQrModal (QRCode.react), ExportModal
│   ├── contexts/
│   │   ├── AuthContext.tsx      # Estado de sessão JWT + Google Firebase
│   │   └── ThemeContext.tsx     # Alternância Claro ↔ Escuro (localStorage)
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useOnlineStatus.ts   # Detecção de modo offline PWA
│   │   ├── usePwaInstall.ts
│   │   └── useTheme.ts
│   ├── pages/
│   │   ├── LandingPage.tsx      # Home pública em '/' com demo interativa
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   ├── HomeDashboardPage.tsx # Painel com KPIs e alertas de prazo
│   │   ├── NewTriagePage.tsx    # Criação de nova triagem com IA
│   │   ├── HistoryPage.tsx      # Histórico pesquisável
│   │   ├── ProfilePage.tsx      # Conta, tema e preferências
│   │   ├── TriageDetailPage.tsx # Gestão de demandas + QR Code + Export
│   │   └── PublicSharePage.tsx  # Visualização pública somente-leitura + tema
│   ├── services/
│   │   ├── api.ts               # Cliente HTTP (fetch wrapper com JWT)
│   │   ├── authService.ts
│   │   ├── triageService.ts
│   │   └── offlineCache.ts      # Cache local de leitura para modo offline
│   ├── styles/
│   │   ├── tokens.css           # Design tokens (cores, fontes, raios)
│   │   └── global.css
│   ├── types/
│   │   └── models.ts
│   ├── utils/
│   │   └── clipboard.ts         # Cópia para área de transferência com fallback mobile
│   ├── App.tsx
│   └── main.tsx
├── vite.config.ts               # Configuração do Vite + VitePWA
└── package.json
```
