# DesenroscaIA — Guia de Deploy 100% Free (Vercel Multi-Services) e Containers (Docker)

> **Última atualização:** 2026-11-29  

---

## 1. Deploy 100% Gratuito na Vercel (Vercel Services: `anunciaaiapi` + `anunciaaiinterface`)

O projeto está configurado com `vercel.json` no modelo **Vercel Services** (monorepo com múltiplos serviços sob o mesmo domínio e roteamento interno):

- **`anunciaaiapi`** (`root: "backend"`, `framework: "express"`, `entrypoint: "src/index.ts"`): serviço **interno por padrão**, exposto publicamente apenas para rotas sob `/api/(.*)`.
- **`anunciaaiinterface`** (`root: "frontend"`, `framework: "vite"`): serviço público (`/(.*)`) que serve o PWA React e recebe o binding de serviço `PUBLIC_BACKEND_URL` apontando para `anunciaaiapi`.

### Passo a passo:
1. Acesse **https://vercel.com/** e faça login com sua conta **GitHub**.
2. Clique em **"Add New... → Project"** e importe o repositório `d-Jhon-b/DesenroscaIA`.
3. Mantenha o **Root Directory** na raiz (`.`) — a Vercel detectará automaticamente os serviços `anunciaaiapi` e `anunciaaiinterface` declarados no `vercel.json`.
4. Em **Environment Variables**, cadastre as variáveis do backend (não defina `PUBLIC_BACKEND_URL` manualmente, pois a Vercel injeta essa variável via binding):
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = *(sua connection string do Neon PostgreSQL)*
   - `JWT_SECRET` = *(sua chave secreta exclusiva de 64 caracteres — obrigatória em produção)*
   - `JWT_EXPIRES_IN` = `7d`
   - `GEMINI_API_KEY` = *(sua chave do Google AI Studio)*
   - `GEMINI_MODEL` = `gemini-3.8-flash`
   - `GROQ_API_KEY` = *(sua chave da Groq — fallback opcional)*
   - `GROQ_MODEL` = `openai/gpt-oss-20b`
   - `AI_PRIMARY_PROVIDER` = `gemini` *(ou `groq`)*
   - `FIREBASE_PROJECT_ID` = *(seu Project ID do Firebase Console — usado pelo backend para validar tokens Google via RS256)*
   - `VITE_FIREBASE_API_KEY` = *(API Key do Web App no Firebase Console)*
   - `VITE_FIREBASE_AUTH_DOMAIN` = *(`<seu-projeto>.firebaseapp.com`)*
   - `VITE_FIREBASE_PROJECT_ID` = *(mesmo Project ID do Firebase)*
   - `VITE_FIREBASE_STORAGE_BUCKET` = *(opcional — do config do Firebase)*
   - `VITE_FIREBASE_MESSAGING_SENDER_ID` = *(opcional — do config do Firebase)*
   - `VITE_FIREBASE_APP_ID` = *(App ID do Web App no Firebase Console)*
   - `CORS_ORIGIN` = `https://<seu-dominio>.vercel.app` *(além disso, `VERCEL_URL` e `VERCEL_PROJECT_PRODUCTION_URL` são autorizados automaticamente)*
5. No **Firebase Console → Authentication → Settings → Authorized domains**, adicione `localhost` (para testes locais) e `desenroscaia.vercel.app` (seu domínio de produção na Vercel, sem `https://`).
6. Clique em **Deploy**.

---

## 2. Portabilidade com Docker (Local ou Cloud Run / VPS / AWS)

O repositório inclui **Dockerfiles multi-stage** (`backend/Dockerfile`, `frontend/Dockerfile` + Nginx proxy) e `docker-compose.yml`:

```powershell
# Certifique-se de ter backend/.env preenchido e Docker Desktop ativo
docker compose up --build
```

- **Frontend PWA (Nginx + proxy `/api`):** http://localhost:8080
- **Backend API (direto):** http://localhost:3333/api/health

---

## 3. Camadas de Segurança Aplicadas

1. **Isolamento de Serviços e CORS Estrito (`app.ts`):**
   - Bloqueia origens externas não listadas em `CORS_ORIGIN` (ou nos domínios oficiais da Vercel `VERCEL_URL` / `VERCEL_PROJECT_PRODUCTION_URL`) com erro `403 CORS_ORIGIN_FORBIDDEN`.
   - Rejeita curingas (`*`) quando `credentials: true` está ativo.
2. **Rate Limiting em Três Níveis (`rateLimiter.ts`):**
   - **Global:** máx. 120 requisições/minuto por IP.
   - **Autenticação (`/api/auth/*`):** máx. 25 requisições a cada 15 minutos por IP (proteção contra *brute-force* e *credential stuffing*).
   - **Triagem com IA (`POST /api/triages`):** máx. 15 gerações/minuto por IP (proteção de cota da API Gemini/Groq).
3. **Blindagem de Headers e Payload (`helmet` + `express.json`):**
   - `helmet` com `crossOriginResourcePolicy: same-origin` e `referrerPolicy: strict-origin-when-cross-origin`.
   - `x-powered-by` desabilitado e limite estrito de JSON reduzido para `256kb`.
4. **Segurança de JWT e Segredos (`env.ts` + `JwtTokenService.ts`):**
   - Algoritmo fixado explicitamente em `HS256` na assinatura e verificação (previne *algorithm confusion attacks*).
   - Bloqueio automático de inicialização (`boot fail-fast`) caso `NODE_ENV=production` esteja usando o `JWT_SECRET` padrão de desenvolvimento.
5. **Sanitização de Healthcheck (`/api/health`):**
   - Em `production`, oculta metadados internos sobre quais provedores/chaves estão configurados.
