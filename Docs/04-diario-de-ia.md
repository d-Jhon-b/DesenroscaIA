# DesenroscaIA — Diário de IA (Relatório de 1 Página)

> **Projeto:** DesenroscaIA — Triagem e Priorização Adaptativa com IA  
> **Versão editável para PDF (Word):** [`Docs/Diario-de-IA-DesenroscaIA.docx`](./Diario-de-IA-DesenroscaIA.docx)  
> **Stack:** Node.js + TypeScript + Express + Drizzle ORM (Neon PostgreSQL) | React + Vite + PWA + QRCode.react + CSS Modules  
> **Provedores de IA (100% Free Tier):** Google Gemini (`gemini-3.8-flash`) + Groq (`openai/gpt-oss-20b`) + Mock Demo offline

---

## 1. Como Trabalhei com a IA Durante o Projeto
- **IAs utilizadas:** Assistente de código Antigravity (planejamento arquitetural, geração incremental por branches, testes e auditoria de segurança) + Google Gemini (`gemini-3.8-flash`) e Groq (`openai/gpt-oss-20b`) integrados na API do produto.
- **Fluxo de trabalho e validação:** Estruturei o projeto em fatias pequenas usando Feature Branches e Conventional Commits (DDD + Clean Architecture + MVC no backend e PWA React/Vite no frontend). A cada entrega validei com ESLint, TypeScript `strict`, testes unitários (Vitest) e testes manuais reais no navegador e em produção na Vercel, ajustando prompt e arquitetura sempre que o comportamento real divergia do esperado.

---

## 2. Meu Melhor Prompt (Exatamente Como Escrevi)
> *"Antes de prosseguir, vamos gerar outra feature aplicando os parâmetros: TRABALHO, DIA A DIA, SERVIÇO, EVENTO e OUTROS. Vamos colocar um campo adicional onde o usuário define desde a primeira instância qual tipo de anotação está fazendo para direcionar o conteúdo; se não for informado, a resposta deve inferir por palavras-chave, e caso não haja indício, classificar em OUTROS. Em algumas categorias devemos colocar mais texto, dado que na receita de bolo dos funcionários as instruções e receitas deveriam estar nos cards, mas em ambiente de trabalho podemos ser diretos como está agora. /grill-me"*

**Por que funcionou tão bem:**
- **Contexto real:** comparou diretamente o teste das receitas de bolo com tarefas corporativas.
- **Objetivo claro:** calibrar a densidade de texto conforme o tipo da anotação.
- **Regras de fallback:** inferir por palavras-chave ou cair em `OUTROS`.
- **Formato de alinhamento:** o `/grill-me` garantiu o alinhamento das decisões antes de alterar o código, originando o Value Object `TriageContext` e o campo expansível `detalhes`.

---

## 3. Erro Real da IA, Como Percebi e Como Corrigi
- **O que aconteceu:**
  1. No teste real com uma lista de **7 receitas de bolos** dos funcionários, a primeira versão do prompt classificou todas como `Urgência: Baixa` e resumiu demais os cards, perdendo ingredientes e modo de preparo.
  2. Ao ampliar o campo `detalhes`, a API da Groq começou a falhar com `400 (json_validate_failed)` porque o JSON ultrapassava o limite padrão de `2048` *output tokens* e era truncado — e, quando um provedor falhava (ex.: Gemini `404`/cota), o fallback batia no segundo provedor em toda requisição, consumindo cota em dobro.
- **Como percebi:** Testando o app com entradas fora da área de TI (receitas) e inspecionando os logs de requisições do painel da Groq (`OUTPUT TOKENS: 2048`) e da Vercel.
- **Como corrigi:**
  1. Evoluí o `TRIAGE_SYSTEM_PROMPT` com hierarquia de priorização (*Ressalvas > Prazos > Sinergia estrutural*) e detalhamento adaptativo (`detalhes`).
  2. Aumentei `max_tokens` para `8192` com retry resiliente e validação em Zod.
  3. Implementei **Circuit Breaker (15 min) + Fail-Fast + Seleção de Provedor** e defesa em **3 camadas contra Prompt Injection e fora de escopo** (bloqueando pedidos de credenciais e perguntas triviais como `"quanto é 1+1"` com custo zero de tokens).

---

## 4. Reflexão — O Que Aprendi e O Que Faria Diferente
- **O que faria diferente:** Testaria a IA desde o início com entradas diversas e adversariais (textos abstratos sem prazo, prompts longos e tentativas de Prompt Injection) antes de fechar o contrato JSON, já prevendo limites de tokens, Circuit Breaker e deploy multi-serviços na Vercel desde a primeira arquitetura.
- **O que aprendi sobre trabalhar com IA:** A IA acelera muito a execução, mas não substitui pensamento crítico nem engenharia de software. Dar contexto preciso, revisar cada branch antes do merge, blindar o sistema com validações determinísticas (Zod, CORS estrito, Rate Limiting e guardrails anti-injeção) e testar em produção real é o que transforma um protótipo em uma aplicação confiável e segura.
