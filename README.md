# DesenroscaIA — Triagem e Priorização Adaptativa com IA

> **Status:** v1 concluída — Monorepo Full-Stack (PWA + API REST)  
> **Custo de Infraestrutura / APIs:** 100% Free Tier  
> **Documentação viva e Diário de IA:** Pasta [`Docs/`](./Docs/00-progresso.md)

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
npm test           # 24 testes unitários DDD / Application / AI Parser (Vitest)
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

1. **Isolamento dos provedores de IA via Clean Architecture (`FallbackAiProvider`):** Permite encadear **Gemini (`gemini-3.8-flash`) → Groq (`openai/gpt-oss-20b`) → Modo Demo offline** sem acoplar regras de negócio a nenhum SDK específico. Quando modelos foram depreciados durante os testes reais, a troca exigiu apenas ajuste de configuração sem tocar no domínio.
2. **Saída JSON estruturada com sanitização defensiva + Value Objects:** O parser (`parseAiResponse.ts`) remove cercas Markdown, valida o contrato com Zod e normaliza variações de acentuação/casing via Value Objects (`Urgency`, `Effort`, `Category`, `TriageContext`).
3. **Priorização em 3 níveis + Profundidade adaptativa por contexto:** Após testar textos abstratos sem prazos (como 7 sugestões de receitas de bolo), adicionamos `Ressalvas` (`caveats`) como critério máximo de prioridade, priorização por semelhança/sinergia quando não há ressalvas nem prazo, e o campo expansível `detalhes` para preservar receitas/instruções completas em `EVENTO` e `SERVIÇO` mantendo `TRABALHO` e `DIA A DIA` diretos.
4. **Compartilhamento público somente-leitura via QR Code com revogação:** A rota `/api/public/triages/:shareToken` usa um Presenter dedicado (`TriagePresenter.toPublicHTTP`) que nunca expõe dados sensíveis do autor e retorna `404` imediatamente após revogação.
5. **100% Free Tier + Proteção de credenciais:** Neon PostgreSQL, Google AI Studio e GroqCloud operam em planos gratuitos; todas as chaves vivem exclusivamente em `backend/.env` (ignorado pelo `.gitignore`).
6. **Qualidade contínua:** Feature Branch Workflow + Conventional Commits, ESLint 9 flat config, TypeScript `strict` e 24 testes unitários com Vitest.

---

## 5. Prints da Aplicação

> Adicione aqui as capturas de tela da aplicação rodando localmente antes da entrega final (salve os arquivos em `Docs/prints/` e referencie abaixo):

- **Tela Principal (Nova Triagem com Contexto, Ressalvas e Histórico):**  
  `![Tela Principal](./Docs/prints/01-dashboard.png)`
- **Detalhe da Triagem (Cards Priorizados, Filtros e "Ver detalhes"):**  
  `![Detalhe da Triagem](./Docs/prints/02-triagem-detalhes.png)`
- **Compartilhamento Público via QR Code (`QRCode.react`) e Exportação Markdown:**  
  `![Modal QR Code e Exportação](./Docs/prints/03-qrcode-export.png)`

---

## 6. Testes, Qualidade e Documentação

Toda a evolução do projeto está documentada na pasta `Docs/`:

- [`Docs/00-progresso.md`](./Docs/00-progresso.md) — Roadmap completo e histórico de todas as sessões de desenvolvimento
- [`Docs/01-requisitos.md`](./Docs/01-requisitos.md) — Requisitos Funcionais (RF), Não Funcionais (RNF) e Regras de Negócio (RN)
- [`Docs/02-arquitetura.md`](./Docs/02-arquitetura.md) — Diagrama de camadas (DDD + Clean Arch + MVC), modelo ER Drizzle e contratos REST
- [`Docs/03-api-keys-e-servicos-free.md`](./Docs/03-api-keys-e-servicos-free.md) — Guia passo a passo para obter todas as chaves 100% gratuitas
- [`Docs/04-diario-de-ia.md`](./Docs/04-diario-de-ia.md) — **Diário de IA** (melhor prompt, erros reais, correções e aprendizados — pronto para PDF)
