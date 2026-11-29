# TriagemIA — Triagem e Priorização de Demandas com IA

> **Status da v1:** Em desenvolvimento (MVP focado em execução rápida, clareza e confiabilidade).  
> **Repositório sugerido:** `triagem-ia`

---

## Sumário

1. [Proposta do Projeto (Os 7 Passos)](#1-proposta-do-projeto-os-7-passos)
2. [Visão Geral e Fluxo de Uso](#2-visão-geral-e-fluxo-de-uso)
3. [Exemplo Prático (Entrada → Saída da IA)](#3-exemplo-prático-entrada--saída-da-ia)
4. [Arquitetura e Stack Recomendada](#4-arquitetura-e-stack-recomendada)
5. [Modelo de Dados (Contrato)](#5-modelo-de-dados-contrato)
6. [Engenharia de Prompt e Resiliência da IA](#6-engenharia-de-prompt-e-resiliência-da-ia)
7. [Guia Prático de Implementação (Commits Pequenos)](#7-guia-prático-de-implementação-commits-pequenos)
8. [Decisões Técnicas](#8-decisões-técnicas)
9. [Critérios de Teste e Validação (Passo 5)](#9-critérios-de-teste-e-validação-passo-5)
10. [Roteiro para o Diário de IA (Passo 6)](#10-roteiro-para-o-diário-de-ia-passo-6)
11. [Como Rodar o Projeto Localmente](#11-como-rodar-o-projeto-localmente)

---

## 1. Proposta do Projeto (Os 7 Passos)

### 1.1 Problema
Estudantes, freelancers e equipes pequenas recebem demandas soltas e misturadas por vários canais (mensagens de chat, anotações de aula, pedidos de clientes, tarefas de grupo) e perdem tempo decidindo o que fazer primeiro, quanto tempo vai levar e qual é a primeira ação prática para destravar cada item.

### 1.2 Para quem
* **Estudantes universitários:** que acumulam leituras, listas, trabalhos em grupo e provas com prazos diferentes.
* **Desenvolvedores freelancers:** que recebem pedidos informais de clientes e precisam separar urgência real de ruído.
* **Membros de equipes pequenas:** que precisam transformar mensagens soltas em próximos passos claros.

### 1.3 Solução em uma frase
O **TriagemIA** é uma aplicação web simples onde o usuário cola demandas em texto livre e uma IA organiza cada item por urgência, esforço estimado, categoria e próximo passo acionável.

### 1.4 O que a 1ª versão faz
* Recebe um bloco de texto com uma ou várias demandas soltas e separa os itens automaticamente.
* Classifica cada demanda por:
  * **Urgência:** `Alta`, `Média`, `Baixa`
  * **Esforço estimado:** `P` (até 1h), `M` (1h a 4h), `G` (mais de 4h)
  * **Categoria:** `Estudo`, `Freela`, `Equipe`, `Pessoal`
* Gera um **próximo passo imediato e concreto** e uma **justificativa objetiva** (1 frase) para a prioridade atribuída.
* Permite **editar campos** manualmente, **marcar como concluída**, **filtrar/ordenar por urgência** e **exportar a lista em Markdown** (ou JSON).
* Inclui **modo de demonstração / exemplo pronto** para testar o fluxo sem depender de digitar um texto do zero ou configurar chave na hora.

### 1.5 Como vai usar a IA
Utiliza um modelo de linguagem (LLM) via API com instrução de sistema estruturada para interpretar texto não estruturado e retornar um JSON padronizado contendo cada demanda identificada, sua classificação de urgência e esforço, justificativa curta e próximo passo acionável.

---

## 2. Visão Geral e Fluxo de Uso

1. **Entrada:** O usuário cola um texto solto (ou clica em *"Carregar exemplo"*) na área principal do **TriagemIA**.
2. **Triagem com IA:** A aplicação envia o texto para a API de IA, exibe estado de carregamento (*loading*) e converte a resposta em uma lista estruturada de demandas.
3. **Revisão e Execução:** O usuário visualiza os cards ordenados por prioridade (`Alta` > `Média` > `Baixa`), ajusta algum campo se necessário, executa o **próximo passo** e marca a tarefa como concluída.
4. **Exportação:** O usuário exporta o checklist em Markdown para colar em notas, issues, Notion ou mensagens.

### Escopo deliberadamente fora da v1 (para garantir entrega no prazo)
* Login/autenticação de usuários e banco de dados remoto (usa `localStorage` na v1).
* Integrações automáticas com WhatsApp, Gmail, Jira ou Trello via webhook.
* Múltiplos workspaces complexos ou permissões de equipe.

---

## 3. Exemplo Prático (Entrada → Saída da IA)

### Entrada (texto colado pelo usuário)
> "Cliente pediu ajuste no botão de checkout que tá quebrando no mobile antes da apresentação de amanhã 10h. Também preciso revisar os slides do seminário de sexta e responder o João sobre a divisão das tarefas do grupo. Ah, e lembrar de organizar minhas pastas do semestre quando sobrar tempo."

### Saída estruturada no TriagemIA
1. **[Alta | P | Freela]** Corrigir quebra do botão de checkout no mobile  
   * **Próximo passo:** Abrir o DevTools em viewport mobile, reproduzir o bug no fluxo de checkout e inspecionar o CSS do botão.  
   * **Justificativa:** Há prazo explícito para amanhã às 10h com impacto direto na apresentação do cliente.
2. **[Média | P | Equipe]** Responder João sobre divisão de tarefas do grupo  
   * **Próximo passo:** Abrir a conversa com o João, listar as partes pendentes do trabalho e confirmar sua responsabilidade.  
   * **Justificativa:** Desbloqueia a organização do grupo, embora não tenha prazo imediato informado.
3. **[Média | M | Estudo]** Revisar slides do seminário de sexta-feira  
   * **Próximo passo:** Abrir a apresentação atual e validar a sequência de tópicos e o tempo estimado de fala.  
   * **Justificativa:** Possui prazo definido na semana e exige preparação moderada.
4. **[Baixa | P | Pessoal]** Organizar pastas de arquivos do semestre  
   * **Próximo passo:** Criar pastas por disciplina no diretório principal e mover os arquivos soltos da área de trabalho.  
   * **Justificativa:** Tarefa sem prazo e sem impacto crítico imediato.

---

## 4. Arquitetura e Stack Recomendada

### Abordagem enxuta (v1)
* **Frontend:** React + Vite + TypeScript + Tailwind CSS (ou HTML/CSS/JS puro caso queira simplicidade máxima de build).
* **Persistência local:** `localStorage` do navegador (chave `triagemia:demandas:v1`), garantindo que edições, conclusões e demandas importadas persistam após recarregar a página.
* **Camada de IA:**
  * **Opção A (Rápida para prototipar):** Chamada direta à API de LLM no cliente usando chave informada na interface (armazenada apenas na sessão do navegador, nunca hardcoded no código).
  * **Opção B (Mais segura para deploy público):** Pequena rota serverless / backend (ex.: Vercel Function ou Node/Express) mantendo a chave da API em variável de ambiente no servidor.
* **Modo Fallback / Demo:** Resposta simulada local (mock estruturado) caso o usuário queira testar a interface e o fluxo completo sem chave ativa.

### Estrutura de Pastas Sugerida
```text
triagem-ia/
├── src/
│   ├── components/
│   │   ├── DemandaForm.tsx       # Entrada de texto + botão de exemplo
│   │   ├── DemandaCard.tsx       # Exibição, edição inline e conclusão
│   │   └── ExportModal.tsx       # Visualização e cópia em Markdown
│   ├── services/
│   │   ├── aiService.ts          # Comunicação com LLM e prompt do sistema
│   │   └── storageService.ts     # Persistência no localStorage
│   ├── utils/
│   │   ├── parseAiResponse.ts    # Sanitização e validação do JSON
│   │   └── exportMarkdown.ts     # Formatação da lista para .md
│   ├── types/
│   │   └── demanda.ts            # Contratos TypeScript
│   └── App.tsx
├── .env.example
├── package.json
└── README.md
```

---

## 5. Modelo de Dados (Contrato)

Definir a estrutura de dados antes da implementação reduz ambiguidades entre UI, parser de IA e persistência:

```ts
export type Urgencia = 'Alta' | 'Média' | 'Baixa';
export type Esforco = 'P' | 'M' | 'G';
export type Categoria = 'Estudo' | 'Freela' | 'Equipe' | 'Pessoal';

export interface Demanda {
  id: string;
  titulo: string;
  descricaoOriginal: string;
  categoria: Categoria;
  urgencia: Urgencia;
  esforco: Esforco;
  proximoPasso: string;
  justificativa: string;
  concluida: boolean;
  criadaEm: string;
}

export interface ResultadoTriagemIA {
  demandas: Array<{
    titulo: string;
    descricaoOriginal: string;
    categoria: Categoria;
    urgencia: Urgencia;
    esforco: Esforco;
    proximoPasso: string;
    justificativa: string;
  }>;
}
```

### Convenção de Esforço
* `P`: até 1 hora de trabalho focado.
* `M`: entre 1 hora e 4 horas.
* `G`: acima de 4 horas (candidata a ser quebrada em subtarefas).

---

## 6. Engenharia de Prompt e Resiliência da IA

### 6.1 System Prompt recomendado
```text
Você é um assistente especialista em triagem e priorização de demandas para o sistema TriagemIA.
Sua função é ler um texto não estruturado, identificar cada tarefa ou demanda distinta e retornar EXCLUSIVAMENTE um JSON válido, sem texto introdutório ou explicações fora do JSON.

Formato obrigatório de saída:
{
  "demandas": [
    {
      "titulo": "Resumo curto e claro da tarefa (máx. 65 caracteres)",
      "descricaoOriginal": "Trecho correspondente extraído do texto original",
      "categoria": "Estudo | Freela | Equipe | Pessoal",
      "urgencia": "Alta | Média | Baixa",
      "esforco": "P | M | G",
      "proximoPasso": "Uma ação prática e imediata para começar a tarefa",
      "justificativa": "Motivo objetivo da urgência em no máximo 1 frase"
    }
  ]
}

Diretrizes de classificação:
1. Separe demandas distintas mesmo que estejam no mesmo parágrafo ou separadas por vírgulas/quebras de linha.
2. Marque urgência "Alta" apenas quando houver prazo próximo explícito, bloqueio de outra pessoa ou impacto crítico.
3. Na ausência de prazo explícito, avalie impacto e clareza; use "Média" ou "Baixa" sem inventar datas ou fatos ausentes no texto.
4. "esforco": "P" = até 1h; "M" = 1h a 4h; "G" = mais de 4h.
5. "proximoPasso" deve ser concreto (ex.: "Abrir o arquivo X e reproduzir o erro Y"), nunca genérico como "fazer a tarefa" ou "trabalhar nisso".
```

### 6.2 Cuidados de resiliência no código
* **Limpeza de Markdown:** LLMs frequentemente envolvem o JSON em cercas ```` ```json ... ``` ````. Remova blocos de código antes de chamar `JSON.parse()`.
* **Validação e normalização:** Garanta que `urgencia`, `esforco` e `categoria` caiam em valores válidos (com fallback seguro se o modelo retornar algo fora do padrão, como `"Media"` sem acento).
* **Tratamento de erros visíveis:** Mostre mensagens claras caso a chave seja inválida, haja timeout/erro de rede ou o texto esteja vazio.

---

## 7. Guia Prático de Implementação (Commits Pequenos)

Trabalhe em fatias pequenas e testáveis, registrando um commit por funcionalidade:

1. **`chore: setup inicial e proposta do TriagemIA no README`**
   * Criar repositório público `triagem-ia`, adicionar este `README.md` com a proposta e inicializar o projeto base.
2. **`feat: tipos de dados e persistencia em localStorage`**
   * Criar os tipos `Demanda` e funções de leitura/escrita/limpeza no `localStorage`.
3. **`feat: tela principal com entrada de texto e lista de demandas`**
   * Montar textarea de entrada, botão de exemplo pronto, cards de demanda e ordenação por urgência.
4. **`feat: integracao com API de IA e parser resiliente`**
   * Conectar a chamada à IA, tratar `loading` e erro, sanitizar JSON e renderizar os itens retornados.
5. **`feat: edicao inline, conclusao e filtros`**
   * Permitir editar urgência/próximo passo, alternar `concluida` e filtrar por urgência ou status.
6. **`feat: exportacao para Markdown`**
   * Gerar checklist formatado em `.md` com botão de copiar para área de transferência e/ou download.
7. **`docs: atualizar README com prints, arquitetura e decisoes`**
   * Adicionar capturas de tela da aplicação funcionando e documentar decisões técnicas relevantes.

---

## 8. Decisões Técnicas

* **Persistência em `localStorage` em vez de banco de dados:** Reduz o tempo de setup, evita dependências externas de autenticação e permite focar na qualidade da triagem por IA e na experiência de uso.
* **Saída estruturada em JSON com sanitização defensiva:** Permite renderizar componentes interativos (badges, filtros e edição por campo) sem depender de texto livre difícil de manipular.
* **Modo de demonstração integrado:** Garante que avaliadores ou colegas consigam testar o fluxo completo imediatamente, mesmo sem configurar uma chave de API externa no primeiro acesso.
* **Exportação em Markdown:** Facilita a adoção no fluxo real de trabalho (GitHub Issues, Notion, Obsidian e mensagens de equipe).

---

## 9. Critérios de Teste e Validação (Passo 5)

Antes de encerrar a entrega, execute esta checklist:

* [ ] **Caminho principal (happy path):** Colar um texto com pelo menos 3 demandas misturadas (ex.: uma urgente com prazo, uma de estudo e uma de esforço maior) e verificar se todas aparecem classificadas e ordenadas.
* [ ] **Edição e persistência:** Editar um próximo passo, marcar um item como concluído e recarregar (`F5`) a página para confirmar que o estado permanece salvo.
* [ ] **Exportação:** Clicar em exportar/copiar Markdown e colar em um editor de texto para validar a formatação.
* [ ] **Teste cego (sem explicação):** Pedir para outra pessoa abrir o **TriagemIA** e tentar triar uma demanda sem você explicar como funciona. Anote qualquer dúvida de rótulo, botão ou feedback.
* [ ] **Verificação de segurança:** Confirmar que nenhuma chave de API real foi commitada no repositório (`.env` no `.gitignore`).

---

## 10. Roteiro para o Diário de IA (Passo 6)

Prepare um documento curto (1 página, exportado em PDF ao final) respondendo a estes pontos com base no que aconteceu durante a construção do **TriagemIA**:

1. **Melhor prompt e por que funcionou:** Qual prompt (de sistema ou de geração de código) deu o melhor resultado e quais restrições/exemplos tornaram a saída mais confiável.
2. **Erro da IA, como você percebeu e como corrigiu:** Um bug ou resposta incorreta gerada pela IA (ex.: JSON malformado, classificação de urgência exagerada ou código quebrando estado) e como você diagnosticou e resolveu.
3. **O que você faria diferente:** O que mudaria na abordagem, no escopo ou na interação com a IA se fosse refazer o projeto.

---

## 11. Como Rodar o Projeto Localmente

```bash
# 1. Clone o repositório
git clone https://github.com/<SEU_USUARIO>/triagem-ia.git

# 2. Acesse a pasta do projeto
cd triagem-ia

# 3. Instale as dependências
npm install

# 4. Configure as variáveis de ambiente (opcional se usar chave via interface/modo demo)
cp .env.example .env

# 5. Inicie o servidor de desenvolvimento
npm run dev
```

### Capturas de Tela (Adicionar após finalizar o Passo 5)
> Espaço reservado para incluir prints da tela principal, da triagem gerada pela IA e da exportação em Markdown antes da entrega final.