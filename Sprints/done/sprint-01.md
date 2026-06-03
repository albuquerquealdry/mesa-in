# Sprint 01: Setup Base e Dashboard Principal (A Visão do Dia)

## Objetivo
Criar o layout base da aplicação (Sidebar de navegação) e a tela inicial (Dashboard), que funcionará como o painel de comando diário do usuário. Tudo deve ser feito em Next.js (App Router), utilizando Tailwind CSS e `shadcn/ui` sob uma estética Dark/Cyberpunk (`bg-zinc-950`). Zero emojis devem ser utilizados no projeto.

## Tarefas a Executar

### 1. Layout Principal (`src/app/layout.tsx` e Componente de Sidebar)
- Crie um componente de `Sidebar` fixo na lateral esquerda.
- Inclua links de navegação utilizando estritamente ícones do `lucide-react`:
  - Home (ícone: Home)
  - Notebooks (ícone: Book or FileText)
  - Bússola (ícone: Compass or Network)
  - Configurações (ícone: Settings)
- Aplique o Dark Mode por padrão no `layout.tsx`, forçando fundo escuro e texto claro na tag `body`.

### 2. Tela Principal - O Dashboard (`src/app/page.tsx`)
A tela deve ser dividida em duas colunas principais (Conteúdo Central e Painel de Chat na direita).

**A. Área Central (Timeline de Estudos):**
- Crie um cabeçalho de boas-vindas com a data de hoje.
- Crie uma seção de "Foco do Dia" utilizando Cards do `shadcn/ui`.
- **Dados Mocados (Mock Data) obrigatórios para a Timeline:**
  ```typescript
  const dailyTasks = [
    { id: 1, title: "Revisar Integração AWS KMS no EKS", type: "Revisão", status: "pendente", time: "09:00" },
    { id: 2, title: "Finalizar notas sobre Criptografia Aplicada", type: "Estudo Profundo", status: "em_andamento", time: "14:00" },
    { id: 3, title: "Laboratório de Privilege Escalation", type: "Prática", status: "pendente", time: "19:00" }
  ];