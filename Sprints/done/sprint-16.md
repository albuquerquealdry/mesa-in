# Sprint 13: O Grafo Vivo (Progresso, CRUD de Páginas e Conexão Semântica)

## Objetivo
Implementar o rastreamento visual de progresso de estudo, habilitar o gerenciamento completo de páginas (criar e excluir) com auxílio da IA para expansão de contexto, e conectar o status de aprendizado ao Grafo de Conhecimento global (buscando similaridades via Weaviate). NENHUM emoji deve ser utilizado em logs, código ou interface.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Modelagem de Progresso e Conhecimento (`backend/src/models/db_models.py`)
- Adicione o campo `status` (Literal: "pending", "in-progress", "completed") no modelo `NotebookPage`.
- Adicione uma propriedade computada `completion_percentage` no modelo `Notebook` (calculada com base no status de suas páginas).
- Crie o endpoint `PATCH /api/v1/pages/{id}/status` para atualizar o progresso individual de cada página.

### 2. UI de Progresso Brutalista (`src/app/notebooks/[id]/page.tsx`)
- Implemente uma barra de progresso visual no topo do Caderno.
- **Design Rule:** A barra deve ser estritamente retangular. Fundo na cor `#4b607f` (Azul Mutado) e preenchimento na cor `#f3701e` (Laranja) conforme a porcentagem de conclusão. Sem bordas arredondadas (`rounded-none`).
- Adicione um seletor visual em cada página/tópico no menu lateral para marcar como "Concluído", refletindo imediatamente na barra superior.

### 3. Expansão Contextual de Cadernos (CRUD de Páginas)
- **Frontend:** Adicione botões de "Deletar Página" e "Nova Página" na barra lateral de navegação interna do Caderno.
- **Modal de Nova Página:** Um input solicitando o direcionamento (ex: "Quero me aprofundar na configuração de Webhooks").
- **Backend (`POST /api/v1/notebooks/{id}/pages/agentic`):**
  - O Agno deve receber não apenas o prompt novo, mas o contexto de tudo o que já existe naquele Notebook (via consulta rápida no SQLite).
  - O LLM gera a estrutura da nova página (base, referências, reflexões) e o sistema salva atrelando ao ID do Caderno atual, processando a vetorização para o Weaviate logo em seguida.
- **Endpoint de Exclusão (`DELETE /api/v1/pages/{id}`):** Exclui a página do SQLite e envia o comando de exclusão do ID correspondente no Weaviate para não poluir o Grafo.

### 4. Integração com o Grafo de Conhecimento (`backend/src/api/routers/graph.py`)
- Crie um endpoint `GET /api/v1/graph` para alimentar o componente visual do Front-end.
- A lógica deve usar a busca por similaridade do Weaviate (`nearObject` ou `nearText` nas propriedades vetorizadas) para definir as "arestas" (links) entre os nós.
- **Mapeamento de Nós:** 
  - Notebooks representam "Macro-Nós".
  - Páginas representam "Sub-Nós".
  - O tamanho (ou opacidade) do Nó deve ser proporcional ao `completion_percentage` daquele conteúdo, indicando visualmente o nível de domínio ("knowledge level") do usuário sobre o assunto.

## Instruções de Validação para o Usuário
1. Suba a aplicação completa (Backend, Frontend, Weaviate).
2. Acesse um Caderno existente. Marque algumas páginas como concluídas e verifique a barra de progresso brutalista se enchendo.
3. Clique em "Nova Página", digite um aprofundamento específico. Verifique se a IA gera a página sem perder o contexto do macro-tema original.
4. Acesse a tela principal do Grafo de Conhecimento e verifique se as bolhas/nós estão se conectando semanticamente (ex: tópicos de segurança se atraindo) e se o tamanho do nó reflete o progresso que você acabou de atualizar.

## Critérios de Aceite (Definition of Done)
- O CRUD de páginas funciona e reflete instantaneamente nos dois bancos (SQLite e Weaviate).
- O agente lê o contexto do caderno antes de gerar uma nova página, garantindo continuidade narrativa e técnica.
- A barra de progresso visual não possui curvas ou sombras suaves (Hard Edges apenas).
- O endpoint do Grafo formata a resposta no padrão esperado pela biblioteca de visualização do Front-end (ex: nós e links com pesos).
- Zero emojis no código e retornos.