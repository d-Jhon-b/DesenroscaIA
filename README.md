# DesenroscaIA — Triagem e Priorização Adaptativa com IA

> **Status:** v2.4 — Monorepo Full-Stack (PWA Liquid Glass Interativo + IA 3 Frentes + Brevo E-mail + Vercel Multi-Services + Firebase Google Auth)  
> **Aplicação em Produção:** https://desenroscaia.vercel.app  
> **Custo de Infraestrutura / APIs:** 100% Free Tier  
> **Documentação viva e Diário de IA:** Pasta [`Docs/`](./Docs/00-progresso.md) | [`Diario-de-IA-DesenroscaIA.pdf`](./Docs/Diario-de-IA-DesenroscaIA.pdf)

---

## Sumário

1. [Proposta (As 5 Perguntas)](#1-proposta-as-5-perguntas)
2. [Como Rodar Localmente](#2-como-rodar-localmente)
3. [Arquitetura e Stack](#3-arquitetura-e-stack)
4. [Decisões Técnicas](#4-decisões-técnicas)
5. [Prints da Aplicação](#5-prints-da-aplicação)
6. [Testes, Qualidade e Documentação](#6-testes-qualidade-e-documentação)

---

## 1. Proposta (As 5 Perguntas)

### 1.1 Qual é o problema?
No dia a dia de estudos, trabalho, serviços e organização de eventos, recebemos demandas, mensagens soltas, pedidos de clientes e sugestões desestruturadas por vários canais (chats, anotações rápidas, listas enviadas por colegas). Perdemos tempo tentando separar o que é urgente do que pode esperar, entender qual é o primeiro passo prático para agir e preservar detalhes importantes (como receitas, escopos ou restrições) sem deixar nada passar.

### 1.2 Para quem é?
- **Estudantes universitários** que acumulam provas, leituras, entregas e trabalhos em grupo com prazos diferentes.
- **Desenvolvedores e freelancers** que recebem solicitações informais de clientes e precisam separar urgência real de ruído.
- **Equipes pequenas e organizadores** que precisam transformar mensagens soltas, brainstorms ou sugestões (como cardápios de eventos ou listas de serviços) em prioridades claras e compartilháveis.

### 1.3 Qual é a minha solução, em uma frase?
O **DesenroscaIA** é uma aplicação web progressiva (PWA) onde o usuário cola qualquer bloco de texto desorganizado — com contexto e ressalvas opcionais — e uma IA prioriza cada item por urgência, esforço, categoria, próximo passo concreto e detalhes adaptativos.

### 1.4 O que a primeira versão vai fazer?
1. **Triagem inteligente e adaptativa com IA:** Recebe texto livre (até 15.000 caracteres), permite escolher o contexto (`Automático`, `Trabalho`, `Dia a Dia`, `Serviço`, `Evento` ou `Outros`) e informar **Ressalvas / Direcionamento adicional**, retornando cards priorizados por urgência (`Alta`, `Média`, `Baixa`), esforço (`P`, `M`, `G`), categoria, próximo passo acionável, justificativa e detalhes expansíveis quando o contexto exige riqueza de conteúdo.
2. **Conta privada com histórico persistido (JWT + PostgreSQL):** Cadastro e login completos para salvar todas as triagens no banco Neon PostgreSQL com isolamento por usuário.
3. **Gestão interativa de demandas:** Edição inline de qualquer campo, marcação de conclusão, adição manual, exclusão e filtros combinados por urgência, categoria, esforço e status.
4. **Compartilhamento público via Link e QR Code (`QRCode.react`):** Geração sob demanda de link público somente-leitura e QR Code para abrir no celular ou enviar a terceiros, com opção de revogação imediata.
5. **Exportação (Markdown / JSON) + PWA Offline:** Exporta checklists formatados em `.md` e `.json`, com modo Demo offline integrado e cache PWA (`Vite PWA Plugin`) para consulta sem internet.

### 1.5 Como vou usar a IA?
- **No desenvolvimento do projeto:** Apoio estruturado para planejar arquitetura (DDD + Clean Architecture + MVC), levantar requisitos, gerar código em fatias pequenas com commits semânticos, depurar integrações reais (ex.: atualização de modelos depreciados das APIs) e escrever testes unitários automatizados.
- **Dentro do produto:** Integração via backend com LLMs em plano gratuito (**Google Gemini `gemini-3.8-flash`** como provedor principal e **Groq `openai/gpt-oss-20b`** como fallback automático) usando *System Prompt* estruturado com saída JSON estrita, sanitização defensiva e modo Demo/Mock offline.

---

## 2. Como Rodar Localmente

### Pré-requisitos
- Node.js 20+ e npm 10+
- Credenciais 100% gratuitas configuradas em `backend/.env` (veja o passo a passo completo em [`Docs/03-api-keys-e-servicos-free.md`](./Docs/03-api-keys-e-servicos-free.md))

### Passo a passo
```bash
# 1. Clone o repositório
git clone https://github.com/d-Jhon-b/DesenroscaIA.git
cd DesenroscaIA

# 2. Instale as dependências do monorepo (raiz, backend e frontend)
npm install

# 3. Configure as variáveis de ambiente do backend
cp backend/.env.example backend/.env
# Preencha DATABASE_URL (Neon), JWT_SECRET, GEMINI_API_KEY e (opcional) GROQ_API_KEY

# 4. Aplique o schema no banco PostgreSQL (Neon)
npm run db:push

# 5. Inicie backend (porta 3333) e frontend (porta 5173) juntos em um único comando
npm run dev
```

Depois acesse **http://localhost:5173** no navegador (ou utilize o botão **"Carregar exemplo"** + **"Modo Demo"** para testar imediatamente mesmo sem chaves de IA).

### Comandos úteis
```bash
npm run lint       # ESLint em todo o monorepo (backend + frontend)
npm run typecheck  # Verificação TypeScript strict
npm test           # 44 testes unitários DDD / Application / AI Security, Detalhes & Circuit Breaker (Vitest)
npm run build      # Build de produção do backend e do frontend PWA
```

---

## 3. Arquitetura e Stack

### Backend (`backend/`)
- **Stack:** Node.js + TypeScript (`strict`) + Express.js + Drizzle ORM + Neon PostgreSQL (Free Tier) + Zod + JWT + Bcrypt.
- **Padrões aplicados:**
  - **DDD (Domain-Driven Design):** Entidades (`User`, `Triage`, `Demand`), Value Objects (`Email`, `Urgency`, `Effort`, `Category`, `TriageContext`) e contratos de repositório sem dependências externas.
  - **Clean Architecture:** Casos de uso na camada `application/` dependem apenas de interfaces/portas (`IAiTriageProvider`, `IUserRepository`, `ITriageRepository`, `IPasswordHasher`, `ITokenService`).
  - **MVC (Model-View-Controller):** Controllers, Presenters, Middlewares e Routes na borda HTTP (`presentation/`).

### Frontend (`frontend/`)
- **Stack:** React + Vite + TypeScript + React Router + Vite PWA Plugin + `QRCode.react` + Lucide React + CSS Modules.

---

## 4. Decisões Técnicas

1. **Isolamento dos provedores de IA em 3 frentes via Clean Architecture (`FallbackAiProvider`):** Encadeia **Gemini 4 Hydrogen (`gemini-4-hydrogen`) → Gemini 3.8 Flash (`gemini-3.8-flash`) → Groq (`openai/gpt-oss-20b`) → Modo Demo offline**, com Circuit Breaker independente por modelo e cota diária persistida no PostgreSQL (`3 usos/dia` de IA real por usuário; Modo Demo ilimitado).
2. **Saída JSON estruturada com sanitização defensiva + Value Objects:** O parser (`parseAiResponse.ts`) remove cercas Markdown, valida o contrato com Zod e normaliza variações de acentuação/casing via Value Objects (`Urgency`, `Effort`, `Category`, `TriageContext`).
3. **Priorização em 3 níveis + Profundidade adaptativa por contexto:** Após testar textos abstratos sem prazos (como 7 sugestões de receitas de bolo), adicionamos `Ressalvas` (`caveats`) como critério máximo de prioridade, priorização por semelhança/sinergia quando não há ressalvas nem prazo, e o campo expansível `detalhes` para preservar receitas/instruções completas em `EVENTO` e `SERVIÇO` mantendo `TRABALHO` e `DIA A DIA` diretos.
4. **Compartilhamento público somente-leitura via QR Code com revogação:** A rota `/api/public/triages/:shareToken` usa um Presenter dedicado (`TriagePresenter.toPublicHTTP`) que nunca expõe dados sensíveis do autor e retorna `404` imediatamente após revogação. No frontend, o `ShareQrModal`, o `ExportModal` e a `PublicSharePage` contam com layout responsivo mobile-first (zero overflow horizontal, fechamento por `Esc`/backdrop, fallback de clipboard e alternância de tema Claro/Escuro na página pública).
5. **100% Free Tier + Autenticação Híbrida (Google Firebase + E-mail/Senha):** Neon PostgreSQL, Google AI Studio, GroqCloud, Vercel Multi-Services e Firebase Auth operam em planos gratuitos. O backend valida criptograficamente (RS256) os ID Tokens do Google usando as chaves públicas X.509 oficiais do Firebase, vincula automaticamente contas com o mesmo e-mail verificado e já persiste preferências de notificações por e-mail.
6. **Circuit Breaker, Fail-Fast & Defesa em 3 Camadas Anti-Prompt Injection:** Disjuntor de 15 minutos + Fail-Fast + seletor de provedor evitam consumo duplo de tokens entre Gemini e Groq; filtro determinístico pré-IA (0 tokens), System Prompt com delimitadores/recusa estruturada e scanner pós-IA bloqueiam injeções, pedidos de credenciais e perguntas fora do escopo (como `"quanto é 1+1"`).
7. **Qualidade e Segurança Contínua:** GitHub Actions CI, Feature Branch Workflow + Pull Requests + Releases semânticas (`v1.0.0` a `v2.4.0`), ESLint 9 flat config, TypeScript `strict`, Rate Limiting em 3 camadas, CORS estrito, validação UUID e **44 testes unitários** com Vitest.
8. **Experiência Liquid Glass Claro ↔ Escuro, Modos Interativos & Mensageria Brevo:** Home pública em `/` com demonstração expansível, KPIs clicáveis com contraste invertido no Painel, Triagem alternável entre **Lista**, **Plano Cartesiano (Kanban 4 colunas no desktop + Matriz 2×2 Liquid Glass expansível no mobile)** e **Orçamento de Esforço (Treemap proporcional)**, processamento por tickets em segundo plano sem travar o usuário e e-mails transacionais reais via **Brevo** (resumo automático, disparo sob demanda e endpoint de Cron diário — veja [`Docs/06-plano-de-orientacao-v2.4.md`](./Docs/06-plano-de-orientacao-v2.4.md)).

---

## 5. Prints da Aplicação

### 5.1 Home Pública (`/`) — Visual Liquid Glass Claro ↔ Escuro
![Landing Page — Home Pública Liquid Glass](./Docs/prints/01-Home.png)

### 5.2 Painel Principal (`/dashboard`) — KPIs Interativos, Cota Diária de IA e Resumo por E-mail (Brevo)
![Painel — KPIs Interativos, Cota Diária de IA e Resumo por E-mail](./Docs/prints/01-dashboard.png)

### 5.3 Detalhe da Triagem (`/triages/:id`) — Plano Cartesiano (Kanban 4 Colunas), Drag-and-Drop e "Ver detalhes"
![Detalhe da Triagem — Plano Cartesiano Kanban e Ver Detalhes](./Docs/prints/02-triagem-detalhe.png)

### 5.4 Compartilhamento Público via QR Code (`QRCode.react`) com Revogação Imediata
![Modal Compartilhar QR Code com Link Público e Revogação](./Docs/prints/03-qrcode-export.png)

---

## 6. Testes, Qualidade e Documentação

Toda a evolução do projeto está documentada na pasta `Docs/`:

- [`Docs/00-progresso.md`](./Docs/00-progresso.md) — Roadmap completo e histórico de todas as sessões de desenvolvimento
- [`Docs/01-requisitos.md`](./Docs/01-requisitos.md) — Requisitos Funcionais (RF), Não Funcionais (RNF) e Regras de Negócio (RN)
- [`Docs/02-arquitetura.md`](./Docs/02-arquitetura.md) — Diagrama de camadas (DDD + Clean Arch + MVC), modelo ER Drizzle e contratos REST
- [`Docs/03-api-keys-e-servicos-free.md`](./Docs/03-api-keys-e-servicos-free.md) — Guia passo a passo para obter todas as chaves 100% gratuitas
- [`Docs/04-diario-de-ia.md`](./Docs/04-diario-de-ia.md) — **Diário de IA** (versões editável [`Diario-de-IA-DesenroscaIA.docx`](./Docs/Diario-de-IA-DesenroscaIA.docx) e pronta para entrega [`Diario-de-IA-DesenroscaIA.pdf`](./Docs/Diario-de-IA-DesenroscaIA.pdf))
- [`Docs/05-deploy-vercel-e-docker.md`](./Docs/05-deploy-vercel-e-docker.md) — Guia de deploy 100% Free na Vercel (Multi-Services + Firebase Auth), Docker e camadas de segurança
- [`Docs/06-plano-de-orientacao-v2.4.md`](./Docs/06-plano-de-orientacao-v2.4.md) — Plano de orientação v2.4: configuração do Brevo, IA em 3 frentes, cota 3/dia e roteiro de testes das telas interativas
