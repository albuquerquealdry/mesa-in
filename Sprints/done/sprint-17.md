# Sprint 17: O Orientador Conectado (Web Search, Tool Calling e Exercícios Práticos)

## Objetivo
Ativar a capacidade de "Tool Calling" no framework Agno, permitindo que o Agente Organizador faça buscas reais na internet durante a geração do Caderno. O agente deve recuperar um "Top 10" de links fundamentais (documentações, laboratórios e exercícios) e distribuí-los cronologicamente nas páginas de estudo. NENHUM emoji deve ser utilizado no código, logs ou interface.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Integração de Web Search no Agno (`backend/src/agents/scaffolder.py`)
- Importe o módulo de ferramentas de busca do Agno (ex: `from agno.tools.duckduckgo import DuckDuckGoTools` ou a ferramenta de Web Search configurada no seu ambiente).
- Injete a ferramenta na instanciação do `ScaffolderAgent` adicionando `tools=[DuckDuckGoTools()]` e ativando `show_tool_calls=True` (para que possamos logar as buscas no nível DEBUG).
- **Atenção à Segurança:** Garanta que a ferramenta tenha permissão estrita apenas para leitura (busca). Ferramentas de execução de código continuam proibidas.

### 2. Refinamento do Schema Pydantic (`backend/src/models/scaffold_models.py`)
- Atualize os tipos permitidos em `ScaffoldBlock` para incluir:
  - `external-resource`: Para links de documentação ou artigos.
  - `practical-exercise`: Para links de laboratórios, CTFs ou repositórios de prática.
- Adicione campos opcionais no schema: `url` (validado como HttpUrl pelo Pydantic) e `trigger_moment` (ex: "Realize esta prática após concluir o bloco de fundação acima").

### 3. Engenharia de Prompt (O Constraint do Top 10)
- Atualize o `system_prompt` do agente com as seguintes regras inquebráveis:
  - "Antes de gerar a estrutura do Caderno, você DEVE utilizar a ferramenta de busca na internet para encontrar conteúdo atualizado e real sobre o tema."
  - "Você deve selecionar um Top 10 de links contendo documentações oficiais, artigos técnicos de alta qualidade e exercícios práticos."
  - "NÃO coloque os 10 links no final da página. Você deve distribuí-los logicamente ao longo das 'Páginas' do Caderno, indicando o momento exato em que o usuário deve consumi-los (ex: 'Leia esta doc da AWS antes de configurar a política' ou 'Faça este laboratório após ler o tópico X')."
  - "É ESTRITAMENTE PROIBIDO alucinar URLs. Todos os links fornecidos devem vir da sua ferramenta de busca."

### 4. Atualização da UI Brutalista (`src/app/notebooks/[id]/page.tsx`)
- Implemente a renderização dos novos blocos no Frontend:
  - **`external-resource`:** Um bloco horizontal estreito. Fundo preto (`#111111`), texto bege (`#e8d8c9`) e um ícone de `ExternalLink` (lucide-react). Ao passar o mouse (hover), a borda inferior deve ficar laranja (`#f3701e`) sólida.
  - **`practical-exercise`:** Este bloco deve chamar a atenção. Use uma borda espessa (2px ou 4px) na cor laranja (`#f3701e`). Adicione uma tag visual no topo do bloco indicando o `trigger_moment` (ex: [MOMENTO DE PRÁTICA: Pós-Leitura]) com fundo bege e texto preto. O link do exercício deve ser um botão com hard shadow.

## Instruções de Validação para o Usuário
1. Suba o ambiente (Backend e Frontend).
2. Crie um novo Notebook solicitando um tema altamente técnico e prático.
3. Observe os logs do backend no terminal: você deverá ver o Agno disparando as chamadas para a ferramenta de busca (`ToolCall`) antes de retornar o JSON.
4. Ao abrir o Caderno no Frontend, verifique se existem blocos de exercícios práticos e recursos externos espalhados pelas páginas.
5. **Teste de Alucinação:** Clique em pelo menos três links gerados para garantir que eles abrem páginas reais e não retornam erro 404.

## Critérios de Aceite (Definition of Done)
- O Agno consegue utilizar a internet de forma autônoma para resolver a dependência de dados reais.
- O Pydantic valida corretamente os URLs retornados, evitando que texto comum seja passado como link.
- O design no Frontend destaca claramente o que é teoria, o que é referência e o que é prática, mantendo o contraste e as formas geométricas do projeto.
- NENHUM emoji no código, retornos de API ou elementos visuais.