# DesenroscaIA — Plano de Orientação e Configuração (v2.4)

> **Versão:** 2.4  
> **Data:** 2026-12-10  
> **Branch:** `feat/interactive-views-brevo-and-3tier-ai`  
> **Objetivo:** Orientar a configuração de ambiente (local e Vercel), a política de consumo de IA em 3 frentes, a mensageria Brevo e o roteiro de testes das novas telas interativas.

---

## 1. Visão Geral das Entregas por Etapa

### Etapa 1 — Backend (Concluída e validada com 41/41 testes Vitest)
- **IA em 3 Frentes com Circuit Breaker independente:**
  1. `gemini-fast` (`GEMINI_FAST_MODEL`, padrão `gemini-4-hydrogen`) — menor latência na 1ª fila.
  2. `gemini` (`GEMINI_MODEL`, padrão `gemini-3.8-flash`) — 2ª fila.
  3. `groq` (`GROQ_MODEL`, padrão `openai/gpt-oss-20b`) — 3ª fila / fallback.
- **Política de Consumo Diário (`AI_DAILY_LIMIT_PER_USER=3`):**
  - Contagem persistida no Neon PostgreSQL (fuso `America/Sao_Paulo`) apenas para chamadas de IA real (`mock`/`demo` são ilimitados).
  - Ao atingir `3/3` no dia, a API retorna **HTTP 429** (`DAILY_AI_QUOTA_EXCEEDED`).
  - Endpoint dedicado: `GET /api/triages/ai-quota` (e `aiQuota` incluído em `GET /api/triages/dashboard/overview`).
- **Mensageria Transacional com Brevo (`BrevoEmailService`):**
  - **Gatilho 1 (Automático):** ao criar triagem, envia resumo priorizado em HTML se o usuário ativou *"Alertas de prazo por e-mail"* no Perfil (não-bloqueante em caso de falha).
  - **Gatilho 2 (Sob demanda):** `POST /api/triages/notifications/send-summary` (JWT) envia resumo imediato para o e-mail do usuário autenticado.
  - **Gatilho 3 (Cron diário):** `GET` / `POST /api/cron/deadline-alerts` protegido por `CRON_SECRET` envia alertas apenas para usuários com notificações ativas que tenham tarefas vencidas ou vencendo em 48h.
- **Dashboard Overview enriquecido:** `GET /api/triages/dashboard/overview` retorna `demands` completas (`isOverdue`, `isDueSoon`, `urgencia`, `esforco`, `concluida`, `triageTitle`) para filtragem instantânea pelos KPIs.

### Etapa 2 — Frontend Interativo (Concluída e validada)
- **Painel (`HomeDashboardPage`):** 4 KPI cards clicáveis (`Pendentes`, `Urgência Alta`, `Vencidas / 48h`, `Concluídas`) com destaque em **paleta invertida** (card ativo vai para branco natural no modo escuro e preto carbono no modo claro) + lista filtrada interativa logo abaixo com conclusão em 1 clique e recálculo imediato dos contadores.
- **Triagem (`TriageDetailPage`):** alternância entre **3 visualizações**:
  1. **Lista** (cards detalhados com edição inline).
  2. **Plano Cartesiano / Kanban Adaptativo:** no **desktop**, 4 colunas Kanban lado a lado (estilo GitHub Projects: `Fazer Agora`, `Planejar / Quebrar`, `Ganhos Rápidos`, `Quando Sobrar`) com drag-and-drop fluido e scroll independente por coluna; no **mobile**, matriz **2×2 Liquid Glass** ajustada para ~90% da tela com até 2 itens compactos por bloco + botão **`Mais (+N)`** (e cabeçalho clicável) abrindo um **Modal Liquid Glass** com lista completa e pílulas rápidas para mover tarefas entre quadrantes.
  3. **Orçamento de Esforço (Treemap proporcional):** blocos proporcionais ao peso (`G = 3x`, `M = 2x`, `P = 1x`), cor/borda por urgência, barra de progresso do esforço concluído e checkbox direto no bloco.
- **Nova Triagem (`NewTriagePage`) & Tickets em Segundo Plano (`TriageJobContext`):** badge dinâmico `IA hoje: X/3` alinhado no cabeçalho, 5 modos de IA (`Automático`, `Hydrogen`, `Flash`, `Groq`, `Demo`), contextos simplificados (sem `Serviço`), modo mobile enxuto com modal de ajuda `(?)` e sistema de **tickets não-bloqueantes** (`#TK-...`) permitindo minimizar o modal da Paimon e navegar livremente enquanto um card temporário animado (*"Em construção..."*, *"Gerando cards..."*) acompanha o pedido no Dashboard e no Histórico (clicável para reabrir a animação).
- **Perfil (`ProfilePage`):** botão **"Enviar resumo de prazos agora"** integrado ao Brevo.

