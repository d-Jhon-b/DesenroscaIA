# DesenroscaIA — Triagem e Priorização de Demandas com IA

> **Status:** Em desenvolvimento — Monorepo Full-Stack (PWA + API REST)  
> **Custo de Infraestrutura / APIs:** 100% Free Tier  
> **Documentação viva:** Veja a pasta [`Docs/`](./Docs/00-progresso.md)

---

## 1. Sobre o Projeto

O **DesenroscaIA** é uma aplicação web progressiva (PWA) onde estudantes, freelancers e membros de equipes pequenas colam demandas soltas em texto livre e uma IA transforma esse texto em uma lista estruturada e priorizada por:

- **Urgência:** `Alta`, `Média`, `Baixa`
- **Esforço estimado:** `P` (até 1h), `M` (1h a 4h), `G` (mais de 4h)
- **Categoria:** `Estudo`, `Freela`, `Equipe`, `Pessoal`
- **Próximo passo imediato e concreto** + **Justificativa objetiva** (1 frase)

### Principais Funcionalidades
- Cadastro e login com **JWT** (conta privada com histórico de triagens no PostgreSQL).
- Triagem com IA usando **Google Gemini API** (principal) + **Groq API** (fallback opcional) + **Modo Demo/Exemplo pronto** offline.
- Edição inline, conclusão de demandas, adição/exclusão e filtros por urgência, esforço, categoria e status.
- **Compartilhamento público somente-leitura via Link e QR Code (`QRCode.react`)**, com opção de ativar ou revogar a qualquer momento.
- Exportação em **Markdown (`.md`)** e **JSON (`.json`)**.
- **PWA instalável** (`Vite PWA Plugin`) com cache offline para consulta de triagens.

---

## 2. Stack e Arquitetura

### Backend (`backend/`)
- **Runtime & Framework:** Node.js + TypeScript + Express.js
- **Banco de Dados & ORM:** PostgreSQL (Neon Free Tier) + Drizzle ORM
- **Padrões Arquiteturais:**
  - **DDD (Domain-Driven Design):** Entidades (`User`, `Triage`, `Demand`), Value Objects (`Urgency`, `Effort`, `Category`, `Email`) e contratos de repositório.
  - **Clean Architecture:** Isolamento total do domínio; Casos de Uso dependem apenas de interfaces/portas (IA, banco, segurança).
  - **MVC (Model-View-Controller):** Controllers, Presenters, Middlewares e Routes na borda HTTP.

### Frontend (`frontend/`)
- React + Vite + TypeScript
- React Router
- Vite PWA Plugin
- `QRCode.react`
- Lucide React
- CSS Modules

---

## 3. Documentação do Projeto (`Docs/`)

Todo o planejamento, requisitos, arquitetura, guia de chaves e progresso contínuo ficam registrados em:

- [`Docs/00-progresso.md`](./Docs/00-progresso.md) — Roadmap e log de progresso
- [`Docs/01-requisitos.md`](./Docs/01-requisitos.md) — Requisitos Funcionais, Não Funcionais e Regras de Negócio
- [`Docs/02-arquitetura.md`](./Docs/02-arquitetura.md) — Arquitetura DDD + Clean Arch + MVC, esquema Drizzle e rotas
- [`Docs/03-api-keys-e-servicos-free.md`](./Docs/03-api-keys-e-servicos-free.md) — Passo a passo para obter todas as API Keys 100% free

---

## 4. Como Rodar Localmente

```bash
# 1. Instale as dependências do monorepo (raiz, backend e frontend)
npm install

# 2. Configure as variáveis de ambiente do backend (veja Docs/03-api-keys-e-servicos-free.md)
cp backend/.env.example backend/.env

# 3. Aplique o schema no banco PostgreSQL (Neon)
npm run db:push

# 4. Inicie o backend (porta 3333)
npm run dev:backend

# 5. Em outro terminal, inicie o frontend (porta 5173)
npm run dev:frontend
```
