# DesenroscaIA — Requisitos Funcionais, Não Funcionais e Regras de Negócio

> **Versão:** 1.0  
> **Última atualização:** 2026-11-29  

---

## 1. Visão do Produto

O **DesenroscaIA** é uma aplicação web progressiva (PWA) full-stack onde estudantes, freelancers e membros de equipes pequenas colam demandas desorganizadas em texto livre e uma IA transforma esse texto em uma lista estruturada de tarefas classificadas por **urgência**, **esforço estimado**, **categoria**, **próximo passo acionável** e **justificativa objetiva** — com histórico autenticado, exportação em Markdown/JSON e compartilhamento rápido via link e **QR Code**.

---

## 2. Requisitos Funcionais (RF)

### 2.1 Autenticação e Conta do Usuário
- **RF01 — Cadastro de Usuário:** O sistema deve permitir que novos usuários criem uma conta informando nome, e-mail único e senha.
- **RF02 — Login com JWT:** O sistema deve autenticar usuários via e-mail e senha, retornando um token JWT para acesso às rotas protegidas.
- **RF03 — Consulta de Perfil e Sessão:** O sistema deve permitir consultar os dados básicos do usuário autenticado (`/auth/me`) e encerrar a sessão (logout no cliente).
- **RF04 — Isolamento de Dados por Conta:** Cada usuário autenticado deve visualizar, editar e excluir apenas suas próprias triagens e demandas.

### 2.2 Triagem de Demandas com IA
- **RF05 — Entrada de Texto Livre, Contexto e Ressalvas:** O sistema deve oferecer uma área de texto (até 15.000 caracteres) para o usuário colar demandas, sugestões, receitas ou ideias, acompanhada de:
  - Seletor de **Tipo/Contexto da anotação** (`Automático`, `TRABALHO`, `DIA A DIA`, `SERVIÇO`, `EVENTO`, `OUTROS`), onde o modo `Automático` infere o contexto por palavras-chave com fallback seguro para `OUTROS`.
  - Bloco opcional de **Ressalvas e direcionamento adicional** (`caveats`, até 2.000 caracteres) para orientar os critérios de prioridade da IA.
- **RF06 — Processamento via IA (Structured Output Adaptativo):** O backend deve enviar o texto ao provedor de IA (`Gemini gemini-3.8-flash` como principal, `Groq openai/gpt-oss-20b` como fallback opcional) com System Prompt estruturado para retornar JSON padronizado contendo `contextoInferido` e `demandas[]`:
  - `titulo` (máx. 65 caracteres)
  - `descricaoOriginal` (trecho correspondente)
  - `categoria`: `Estudo` | `Freela` | `Equipe` | `Pessoal`
  - `urgencia`: `Alta` | `Média` | `Baixa`
  - `esforco`: `P` (até 1h) | `M` (1h a 4h) | `G` (mais de 4h)
  - `proximoPasso` (ação prática e imediata)
  - `justificativa` (motivo objetivo em 1 frase)
  - `detalhes` (texto detalhado opcional: omitido em `TRABALHO`/`DIA A DIA`; completo com ingredientes, modo de preparo, roteiros ou escopo em `EVENTO`/`SERVIÇO`; adaptativo em `OUTROS`).
- **RF07 — Modo de Demonstração / Exemplo Pronto:** O sistema deve oferecer um botão *"Carregar exemplo"* e suporte a modo Demo/Mock offline para testar o fluxo completo mesmo sem chave de API externa configurada.
- **RF08 — Persistência do Histórico de Triagens:** Cada execução de triagem bem-sucedida deve ser salva no banco de dados PostgreSQL associada ao usuário autenticado, permitindo consulta posterior no histórico.

### 2.3 Gestão de Triagens e Demandas
- **RF09 — Listagem de Histórico de Triagens:** O usuário deve visualizar a lista de suas triagens salvas, com data de criação, resumo de quantidade de demandas e status de conclusão.
- **RF10 — Visualização Detalhada da Triagem:** Ao abrir uma triagem, o usuário deve ver os cards de demandas ordenados por prioridade padrão (`Alta` > `Média` > `Baixa`).
- **RF11 — Edição Inline de Demandas:** O usuário deve poder editar manualmente título, urgência, esforço, categoria, próximo passo e justificativa de qualquer demanda, persistindo no banco.
- **RF12 — Conclusão de Demandas:** O usuário deve poder marcar/desmarcar uma demanda como concluída (`concluida: boolean`).
- **RF13 — Adição Manual e Exclusão:** O usuário deve poder adicionar uma nova demanda manualmente dentro de uma triagem existente, excluir demandas individuais ou excluir uma triagem inteira.
- **RF14 — Filtros e Ordenação:** O usuário deve poder filtrar demandas por urgência (`Alta`, `Média`, `Baixa`), categoria (`Estudo`, `Freela`, `Equipe`, `Pessoal`), esforço (`P`, `M`, `G`) e status (`Pendentes`, `Concluídas`, `Todas`), além de reordenar.

### 2.4 Compartilhamento Público e QR Code
- **RF15 — Ativar/Revogar Compartilhamento Público:** O dono da triagem deve poder gerar um link público único somente-leitura (`shareToken`) para uma triagem específica e revogá-lo a qualquer momento.
- **RF16 — Geração de QR Code (`QRCode.react`):** Quando o compartilhamento estiver ativo, o frontend deve renderizar um QR Code correspondente à URL pública da triagem, com opção de copiar o link ou baixar/visualizar o QR Code para abrir no celular ou enviar a terceiros.
- **RF17 — Página Pública Somente-Leitura:** Qualquer pessoa com o link ou QR Code válido deve conseguir visualizar as demandas daquela triagem sem precisar de login, sem permissão de edição ou exclusão.