---

## 2. Passo a Passo de Configuração no `.env` e na Vercel

### 2.1 Variáveis do Backend (`backend/.env` e Environment Variables da Vercel)

```env
# IA em 3 frentes (Google AI Studio + Groq — 100% Free Tier)
GEMINI_API_KEY="sua-chave-google-ai-studio"
GEMINI_FAST_MODEL="gemini-4-hydrogen"
GEMINI_MODEL="gemini-3.8-flash"
GROQ_API_KEY="sua-chave-groq"
GROQ_MODEL="openai/gpt-oss-20b"
AI_PRIMARY_PROVIDER="gemini"
AI_DAILY_LIMIT_PER_USER=3

# Mensageria Brevo (Free Tier: 300 e-mails/dia)
PRIVATE_API_BREVO_KEY="xkeysib-sua-chave-api-v3-do-brevo"
BREVO_SENDER_EMAIL="seu-email-remetente-verificado@dominio.com"
BREVO_SENDER_NAME="DesenroscaIA"
APP_PUBLIC_URL="https://desenroscaia.vercel.app"

# Segredo do Cron diário (/api/cron/deadline-alerts)
CRON_SECRET="gere-um-segredo-forte-aleatorio"
```

### 2.2 Como configurar o Brevo em 3 minutos (100% Grátis)
1. Crie uma conta gratuita em https://www.brevo.com/ (plano Free inclui **300 e-mails transacionais/dia**).
2. No painel do Brevo, acesse **Senders, Domains & Dedicated IPs → Senders** e confirme o e-mail que será usado em `BREVO_SENDER_EMAIL` (pode ser seu próprio Gmail verificado no Brevo).
3. Acesse **SMTP & API → API Keys → Generate a new API key** (chave `xkeysib-...`) e cole em `PRIVATE_API_BREVO_KEY` no `backend/.env` e nas Environment Variables do serviço `anunciaaiapi` na Vercel.
4. *(Opcional — Cron diário automático)*: gere um `CRON_SECRET` (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) e configure um agendamento diário (Vercel Cron ou GitHub Actions `schedule`) chamando:
   ```bash
   curl -X POST "https://desenroscaia.vercel.app/api/cron/deadline-alerts" \
     -H "Authorization: Bearer SEU_CRON_SECRET"
   ```

### 2.3 Conferência do ID do Modelo Rápido no Google AI Studio
- O código usa `GEMINI_FAST_MODEL="gemini-4-hydrogen"` como padrão.
- Caso o Google AI Studio exponha um sufixo específico (ex.: `-preview` ou `-lite`) na sua conta, basta atualizar `GEMINI_FAST_MODEL` na Vercel sem alterar o código. Se o modelo da 1ª fila falhar com `404` ou `429`, o Circuit Breaker abre automaticamente por 15 minutos e o sistema cai imediatamente para `GEMINI_MODEL` (`gemini-3.8-flash`) e depois para `GROQ_MODEL`.

---

## 3. Roteiro de Validação Prática (Checklist de Testes)

1. **Testar KPIs Interativos no Painel (`/dashboard`):**
   - Clique em **Pendentes**, **Urgência Alta**, **Vencidas / 48h** e **Concluídas**.
   - Confirme que o card ativo inverte a paleta (branco no modo escuro; preto carbono no modo claro) e que a lista filtrada abre logo abaixo.
   - Marque uma tarefa como concluída direto no painel e confirme que os números dos KPIs atualizam na hora.
2. **Testar as 3 Visualizações na Triagem (`/triages/:id`):**
   - Alterne entre **Lista**, **Plano Cartesiano** e **Orçamento de Esforço**.
   - No **Plano Cartesiano**, marque uma tarefa como concluída e arraste (ou use o menu de mover quadrante no mobile) para outro quadrante; recarregue a página e confirme que a nova urgência/esforço foi salva no banco.
   - No **Orçamento de Esforço**, confirme que blocos `G` ocupam mais área que `M` e `P`, com cores de urgência e barra de progresso atualizando ao marcar conclusão.
3. **Testar Política de 3 Usos/Dia + 3 Frentes (`/new`):**
   - Confira o badge `IA hoje: X/3`.
   - Realize triagens reais até `3/3` e verifique que a 4ª tentativa real é bloqueada de forma amigável enquanto o **Modo Demo** continua funcionando normalmente.
4. **Testar E-mails via Brevo (`/profile` e `/new`):**
   - Ative *"Alertas de prazo por e-mail"* no Perfil e clique em **"Enviar resumo de prazos agora"**.
   - Crie uma nova triagem e verifique o recebimento do e-mail HTML com o resumo priorizado na caixa de entrada.
