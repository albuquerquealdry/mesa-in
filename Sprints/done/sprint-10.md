# Sprint 10: Memória Agênica (Persistência e Sessões no Agno)

## Objetivo
Implementar a camada de persistência focada na arquitetura de Agentes. Utilizaremos um banco de dados relacional (SQLite) para servir o Front-end rapidamente, mas integraremos o `SqliteAgentStorage` do Agno para garantir que cada Notebook se torne uma Sessão persistente de memória para a IA. NENHUM emoji deve ser utilizado no código.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Configuração do Banco Híbrido (`backend/src/core/database.py`)
- Configure o `sqlmodel` para gerenciar a persistência estruturada do Front-end em um arquivo `mesain.db`.
- Configure o `SqliteAgentStorage` do Agno, apontando para um arquivo separado `agent_memory.db` (ou tabela dedicada), que guardará o histórico de conversas de cada sessão.

### 2. Modelagem de Dados Orientada a Sessão (`backend/src/models/db_models.py`)
- Crie o modelo `Notebook`:
  - `id`: UUID (Primary Key).
  - `agent_session_id`: String (Chave que liga este caderno à memória interna do agente no Agno).
  - `title`: String.
  - `created_at` e `updated_at`: Datetimes.
- Crie o modelo `NotebookBlock` (Relacionamento 1:N com Notebook).

### 3. Atualização do Agente Organizador (`backend/src/agents/scaffolder.py`)
- Modifique a instanciação do `ScaffolderAgent` para incluir o parâmetro `storage=SqliteAgentStorage(...)` e `add_history_to_messages=True`.
- Atualize a função de geração para receber ou criar um `session_id`. Quando o agente gerar a estrutura da nota, essa interação inicial já deve ficar salva na memória daquela sessão.

### 4. Endpoints Agênicos (`backend/src/api/routers/notebooks.py`)
- `POST /api/v1/notebooks/agentic-scaffold`: 
  - Recebe o tópico.
  - Gera um UUID novo (que será o `session_id` e o `notebook_id`).
  - Invoca o agente passando esse `session_id`.
  - Salva o retorno estruturado no `mesain.db` para o front-end consumir.
  - Retorna o UUID para o front-end.
- Crie os endpoints de leitura (`GET /notebooks` e `GET /notebooks/{id}`) lendo apenas do `mesain.db` para garantir performance na UI.

### 5. Integração no Frontend
- Atualize a chamada de criação no modal "Novo Notebook" para bater na nova rota `agentic-scaffold`.
- Garanta que o redirecionamento leve o usuário para a rota do editor `/notebooks/[uuid]`.

## Critérios de Aceite (Definition of Done)
- Os dois bancos (ou tabelas separadas) foram criados: um para UI estruturada, outro para a memória raw do agente.
- O Agno consegue recuperar o histórico de uma geração anterior se o mesmo `session_id` for fornecido.
- O Frontend lista e exibe os cadernos salvos seguindo o padrão de design Brutalista.
- As regras da Skill de qualidade e segurança são respeitadas.
- Zero emojis no código e na UI.