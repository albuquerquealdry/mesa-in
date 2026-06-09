# Sprint 20: Infográficos Locais (LM Studio + ReactFlow) e Editor Livre

## Objetivo
Implementar a geração de infográficos/mapas mentais utilizando um SLM local (via LM Studio) focado em retornar JSON estrito para o ReactFlow. Adicionalmente, evoluir o Caderno de Estudos para um formato de "Editor em Blocos" (estilo Notion), permitindo que o usuário crie blocos de texto próprios e reposicione qualquer elemento livremente pela página. NENHUM emoji deve ser utilizado no código ou na interface.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Conexão com o LM Studio (`backend/src/core/llm_factory.py`)
- Atualize a fábrica de LLMs para suportar o provedor local.
- Crie a configuração para o LM Studio utilizando a classe base da OpenAI do Agno, mas apontando para o servidor local:
  ```python
  from agno.models.openai import OpenAIChat
  
  def get_local_slm():
      return OpenAIChat(
          base_url="http://127.0.0.1:1234/v1",
          api_key="lm-studio", # A chave pode ser qualquer string
          id="qwen2.5-7b-instruct-1m" # O id é ignorado se o LM Studio estiver configurado para "Always use loaded model"
      )
2. O Agente de Infográficos (backend/src/agents/infographic_agent.py)
Crie esquemas rigorosos no Pydantic para o ReactFlow:

NodeData: Contém label (string, max 50 chars).

FlowNode: Contém id (string), position (dict com x e y), e data (NodeData).

FlowEdge: Contém id, source e target.

ReactFlowSchema: Lista de nodes e edges.

Configure o InfographicAgent com o modelo do LM Studio, ativando structured_outputs=True e response_model=ReactFlowSchema.

System Prompt: "Você é um gerador de mapas mentais. Leia o texto fornecido e extraia os conceitos principais. Gere o JSON exato contendo 'nodes' e 'edges' para o ReactFlow. As posições (x, y) devem ser calculadas logicamente para formar uma árvore top-down ou da esquerda para a direita. NENHUM texto adicional é permitido."

3. Evolução da Modelagem do Caderno (backend/src/models/db_models.py)
No NotebookBlock, adicione os novos type: custom-text (para anotações manuais do usuário) e infographic (para o mapa mental).

O campo content do bloco infographic armazenará o JSON validado do ReactFlow.

Crie endpoints para reordenação: PATCH /api/v1/pages/{page_id}/blocks/reorder recebendo um array com a nova ordem dos IDs.

4. Editor de Blocos Livre (src/app/notebooks/[id]/page.tsx)
Renderização do ReactFlow:

Se o tipo do bloco for infographic, renderize um container com altura fixa (ex: h-96) utilizando bordas grossas (2px, cor #4b607f).

Instancie o <ReactFlow /> dentro desse container lendo os nodes e edges salvos.

Criação e Reposicionamento:

Adicione um menu flutuante (ou botões entre os blocos) que permita inserir um "Novo Texto" (custom-text) ou "Gerar Mapa Mental" (infographic).

Implemente setas direcionais (Cima/Baixo) ou Drag-and-Drop nos blocos para alterar o campo order visualmente e no banco de dados.

Geração Interativa:

O botão "Gerar Mapa Mental" deve abrir um campo para o usuário dizer sobre o que é o mapa. O Frontend faz um POST para o Backend, que aciona o LM Studio e devolve o JSON, inserindo o bloco na posição atual.

Instruções de Validação para o Usuário
Abra o LM Studio, carregue um modelo (ex: Qwen2.5) e inicie o Servidor Local na porta 1234.

Suba o Backend e o Frontend do projeto.

Acesse uma página de estudo existente e clique em "Novo Texto". Digite anotações manuais e salve.

Mova esse novo bloco de texto para cima do bloco de fundamentos gerado pela IA.

Clique em "Gerar Mapa Mental" e peça "Hierarquia de Permissões IAM".

Observe o terminal do LM Studio processando o prompt.

Verifique se o container do ReactFlow aparece na tela contendo as caixas interativas e se é possível navegar pelo diagrama.

Critérios de Aceite (Definition of Done)
O Agno consegue consumir a API emulada do LM Studio perfeitamente.

A restrição do schema Pydantic blinda o Frontend contra alucinações de formatação do SLM.

O usuário possui total controle sobre a ordem dos blocos (texto gerado, texto customizado, referências e gráficos).

O design Brutalista se mantém nos nós do ReactFlow (sem bordas arredondadas, utilizando as cores laranja, azul mutado e preto).

Zero emojis no código e retornos.