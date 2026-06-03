# Sprint 06: Interação Dinâmica (Modal de Criação e Chat do Agente)

## Objetivo
Implementar a interatividade no protótipo, criando o fluxo de "Novo Notebook" e tornando o painel de Chat funcional (simulado via React states). Tudo deve manter o Design System Retro-Geométrico Brutalista do Mesa-in. NENHUM emoji deve ser utilizado.

## Tarefas a Executar

### 1. Modal de Criação (Novo Notebook)
- Acesse a página `/notebooks/page.tsx`.
- Integre o componente `Dialog` (ou Modal) do `shadcn/ui` ao botão "Novo Notebook".
- **Estilo do Modal:** 
  - Fundo escuro (`#111111`), borda grossa e "Hard Shadow" Laranja (`#f3701e`). Sem bordas arredondadas (remover `rounded-*`).
- **Conteúdo do Modal:**
  - Título: "INICIAR NOVA SESSÃO" (Uppercase, fonte pesada, cor `#e8d8c9`).
  - Input 1: "Tópico de Estudo" (ex: placeholder "AWS KMS...").
  - Input 2: "Objetivo" (ex: placeholder "Preparação para certificação...").
  - Botão de Ação: "GERAR SCAFFOLD" (fundo `#f3701e`, texto preto, hard shadow).
  - *Nota:* Os inputs devem ter design flat, bordas azuis (`#4b607f`) focando na cor laranja quando clicados.

### 2. Componente de Chat Interativo (`src/components/AgentChat.tsx`)
- Transforme o painel de chat estático (criado na Sprint 01) em um componente React reutilizável que possa ser renderizado tanto no Dashboard quanto na barra lateral do Canvas.
- **Implementação de Estado (React State):**
  - Crie um estado `messages` com um mock inicial.
  - O input inferior deve capturar o texto digitado pelo usuário.
  - Ao clicar no botão de enviar (ou pressionar Enter), a mensagem do usuário deve ser adicionada à lista (alinhada à direita, com borda laranja).
  - Após 1 segundo de delay simulado (`setTimeout`), adicione uma resposta automática da IA (alinhada à esquerda, com borda azul) com o texto: "Processando seu contexto e atualizando o grafo de conhecimento. Como mais posso ajudar?"

### 3. Ajustes de UI/UX do Chat
- As bolhas de mensagem NÃO devem ser arredondadas. Devem ser blocos retangulares secos.
- Use ícones do `lucide-react` para diferenciar quem está falando (ex: `User` para o humano, `Terminal` ou `Cpu` para o agente Mesa-in).
- Mantenha o contraste forte e a paleta de cores estrita.

## Critérios de Aceite (Definition of Done)
- Clicar em "Novo Notebook" abre um modal brutalista perfeitamente estilizado.
- O usuário consegue digitar no Chat, enviar a mensagem, e ver a resposta da IA aparecer após um segundo.
- Zero emojis no código e na interface.
- Componentes não possuem `rounded` ou sombras esfumaçadas. Somente hard shadows e bordas retas.