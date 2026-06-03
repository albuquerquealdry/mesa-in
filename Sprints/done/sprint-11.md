# Sprint 10: Memória de Longo Prazo (Integração com Weaviate e Embeddings)

## Objetivo
Conectar o backend FastAPI ao banco de dados vetorial Weaviate (rodando em 10.0.0.94:8080). Implementar a ingestão automática de dados estruturados (NotebookBlocks) utilizando o modelo de Knowledge Base do framework Agno com embeddings do Google (Gemini). O código deve seguir estritamente as regras de DevSecOps. NENHUM emoji deve ser utilizado no código ou logs.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Dependências e Variáveis de Ambiente
- Atualize o `requirements.txt` do backend para incluir a versão mais recente do client do Weaviate: `weaviate-client>=4.0.0`.
- Adicione a seguinte variável ao arquivo `.env` (NUNCA faça hardcode de IPs no código fonte):
  `WEAVIATE_URL=http://10.0.0.94:8080`

### 2. Configuração da Base de Conhecimento (`backend/src/memory/knowledge_base.py`)
- Crie um novo módulo para gerenciar o RAG.
- Importe o client v4 do Weaviate e as classes do Agno: `WeaviateKnowledgeBase` e `GeminiEmbeddings` (ou o modelo de embedding compatível que estamos utilizando).
- Crie uma função de inicialização `get_knowledge_base()`. Ela deve:
  - Conectar ao Weaviate utilizando a URL do `.env`.
  - Configurar a coleção (ex: `MesaInNotebooks`).
  - Utilizar o motor de embeddings para converter os textos.
  - Implementar blocos `try/except` rigorosos logando falhas de conexão no Weaviate sem expor o IP no nível INFO (sanitização de logs conforme Skill de DevSecOps).

### 3. Ingestão de Dados (Pipeline no Endpoint)
- Acesse o router onde ocorre a criação dos notebooks (`backend/src/api/routers/notebooks.py` - rota `agentic-scaffold`).
- Imediatamente após a inserção bem-sucedida no SQLite (Sprint 09), inicie o processo de ingestão no Weaviate.
- Mapeie os `ScaffoldBlock` retornados pela IA para o formato aceito pela `KnowledgeBase` do Agno.
- O documento a ser vetorizado deve incluir metadados essenciais para futuras filtragens de Busca Híbrida:
  - `notebook_id`: O UUID real gerado no SQLite.
  - `block_type`: (heading, bullet, empty-block).
  - `content`: O texto gerado.

### 4. Teste de Conexão e Inserção (`backend/tests/test_weaviate.py`)
- Crie um teste dedicado para validar a infraestrutura vetorial.
- O teste deve instanciar a base de conhecimento, inserir um documento mocado e tentar realizar uma busca de similaridade básica.
- Utilize validações de asserção para garantir que a inserção não levanta exceções silenciosas.

## Instruções de Validação para o Usuário
Após o assistente codificar a sprint, o usuário validará o funcionamento da seguinte forma:
1. Certifique-se de que o `.env` contém o `WEAVIATE_URL` correto.
2. Rode o comando de teste: `pytest backend/tests/test_weaviate.py -v -s`.
3. Caso o teste passe, inicie a API (`uvicorn`) e o frontend (`npm run dev`).
4. Crie um novo Notebook na interface. Se não houver erro HTTP 500, significa que o fluxo SQLite + Weaviate ocorreu com sucesso em background.

## Critérios de Aceite (Definition of Done)
- O client do Weaviate (v4) está configurado corretamente e conectando no IP designado via variável de ambiente.
- O Agno consegue ingerir os documentos gerados pelo modelo.
- O código respeita a arquitetura limpa (separando a lógica de banco de dados da rota).
- A Skill de segurança está sendo aplicada aos logs de conexão.
- Zero emojis no código e retornos.