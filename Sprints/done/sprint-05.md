# Sprint 04: A Bússola (Grafo de Conhecimento Geométrico)

## Objetivo
Criar a página do Grafo de Conhecimento na rota `/knowledge-graph` utilizando a biblioteca `reactflow`. A visualização deve mapear as anotações do usuário seguindo a nova identidade visual Retro-Geométrica Psicodélica, aplicando a paleta de cores específica e formas pontiagudas, mantendo a clareza da visualização de dados. NENHUM emoji deve ser utilizado.

## Tarefas a Executar

### 1. Setup da Rota e Canvas (`src/app/knowledge-graph/page.tsx`)
- Crie a estrutura da página. Ela deve ocupar 100% da altura e largura disponíveis na área central do layout.
- Integre o componente base do `reactflow`.
- O fundo do ReactFlow deve ser escuro, com um padrão de grid geométrico muito sutil (utilize o `<Background />` do ReactFlow com linhas na cor `#4b607f` com opacidade reduzida).

### 2. Customização dos Nós (Nodes) e Arestas (Edges)
- Crie um componente de nó customizado (`CustomNode.tsx`).
- **Estilo do Nó:**
  - Formato: Retângulos com cantos afiados (sem border-radius) ou losangos.
  - Fundo: Preenchimento escuro com bordas grossas sólidas na cor Laranja `#f3701e` ou Azul `#4b607f`.
  - Texto: Utilizar a cor Bege `#e8d8c9`.
  - Ícones: Inclua ícones do `lucide-react` (como Database, Shield, Server) dentro dos nós.
- **Estilo das Arestas:** As linhas de conexão devem ser retas ou em ângulos rígidos (tipo `step` ou `straight` no ReactFlow) para manter a estética geométrica, fugindo de curvas suaves.

### 3. Inserção de Dados Mocados (Mock Data)
- Crie um dataset simulando a estrutura de estudos do Mesa-in:
  - Nó Central (Maior, Laranja): "Fundamentos OffSec".
  - Nós Filhos (Médios, Azuis): "AWS EKS", "IAM Roles", "Kubernetes RBAC".
  - Nós Netos (Menores, borda simples): "CVE-2023-XXXX", "Comandos kubectl".
- Conecte esses nós de forma lógica.

### 4. Interatividade de Data Viz
- Ao clicar em um nó, uma barra lateral direita (Sidebar) deve deslizar para dentro da tela.
- Esta barra deve exibir detalhes mocados do nó selecionado (Ex: "3 notas encontradas sobre AWS EKS", "Nível de proficiência: 40%").
- A barra lateral deve respeitar a paleta de cores, utilizando fundos escuros e tipografia em `#e8d8c9`.

## Critérios de Aceite (Definition of Done)
- O Grafo renderiza perfeitamente utilizando `reactflow`.
- A paleta de cores exata (`#e8d8c9`, `#f3701e`, `#4b607f`) está aplicada nos elementos do grafo e nos textos.
- As formas remetem ao design geométrico/brutalista (cantos secos, linhas rígidas).
- Ao clicar em um nó, o painel lateral de contexto é exibido corretamente.
- Zero emojis no código e na UI. Apenas `lucide-react` para iconografia.