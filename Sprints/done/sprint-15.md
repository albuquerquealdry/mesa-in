# Sprint 12: O Caderno Vivo (Páginas, Referências e Co-autoria)

## Objetivo
Evoluir a arquitetura do Mesa-in para suportar a criação de Notebooks hierárquicos (com múltiplas páginas/tópicos). O agente de IA deve atuar como um mentor: construindo a base do conhecimento, fornecendo referências bibliográficas/links de onde continuar o estudo, e inserindo "Blocos de Reflexão" interativos que provocam o usuário a documentar seu próprio entendimento. NENHUM emoji deve ser utilizado.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Refatoração da Modelagem de Dados (`backend/src/models/db_models.py`)
- Atualize os modelos do SQLModel (SQLite) para refletir a nova hierarquia:
  - `Notebook`: Representa o tema central (ex: "Certificação AWS Security").
  - `NotebookPage`: Nova entidade. Relaciona-se com o Notebook. Representa um sub-tópico (ex: "Página 1: IAM Fundamentals", "Página 2: KMS & Encryption").
  - `NotebookBlock`: Agora atrelado à `NotebookPage`.

### 2. Evolução do Agente Organizador (`backend/src/agents/scaffolder.py`)
- Atualize o schema Pydantic de resposta (`ScaffoldResponse`) para retornar uma lista de Páginas (`pages`), onde cada página contém um título e uma lista de blocos (`blocks`).
- Expanda os tipos de blocos permitidos: `foundation` (texto base da IA), `reference` (links ou indicações de livros/docs) e `reflection-prompt` (pergunta direcionada ao usuário).
- **Refinamento do System Prompt:** 
  "Ao receber um macrotópico, você deve dividi-lo em múltiplas 'Páginas' lógicas. Para cada página, você não deve escrever o conteúdo completo. Você deve: 
  1. Fornecer uma fundação técnica resumida.
  2. Fornecer referências reais (documentação, conceitos chave) de onde o usuário deve aprofundar a pesquisa.
  3. Criar 'Blocos de Reflexão' com perguntas altamente específicas que forcem o usuário a aplicar o conceito (ex: 'Descreva como você configuraria essa política no seu cluster EKS atual')."

### 3. O Editor Interativo no Frontend (`src/app/notebooks/[id]/page.tsx`)
- **Navegação de Páginas:** Implemente um menu secundário (sidebar interno ou abas brutalistas no topo) para navegar entre as diferentes páginas do Notebook ativo.
- **Renderização dos Novos Blocos:**
  - `foundation`: Texto fixo gerado pela IA (Tipografia limpa, cor `#e8d8c9`).
  - `reference`: Lista de itens com estilo de hiperlink ou citação (borda esquerda grossa `#4b607f`).
  - `reflection-prompt`: Transforme este bloco em um **Textarea Interativo**.
    - O prompt gerado pela IA (ex: "Quais os riscos de não rotacionar as chaves?") deve aparecer como o rótulo/label da caixa de texto.
    - O usuário deve conseguir digitar sua resposta dentro desta caixa.
    - O design do textarea deve ser estritamente brutalista: fundo escuro `#111111`, borda `#f3701e`, e "Hard Shadow" que se move no estado `:focus`.

### 4. Salvamento de Progresso (Autosave ou Botão de Commit)
- Crie um endpoint `PUT /api/v1/blocks/{block_id}` no backend.
- No frontend, implemente uma lógica (pode ser um botão "Salvar Reflexão" com bordas retas ou um *debounce* simples) para que, quando o usuário terminar de digitar no bloco de reflexão, o texto seja salvo no SQLite.
- *Nota Arquitetural:* Posteriormente, esse texto digitado pelo usuário também deverá ser vetorizado e enviado ao Weaviate, enriquecendo o Grafo de Conhecimento com a perspectiva humana.

## Instruções de Validação para o Usuário
1. Suba o ambiente completo.
2. Inicie um novo Notebook com o tema "Segurança em Kubernetes (RBAC)".
3. Valide se a interface agora apresenta múltiplas páginas (ex: "Conceitos de RBAC", "RoleBindings", "Service Accounts").
4. Acesse uma das páginas e observe se existem blocos base, links de referência, e caixas de texto editáveis com perguntas instigantes.
5. Digite uma resposta na caixa de texto, recarregue a página e verifique se sua anotação foi persistida no banco de dados.

## Critérios de Aceite (Definition of Done)
- A estrutura de banco de dados suporta a hierarquia Caderno > Páginas > Blocos.
- O Frontend reflete essa navegação de forma intuitiva, mantendo o padrão visual brutalista.
- O usuário consegue inserir texto de forma persistente nos blocos designados para reflexão.
- As chamadas de API lidam corretamente com a atualização dos dados (HTTP PUT).
- NENHUM emoji no código, prompts ou interface gráfica.