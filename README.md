# MESA IN

Segundo Cerebro para estudos de tecnologia e seguranca da informacao.

Sistema de gestao de conhecimento com agentes LLM, cadernos de estudo hierarquicos, calendario tatico e grafo de conhecimento interativo.

---

## Stack

**Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS, shadcn/ui, XYFlow, dnd kit

**Backend:** Python, FastAPI, Agno, SQLModel (SQLite), Weaviate (busca vetorial)

**LLM:** Google Gemini via Agno

---

## Funcionalidades

### Cadernos de Estudo

Estruturacao hierarquica de conteudo (Notebook > Pagina > Bloco). Um agente de IA gera scaffolds automaticos com fundacoes tecnicas, referencias, prompts de reflexao, recursos externos e exercicios praticos. Cada recurso externo recebe classificacao de prioridade de leitura (LER AGORA / LER DEPOIS).

### Calendario Tatico

Grade semanal interativa com drag and drop. Criacao de eventos com cor, textura (liso, tracejado, pontilhado) e recorrencia (diario, semanal, quinzenal, mensal). Agendamento direto de leituras a partir dos cadernos de estudo.

### Bussola (Grafo de Conhecimento)

Visualizacao interativa da base de conhecimento. Nos representam notebooks e paginas, arestas hierarquicas mostram a estrutura, e arestas semanticas conectam topicos relacionados via busca vetorial no Weaviate.

### Chat com Agente

Assistente tecnico com RAG (Retrieval Augmented Generation). Consulta a base de conhecimento vetorial para responder duvidas contextualizadas no material de estudo do usuario.

### Painel de Hoje

Dashboard operacional que exibe atividades agendadas para o dia atual, metricas de uso e acesso rapido aos cadernos recentes.

---

## Design System

Estetica Retro Geometrica Brutalista aplicada em toda a interface.

| Elemento | Valor |
|----------|-------|
| Fundo | `#111111` / `#0a0a0a` |
| Texto | `#e8d8c9` (bege) |
| Acao | `#f3701e` (laranja) |
| Estrutura | `#4b607f` (azul mutado) |
| Bordas | Zero border radius, hard shadows |
| Tipografia | Caixa alta, font black, tracking tight |
| Icones | Exclusivamente lucide react |

---

## Estrutura do Projeto

```
mesa in/
  frontend/          Next.js App Router
    app/              Rotas e paginas
      calendar/       Calendario tatico
      knowledge graph/ Bussola (grafo)
      notebooks/      Cadernos de estudo
    components/       Componentes reutilizaveis
    services/         Cliente API (fetch)
    lib/              Utilitarios

  backend/           FastAPI
    main.py           Entry point da API
    src/
      agents/         Agentes LLM (scaffolder, chat)
      api/routers/    Endpoints REST (notebooks, calendar, graph, chat)
      core/           Database, LLM factory
      memory/         Weaviate (base vetorial)
      models/         SQLModel + Pydantic schemas

  docker compose.yml  Weaviate
  Sprints/            Kanban local (todo/wip/done)
```

---

## Como Rodar

### Requisitos

Node.js 20+, Python 3.11+, Docker (para Weaviate)

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Configure o arquivo `.env` na raiz do backend:

```
GOOGLE_API_KEY=sua chave aqui
WEAVIATE_URL=http://localhost:8080
```

Inicie o servidor:

```bash
python main.py
```

API disponivel em `http://localhost:8000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Aplicacao disponivel em `http://localhost:3000`.

### Weaviate (opcional)

```bash
docker compose up -d
```

O sistema funciona sem Weaviate com graceful degradation. Sem ele, o chat responde sem contexto dos cadernos e a Bussola mostra apenas arestas hierarquicas.

---

## Configuracao Kilo

Este projeto utiliza o Kilo como assistente de desenvolvimento. Os arquivos de configuracao estao em `.kilo/` com comandos personalizados para sprint management, scaffold de paginas e adicao de componentes UI.

---

## Seguranca

O backend segue as diretrizes OWASP API Security Top 10 e OWASP LLM Top 10:

Schemas Pydantic separados para create/update/response (Mass Assignment)
Validacao de input com max length (Prompt Injection / DoS)
CORS restrito a origens conhecidas
Docs desabilitados em producao
Logs sanitizados com mascaramento de credenciais
Queries parametrizadas via ORM (SQL Injection)

---

## Licenca

Projeto pessoal. Todos os direitos reservados.
