# DesenroscaIA — Guia de API Keys e Serviços 100% Gratuitos

> **Objetivo:** Configurar todo o ambiente do **DesenroscaIA** gastando **R$ 0,00** (sem necessidade de cadastrar cartão de crédito).  
> **Última atualização:** 2026-11-29

---

## Resumo das Variáveis de Ambiente (`backend/.env`)

```env
# Servidor
PORT=3333
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

# Banco de Dados (Neon PostgreSQL - Free Tier)
DATABASE_URL="postgresql://USUARIO:SENHA@ENDPOINT.neon.tech/neondb?sslmode=require"

# Autenticação JWT (gerado localmente)
JWT_SECRET="cole-aqui-uma-string-aleatoria-de-64-caracteres"
JWT_EXPIRES_IN="7d"

# IA Principal (Google Gemini API - Free Tier)
GEMINI_API_KEY="AIza..."
GEMINI_MODEL="gemini-2.5-flash"

# IA Fallback Opcional (Groq API - Free Tier)
GROQ_API_KEY="gsk_..."
GROQ_MODEL="llama-3.3-70b-versatile"
```

> **Atenção:** Nunca commite o arquivo `.env` no Git. Apenas o `.env.example` (com valores fictícios) deve ir para o repositório.

---

## 1. Google Gemini API Key (Provedor de IA Principal — 100% Free)

O **Google AI Studio** oferece um plano gratuito excelente para desenvolvimento e MVPs com os modelos Gemini Flash, sem exigir cartão de crédito.

### Passo a passo para obter:
1. Acesse o Google AI Studio: **https://aistudio.google.com/**
2. Faça login com sua conta Google pessoal.
3. No menu lateral esquerdo, clique em **"Get API key"** (ou acesse diretamente **https://aistudio.google.com/apikey**).
4. Clique no botão **"Create API key"**.
5. Escolha um projeto existente ou selecione **"Create API key in new project"**.
6. Copie a chave gerada (ela começa com `AIza...`).
7. Cole em `GEMINI_API_KEY` no arquivo `backend/.env`.

### Observações sobre o Free Tier:
- Limites generosos de requisições por minuto (RPM) e tokens por dia (TPD) para o `gemini-2.5-flash` / `gemini-2.0-flash`.
- Ideal para JSON estruturado (`responseMimeType: "application/json"`).
- **Cuidado de privacidade no Free Tier:** No plano gratuito do AI Studio, prompts podem ser usados pela Google para melhoria dos modelos — evite enviar dados sensíveis/sigilosos reais durante testes.

---

## 2. Groq API Key (Provedor de IA Fallback — 100% Free, Opcional)

A **GroqCloud** fornece inferência ultrarrápida para modelos open-weight (como Llama 3.3 70B) com plano gratuito sem cartão de crédito. Se o Gemini sofrer limitação de taxa (HTTP 429) ou instabilidade, nosso `FallbackAiProvider` aciona o Groq automaticamente.

### Passo a passo para obter:
1. Acesse o Console da Groq: **https://console.groq.com/**
2. Crie uma conta gratuita (pode entrar com Google ou GitHub).
3. No menu lateral esquerdo, clique em **"API Keys"** (ou acesse **https://console.groq.com/keys**).
4. Clique em **"Create API Key"**.
5. Dê um nome descritivo (ex.: `desenrosca-ia-dev`) e clique em **"Submit"**.
6. **Copie a chave imediatamente** (ela começa com `gsk_...` e não é exibida novamente depois de fechar o modal).
7. Cole em `GROQ_API_KEY` no arquivo `backend/.env`.

### Observações sobre o Free Tier:
- Compatível com formato de API OpenAI / SDK oficial `groq-sdk`.
- Se você não configurar `GROQ_API_KEY`, o sistema funcionará normalmente usando apenas Gemini + Modo Demo offline.

---

## 3. Neon PostgreSQL (`DATABASE_URL` — 100% Free)

O **Neon** oferece PostgreSQL serverless gratuito sem exigir cartão de crédito, com integração nativa excelente para **Drizzle ORM**.

### Passo a passo para obter:
1. Acesse: **https://neon.tech/**
2. Clique em **"Sign Up"** e entre com GitHub ou Google.
3. Crie um novo projeto:
   - **Project name:** `desenrosca-ia`
   - **Postgres version:** padrão (16 ou 17)
   - **Region:** escolha a mais próxima (ex.: `AWS South America (São Paulo)` ou `US East`).
4. Após a criação, na tela inicial do projeto (*Dashboard*), clique em **"Connect"**.
5. Copie a **Connection String** (garanta que a opção *Pooled connection* ou padrão com `?sslmode=require` esteja selecionada). Ela terá o formato:
   ```text
   postgresql://<usuario>:<senha>@<host>.neon.tech/<banco>?sslmode=require
   ```
6. Cole esse valor em `DATABASE_URL` no arquivo `backend/.env`.

---

## 4. `JWT_SECRET` (Gerado Localmente — 100% Free)

O segredo de assinatura dos tokens JWT não precisa de nenhum serviço externo. Você gera localmente uma chave criptográfica aleatória executando no PowerShell (com Node.js instalado):

```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Copie o resultado gerado e cole em `JWT_SECRET` no arquivo `backend/.env`.

---

## 5. Checklist de Segurança antes do Primeiro Commit

- [ ] Arquivo `.gitignore` na raiz inclui `.env` e `**/.env`.
- [ ] Apenas `.env.example` (sem chaves reais) é rastreado pelo Git.
- [ ] Nenhuma chave de IA (`GEMINI_API_KEY`, `GROQ_API_KEY`) está presente em arquivos do `frontend/`.
- [ ] Em caso de vazamento acidental de alguma chave, revogue imediatamente no painel do respectivo serviço (AI Studio / Groq / Neon) e gere uma nova.
