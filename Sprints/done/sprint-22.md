# Sprint 22: Correção Estética de Infográficos (Layout Automático e Controle de Fluxo)

## Objetivo
Corrigir a renderização caótica dos infográficos substituindo o cálculo manual de coordenadas do SLM por um motor de layout automático no Frontend. Implementar controles operacionais completos para cada bloco de infográfico: Deletar, Regerar com maior profundidade e Expandir nós dinamicamente. Garantir legibilidade máxima sob a estética Brutalista. NENHUM emoji deve ser utilizado no código ou na interface.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Desacoplamento Espacial no Backend (`backend/src/models/scaffold_models.py`)
- Refatore o schema Pydantic `ReactFlowSchema`. Remova o campo obrigatório de posição (`x`, `y`) que o SLM precisava gerar.
- O novo contrato que o SLM local (LM Studio) deve retornar será apenas estrutural:
  - `nodes`: Lista de objetos contendo `id` (string), `label` (string) e `type` (Literal: "root", "parent", "leaf").
  - `edges`: Lista de objetos contendo `id`, `source` (id do nó de origem) e `target` (id do nó de destino).

### 2. Engenharia de Prompt Defensiva (`backend/src/agents/infographic_agent.py`)
- Alinhado com o novo schema, limpe o `system_prompt` do agente no Agno. 
- Remova qualquer instrução de cálculo matemático ou espacial.
- Foque o prompt puramente em taxonomia e profundidade de conteúdo: "Sua tarefa é ler o escopo do estudo e quebrá-lo em uma árvore hierárquica estrita de conceitos. Identifique o nó raiz, os conceitos pilares (parents) e os detalhes operacionais (leafs). Retorne estritamente o JSON estruturado."

### 3. Motor de Layout Automático no Frontend
- Instale a biblioteca de cálculo de grafos direcionados no diretório do frontend: `npm install @types/dagre dagre` (ou utilize uma função helper nativa para layouts de árvore).
- No componente do bloco de infográfico (`src/components/blocks/InfographicBlock.tsx`), implemente uma função que recebe os `nodes` e `edges` brutos do backend, passa pelo algoritmo do Dagre definindo o espaçamento (ex: `nodeSep: 50`, `rankSep: 80`, direção: "TB" ou "LR"), e define as posições dinamicamente antes de renderizar o `<ReactFlow />`. Isso garante simetria perfeita e zero sobreposição.

### 4. Barra de Ferramentas Brutalista do Infográfico
- Adicione uma barra de ferramentas superior fixa em cada container de infográfico.
- **Visual:** Fundo preto profundo (`#0d0d0d`), borda inferior sólida de 2px (`#4b607f`), texto em fonte monoespaçada.
- **Botões Disponíveis:**
  - `[DELETAR]`: Remove o bloco do caderno e atualiza a ordem no SQLite.
  - `[REGERAR + DETALHES]`: Dispara uma nova requisição para o endpoint enviando um parâmetro adicional `deepen=True`, instruindo o agente a buscar mais subconceitos na internet ou no Weaviate antes de remontar o JSON.

### 5. Lógica de Expansão de Nós (Interactive Mind-Mapping)
- Permita a interatividade direta nos nós do ReactFlow. Ao clicar em um nó do tipo `leaf` (ponta da árvore), exiba um pequeno botão flutuante `[EXPANDIR CONCEITO]`.
- **Ação:** O clique envia o `label` do nó selecionado e o contexto do caderno para o backend. O SLM local gera novos sub-nós e arestas atrelados àquele ID. O frontend anexa esses novos elementos ao estado do gráfico atual e o Dagre recalcula o layout inteiro em tempo real.

## Instruções de Validação para o Usuário
1. Certifique-se de que o LM Studio está rodando com o servidor ativo na porta 1234.
2. Atualize o Frontend instalando as dependências de layout necessárias (`npm install`).
3. Acesse um caderno de estudos e clique para gerar um novo infográfico técnico.
4. Valide se a estrutura agora nasce perfeitamente alinhada, legível, com caminhos de setas claros e espaçamento uniforme entre os conceitos.
5. Teste o botão `[REGERAR + DETALHES]` e observe se o gráfico se expande de forma organizada.
6. Clique em um nó específico da extremidade, utilize a função `[EXPANDIR CONCEITO]` e verifique se novos ramos são criados dinamicamente sem quebrar o design.

## Critérios de Aceite (Definition of Done)
- O SLM local não calcula coordenadas espaciais; o posicionamento é puramente computado pelo frontend.
- Nós e arestas do ReactFlow não se sobrepõem sob nenhuma circunstância.
- Os botões de controle operacional (Deletar, Regerar e Expandir) executam as chamadas de API correspondentes com persistência no banco.
- O design Brutalista é mantido: nós escuros de alto contraste, linhas de conexão grossas (2px), fontes limpas e sem cantos arredondados.
- Zero uso de emojis em comentários, strings, logs ou elementos visuais.