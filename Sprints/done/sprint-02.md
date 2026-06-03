# Sprint 02: Canvas de Estudo (O Editor Inteligente do Mesa-in)

## Objetivo
Desenvolver a interface principal de anotações na rota `/notebooks/[id]`. A tela deve simular um editor de texto avançado do Mesa-in com uma barra lateral direita de "Contexto Inteligente", exibindo insights gerados pela IA. O design segue rigorosamente o Dark Mode (Cyberpunk), com uso exclusivo do pacote `lucide-react` para ícones e NENHUM emoji em toda a aplicação.

## Tarefas a Executar

### 1. Rota Dinâmica (`src/app/notebooks/[id]/page.tsx`)
- Crie o diretório e o arquivo para a página de detalhes do notebook.
- O layout deve ter a área central de edição (cerca de 70% da largura da tela) e uma Sidebar Direita para Contexto (30% da largura).

### 2. Área do Editor Central (Canvas)
- Adicione um título mocado (h1) no topo: "Fundamentos de Segurança Ofensiva em EKS".
- Crie uma barra de ferramentas minimalista (Toolbar) logo abaixo do título com botões visuais utilizando ícones do Lucide (Bold, Italic, List, Link).
- **O Botão Mágico:** Adicione um botão de destaque chamado "Gerar Estrutura" (use o ícone `Sparkles` ou `Wand`).
- **Dados Mocados da Nota (Mock Data):** Crie um bloco simulando a estrutura gerada pela IA, mesclando títulos com blocos de texto vazios/placeholders, prontos para serem preenchidos.
  ```typescript
  const mockNoteStructure = [
    { type: "heading", content: "1. Vetores de Ataque Iniciais" },
    { type: "bullet", content: "Exploração de containers mal configurados" },
    { type: "empty-block", placeholder: "Descreva aqui os comandos de enumeração..." },
    { type: "heading", content: "2. Escalonamento de Privilégios (RBAC)" },
    { type: "bullet", content: "Abuso de permissões de ServiceAccount" },
    { type: "empty-block", placeholder: "Adicione as anotações práticas do laboratório..." }
  ];
Renderize essa estrutura. Os blocos empty-block devem ter um fundo levemente destacado (ex: bg-zinc-900 com borda tracejada border-zinc-800 e texto em cinza escuro) indicando visualmente onde o usuário deve digitar e preencher as lacunas do conhecimento.

3. Sidebar de Contexto (Painel Direito)

Crie um painel lateral retrátil chamado "Insights do Agente" (use o ícone Lightbulb).

Divida este painel em duas sessões utilizando os Cards do shadcn/ui:

Sessão 1: Documentações e Links Úteis.

Link 1: "Práticas recomendadas de segurança do Amazon EKS" (ícone ExternalLink).

Link 2: "Documentação Oficial do Agno" (ícone BookOpen).

Sessão 2: Vulnerabilidades e CVEs Relacionadas.

Alerta simulado: "Atenção: CVE-2023-XXXX relacionada a bypass de RBAC no Kubernetes" (ícone AlertTriangle, cor do ícone e borda em vermelho/laranja neon para contrastar com o fundo escuro).

Critérios de Aceite (Definition of Done)
O layout está dividido corretamente entre o editor e a barra lateral de contexto.

Os blocos vazios gerados pela "IA" transmitem claramente a ideia de "preencher as lacunas".

A interface não contém nenhum emoji.

Todos os ícones são renderizados usando a biblioteca lucide-react.

O nome do projeto, Mesa-in, é respeitado no contexto visual, caso haja algum breadcrumb ou header.