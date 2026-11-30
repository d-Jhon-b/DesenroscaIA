# DesenroscaIA — Guia de Deploy 100% Free (Vercel) e Containers (Docker)

> **Última atualização:** 2026-11-29  

---

## 1. Deploy 100% Gratuito na Vercel (Frontend PWA + Backend Serverless)

O projeto já está configurado com `vercel.json` e `api/index.ts` para rodar **Frontend PWA + API Express no mesmo domínio** (zero dor de cabeça com CORS e sem *cold sleep* de 50 segundos).

### Passo a passo:
1. Acesse **https://vercel.com/** e faça login com sua conta **GitHub**.
2. Clique em **"Add New... → Project"** e importe o repositório `d-Jhon-b/DesenroscaIA`.
3. Mantenha o **Root Directory** na raiz (`.`) — o `vercel.json` já define `buildCommand`, `outputDirectory` (`frontend/dist`) e as rotas `/api/*`.
4. Em **Environment Variables**, cadastre as mesmas variáveis do `backend/.env`:
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = *(sua connection string do Neon PostgreSQL)*
   - `JWT_SECRET` = *(sua chave secreta de 64 caracteres)*
   - `JWT_EXPIRES_IN` = `7d`
   - `GEMINI_API_KEY` = *(sua chave do Google AI Studio)*
   - `GEMINI_MODEL` = `gemini-3.8-flash`
   - `GROQ_API_KEY` = *(sua chave da Groq — fallback opcional)*
   - `GROQ_MODEL` = `openai/gpt-oss-20b`
   - `CORS_ORIGIN` = `https://<seu-dominio>.vercel.app`
5. Clique em **Deploy**. Ao concluir, seu PWA já estará acessível em HTTPS (requisito para instalação PWA no celular e leitura de QR Code!).

---

## 2. Portabilidade com Docker (Local ou Cloud Run / VPS / AWS)

Embora a Vercel execute Serverless Functions (e não containers), o repositório inclui **Dockerfiles multi-stage** (`backend/Dockerfile`, `frontend/Dockerfile` + Nginx proxy) e `docker-compose.yml` para padronização local e migração futura para qualquer nuvem de containers:

```powershell
# Certifique-se de ter backend/.env preenchido e Docker Desktop ativo
docker compose up --build
```

- **Frontend PWA (Nginx + proxy `/api`):** http://localhost:8080
- **Backend API (direto):** http://localhost:3333/api/health

---

## 3. GitHub Actions CI (`.github/workflows/ci.yml`)

A cada `push` ou `pull_request` na branch `main`, o pipeline automatizado valida:
1. Segurança: bloqueia o build se qualquer arquivo `.env` real estiver rastreado no Git.
2. `npm run lint` (ESLint 9 em todo o monorepo).
3. `npm run typecheck` (TypeScript `strict` no backend e frontend).
4. `npm test` (25 testes unitários DDD/Application/AI com Vitest).
5. `npm run build` (build do backend + build do frontend PWA com Service Worker).
