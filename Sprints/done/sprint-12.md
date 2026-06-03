# Sprint 11: O Diálogo (Chat Interativo e RAG com Weaviate)

## Objetivo
Conectar a interface de Chat do Canvas ao backend, implementando um agente capaz de realizar Recuperação Aumentada por Geração (RAG). O Agente de Chat deve utilizar a sessão atual (SQLite) e consultar a base de conhecimento (Weaviate) para responder a dúvidas técnicas do usuário de forma contextualizada. NENHUM emoji deve ser utilizado.

## Tarefas a Executar (Detalhamento Técnico)

### 1. O Agente de Interação (`backend/src/agents/chat_agent.py`)
- Crie um novo agente no Agno chamado `KnowledgeChatAgent`.
- Injete o modelo LLM utilizando a `get_llm_model()` criada na Sprint 07.
- Adicione o `SqliteAgentStorage` para que ele retenha o histórico da conversa ativa (`session_id`).
- Adicione a `WeaviateKnowledgeBase` (configurada na Sprint 10) às ferramentas do agente (`knowledge_base=...`).
- Ative as opções `search_knowledge=True` e `read_chat_history=True`.
- **System Prompt:** "Você é um mentor técnico sênior. Ao responder, pesquise ativamente na base de conhecimento (Weaviate) para embasar sua resposta nos cadernos de estudo do usuário. Seja direto, técnico e utilize formatação Markdown para blocos de código. Nunca utilize emojis."

### 2. Rota de Comunicação do Chat (`backend/src/api/routers/chat.py`)
- Crie o endpoint `POST /api/v1/chat`.
- O payload de entrada (`ChatRequest`) deve conter:
  - `session_id`: UUID (O mesmo ID do caderno que o usuário está visualizando).
  - `message`: String (A pergunta do usuário, com validação rigorosa de `max_length` no Pydantic - mitigação OWASP LLM01).
- O endpoint deve recuperar/iniciar o `KnowledgeChatAgent` usando o `session_id` e processar a mensagem do usuário.
- O retorno deve ser um JSON contendo a resposta gerada pelo agente (`{"reply": "texto da resposta"}`).

### 3. Integração no Frontend (`src/services/api.ts` e `src/components/AgentChat.tsx`)
- Adicione a função `sendChatMessage(sessionId: string, message: string)` no arquivo de serviços de API.
- Atualize o componente de Chat (criado na Sprint 06) para abandonar os `setTimeout` mocados.
- Ao clicar em enviar:
  1. Adicione a mensagem do usuário no estado local imediatamente.
  2. Adicione um indicador de digitação (Loader geométrico/brutalista).
  3. Faça o fetch na nova rota `/api/v1/chat`.
  4. Substitua o indicador de digitação pela resposta real formatada que veio do backend.
- Garanta que a rolagem (scroll) do chat acompanhe as novas mensagens automaticamente.

## Instruções de Validação para o Usuário
1. Suba todos os serviços (Weaviate em 10.0.0.94:8080, FastAPI e Next.js).
2. Abra um caderno existente na interface web.
3. No painel de Chat, faça uma pergunta específica sobre o conteúdo que foi gerado no scaffold daquele caderno.
4. Valide se a resposta faz sentido com o contexto do caderno e se o painel atualiza dinamicamente.

## Critérios de Aceite (Definition of Done)
- O Agente consulta o Weaviate com sucesso durante a geração da resposta.
- O histórico da conversa é mantido pelo Agno Storage no banco relacional.
- A requisição lida corretamente com erros de timeout ou indisponibilidade do backend.
- O Frontend mantém a paleta e padrões do Design System Brutalista em todas as bolhas de mensagem.
- Zero emojis no código, prompts e logs de console.