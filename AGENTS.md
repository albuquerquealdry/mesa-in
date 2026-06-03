# Contexto do Projeto: mesa-in

## Visão Geral
Protótipo de interface para um "Segundo Cérebro" focado em estudos de tecnologia e segurança. Sistema dividido em frontend (Next.js) e futuro backend (Python/FastAPI).

## Estrutura de Skills Disponíveis

Ao trabalhar no projeto, invoque as skills apropriadas via `@skill-name`:

| Skill | Uso | Local |
|-------|-----|-------|
| `@design-system` | UI/UX, cores, tipografia, componentes visuais | `.kilo/skills/design-system/` |
| `@reactflow-graph-builder` | Grafo de Conhecimento (Bússola) | `.kilo/skills/reactflow-graph-builder/` |
| `@backend-quality` | Backend Python, FastAPI, segurança OWASP | `.kilo/skills/backend-quality/` |

## Comandos Disponíveis (Kilo)

| Comando | Uso | Local |
|---------|-----|-------|
| `/run-sprint` | Executar tarefa do backlog (todo -> wip -> done) | `.kilo/command/run-sprint.md` |
| `/scaffold-mock-page` | Criar nova página Next.js com dados mocados | `.kilo/command/scaffold-mock-page.md` |
| `/add-ui-component` | Instalar e configurar componente shadcn/ui | `.kilo/command/add-ui-component.md` |

## Regras Universais (Todas as Camadas)

- **PROIBIDO EMOJIS:** Em nenhuma hipótese utilize emojis no código, UI ou dados
- **Ícones:** Exclusivamente `lucide-react` (frontend) ou equivalente ASCII/backend
- **Arquitetura de Mock:** Sempre criar interface TypeScript/Python + dados mocados detalhados
- **Kanban Local:** Nunca iniciar feature sem documentação em `/Sprints/todo/`

---

## Padrões Visuais e de UI/UX (Estética Retro-Geométrica Brutalista)

> **Nota:** Para detalhes completos, invoque `@design-system`

- **Cores Estritas:**
  - Fundo: `#111111` ou `zinc-950`
  - Texto: `#e8d8c9` (bege/off-white)
  - Ação: `#f3701e` (laranja vibrante)
  - Estrutura: `#4b607f` (azul mutado)

- **Formas:** Cantos afiados (zero border-radius), hard shadows, design flat geométrico
- **Tipografia:** Caixa alta, fontes pesadas (`font-black`, `tracking-tighter`)

---

## Stack por Camada

### Frontend (Next.js)
- **Framework:** Next.js 16+ (App Router), TypeScript
- **Styling:** Tailwind CSS
- **Componentes:** shadcn/ui (base brutalista customizada)
- **Ícones:** lucide-react
- **Regras Específicas:** Ver `frontend/AGENTS.md`

### Backend (Futuro - Python)
- **Framework:** FastAPI + Agno (agentes LLM)
- **Segurança:** OWASP API Top 10 + OWASP LLM Top 10
- **Padrões:** Type hints 100%, Clean Architecture, TDD obrigatório
- **Regras Específicas:** Ver `@backend-quality`