### 2.5 Exportação
- **RF18 — Exportação em Markdown:** O sistema deve gerar um checklist formatado em Markdown (`.md`) da triagem atual, permitindo copiar para a área de transferência ou fazer download do arquivo.
- **RF19 — Exportação em JSON:** O sistema deve permitir exportar a triagem estruturada em formato `.json`.

### 2.6 PWA e Experiência Offline
- **RF20 — Instalação como PWA:** A aplicação deve ser instalável em dispositivos móveis e desktop via `Vite PWA Plugin` (Web App Manifest + ícones + Service Worker).
- **RF21 — Consulta Offline:** Triagens já carregadas pelo usuário devem ficar disponíveis em cache para leitura mesmo sem conexão com a internet, exibindo indicador visual quando o app estiver offline.

---

## 3. Requisitos Não Funcionais (RNF)

### 3.1 Arquitetura e Manutenibilidade
- **RNF01 — DDD + Clean Architecture + MVC (Backend):** O backend em Node.js + TypeScript + Express.js deve isolar completamente a camada de Domínio (entidades, value objects, regras de negócio e interfaces de repositório/provedores) de frameworks externos (Express, Drizzle, SDKs de IA).
- **RNF02 — ORM Tipado (Drizzle):** Todo acesso ao banco PostgreSQL deve ser feito via Drizzle ORM na camada de Infraestrutura, com migrations versionadas.
- **RNF03 — Modularidade no Frontend:** O frontend em React + Vite + TypeScript deve usar **CSS Modules** para escopo isolado de estilos, **React Router** para navegação declarativa e **Lucide React** para iconografia consistente.
- **RNF04 — Tipagem Estrita:** Tanto backend quanto frontend devem utilizar TypeScript com `strict: true`, evitando `any` implícito.

### 3.2 Segurança e Privacidade
- **RNF05 — Proteção de Credenciais:** Chaves de API (`GEMINI_API_KEY`, `GROQ_API_KEY`, `DATABASE_URL`, `JWT_SECRET`) devem residir exclusivamente no backend via variáveis de ambiente (`.env`), nunca expostas no bundle do frontend nem commitadas no Git.
- **RNF06 — Hash Seguro de Senhas:** Senhas devem ser armazenadas exclusivamente com hash criptográfico forte (`bcrypt` ou `argon2`), nunca em texto plano.
- **RNF07 — Validação de Entradas:** Todas as requisições HTTP devem validar payload, parâmetros e tipos (ex.: via `zod`) antes de atingir os casos de uso.
- **RNF08 — Controle de Acesso em Rotas Públicas:** A rota pública de compartilhamento (`/api/public/triages/:shareToken`) deve expor apenas os dados da triagem compartilhada, nunca dados sensíveis do autor (como e-mail ou `passwordHash`).

### 3.3 Resiliência e Confiabilidade da IA
- **RNF09 — Sanitização Defensiva do JSON da IA:** O parser de resposta da IA deve remover cercas de Markdown (```` ```json ... ``` ````), normalizar acentos/variações (ex.: `"Media"` → `"Média"`) e validar estritamente o contrato de saída antes de persistir.
- **RNF10 — Estratégia de Fallback Automático:** Caso o provedor principal (Gemini) falhe por rate limit (HTTP 429), timeout ou indisponibilidade, o backend deve acionar automaticamente o provedor secundário (Groq), se configurado, ou retornar erro amigável sugerindo o modo Demo.
- **RNF11 — Feedback Claro de Estados:** A interface deve exibir estados claros de carregamento (*loading*), vazio (*empty state*), erro tratável e modo offline.

### 3.4 Desempenho, Usabilidade e Custo
- **RNF12 — Custo Zero (100% Free Tier):** Toda a stack (banco Neon, API Gemini, API Groq e execução local/deploy) deve operar exclusivamente em planos gratuitos sem exigência de cartão de crédito.
- **RNF13 — Responsividade Mobile-First:** A interface deve funcionar bem em telas de celular (especialmente ao abrir via QR Code ou PWA) e desktop.
- **RNF14 — Acessibilidade Básica:** Botões com rótulos claros, contraste legível, navegação por teclado e atributos ARIA em modais e filtros.

---

## 4. Regras de Negócio (RN)

- **RN01 — Precedência de Priorização:** (1) Ressalvas e direcionamento adicional informados pelo usuário têm precedência máxima; (2) Prazos próximos, bloqueios de terceiros ou impacto crítico recebem `Alta`; (3) Em textos abstratos sem ressalvas nem prazos, priorizar por semelhança estrutural, recorrência e sinergia entre as opções (nunca marcando tudo como `Baixa`).
- **RN02 — Convenção de Esforço:** `P` = até 1h ou execução simples; `M` = 1h a 4h ou complexidade moderada; `G` = acima de 4h ou execução trabalhosa.
- **RN03 — Profundidade Adaptativa por Contexto:** `TRABALHO` e `DIA A DIA` mantêm cards diretos e objetivos; `EVENTO` e `SERVIÇO` preservam instruções completas no campo expansível `detalhes`; `OUTROS` adapta-se à riqueza do texto original.
- **RN04 — Limite de Texto de Entrada:** O texto de entrada aceita entre 10 e 15.000 caracteres; as ressalvas aceitam até 2.000 caracteres.
- **RN05 — Revogação de Compartilhamento:** Ao revogar o compartilhamento de uma triagem, o `shareToken` anterior é invalidado imediatamente (retornando HTTP 404 para quem tentar acessar o link/QR Code antigo).
