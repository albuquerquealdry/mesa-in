# Sprint 13: Diagnostico e Correcao do RAG (Weaviate + Chat Agent)

## Contexto do Bug
Apos a Sprint 12, o agente de chat responde com base em conhecimento geral e afirma que "nao foi possivel acessar o conteudo do notebook com o ID xxx". Isso indica falha na pipeline RAG. Investigar e corrigir cada elo da cadeia: ingestao -> busca -> tool call.

## Hipoteses a Investigar

### H1: Ingestao no Weaviate falha silenciosamente
- O endpoint `agentic-scaffold` chama `_ingest_to_weaviate()` em try/except amplo. Verificar se a colecao `MesaInNotebooks` existe e se os blocos chegam la.
- Validacao: rodar `curl -s http://10.0.0.94:8080/v1/schema` e contar objetos via GraphQL.

### H2: Vectorizer text2vec-google nao esta disponivel no servidor Weaviate
- Se o modulo nao estiver habilitado no servidor remoto, a colecao falha ao criar ou os objetos sao salvos sem vetor.
- Validacao: `curl http://10.0.0.94:8080/v1/meta` e checar `modules` retornados.

### H3: Tool call nao esta sendo invocada pelo agente
- O Agno pode nao estar chamando a `_search_knowledge_tool` automaticamente.
- O `notebook_id` injetado no contexto da mensagem nao esta sendo passado para a tool (o agente teria que extrai-lo manualmente).

### H4: Filtro por notebook_id nao bate
- O `agent_session_id` salvo no SQLite pode diferir do `notebook_id` usado para filtrar no Weaviate.
- Validacao: comparar IDs no SQLite vs Weaviate para o mesmo notebook.

## Tarefas a Executar

### 1. Script de Diagnostico (`backend/scripts/diagnose_rag.py`)
- Crie um script que:
  1. Conecta ao Weaviate e lista colecoes + contagem de objetos.
  2. Mostra o `meta` do servidor (modulos habilitados).
  3. Le todos os notebooks do SQLite.
  4. Para cada notebook, conta quantos blocos existem no Weaviate filtrando por `notebook_id`.
  5. Reporta divergencias.

### 2. Fallback de Vectorizer
- Se `text2vec-google` nao estiver disponivel no servidor, ajustar `ensure_collection()` para detectar dinamicamente os modulos e usar fallback (`text2vec-transformers`, `none` com vetores client-side via Google embeddings, etc).
- Criar funcao `detect_available_vectorizer()` em `knowledge_base.py`.

### 3. Reingestao Forcada (`POST /api/v1/notebooks/{id}/reingest`)
- Endpoint admin que pega blocos do SQLite e reingere no Weaviate.
- Util para corrigir notebooks ja criados sem ingestao bem-sucedida.

### 4. Refatoracao do Chat Agent para Usar Tool Corretamente
- Em vez de injetar `notebook_id` no texto da mensagem, passe-o via `agent.run(..., context={"notebook_id": ...})` ou crie a tool como closure que ja conhece o notebook_id da requisicao.
- Adicionar log explicito quando a tool de busca e chamada e quando retorna resultados vazios.

### 5. Logs de Tracing
- Adicionar logs INFO em `_search_knowledge_tool` mostrando:
  - Query recebida
  - notebook_id do filtro
  - Numero de resultados retornados
  - Primeiros 100 chars do primeiro resultado (para debug)

### 6. Endpoint de Inspecao (`GET /api/v1/notebooks/{id}/vector-status`)
- Retorna se o notebook tem blocos no Weaviate, contagem e amostra.
- Resposta: `{"in_weaviate": true, "count": 21, "sample": "..."}`.

## Critérios de Aceite
- O script de diagnostico identifica claramente onde a pipeline quebra.
- Apos correcao, criar um notebook novo resulta em N blocos no Weaviate (N == blocos retornados pela IA).
- O chat com `notebook_id=<UUID>` retorna conteudo do scaffold daquele notebook (validado no log da tool).
- Endpoint `/vector-status` retorna `in_weaviate: true` com contagem correta.

## Validacao Manual
1. `python scripts/diagnose_rag.py` mostra numero de objetos por colecao.
2. Criar novo notebook na UI -> imediatamente apos, conferir `/vector-status` do UUID retornado.
3. Abrir chat e perguntar "resuma este notebook" -> resposta deve citar conceitos especificos do scaffold gerado.
