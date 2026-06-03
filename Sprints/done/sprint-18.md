# Sprint 15: O Calendário Tático (Gestão de Tempo e Drag-and-Drop)

## Objetivo
Criar a interface e a infraestrutura de dados para um calendário semanal 100% interativo. O usuário deve ser capaz de criar, visualizar e mover atividades (trabalho, estudos, projetos) ao longo dos dias e horários. O design deve seguir estritamente o padrão Retro-Geométrico Brutalista. Esta é a fundação para a futura orquestração inteligente de tempo. NENHUM emoji deve ser utilizado no código ou na interface.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Modelagem de Dados para Tempo (`backend/src/models/db_models.py`)
- Crie o modelo `CalendarEvent` no SQLite (SQLModel/SQLAlchemy):
  - `id`: UUID (Primary Key).
  - `title`: String (Título da atividade).
  - `description`: String (Detalhes do que será feito).
  - `start_time` e `end_time`: Datetime.
  - `event_type`: String (Ex: "study", "work", "routine").
  - `status`: String (Ex: "scheduled", "completed", "missed").
  - `related_notebook_id`: UUID Opcional (Para no futuro atrelarmos a atividade a um Caderno de Estudo específico).

### 2. Endpoints de Gestão de Tempo (`backend/src/api/routers/calendar.py`)
- Crie um router dedicado para o calendário e registre no `main.py`.
- `GET /api/v1/calendar/weekly`: Retorna todos os eventos de uma semana específica (recebe data de início e fim como query parameters).
- `POST /api/v1/calendar/events`: Cria um novo evento.
- `PUT /api/v1/calendar/events/{id}`: Atualiza um evento (crucial para salvar o novo horário após um drag-and-drop).
- `DELETE /api/v1/calendar/events/{id}`: Exclui a atividade.

### 3. Interface do Grid Semanal (`src/app/calendar/page.tsx`)
- Crie a nova rota `/calendar`.
- **Layout Brutalista:** Construa um CSS Grid customizado representando os 7 dias da semana (colunas) e as horas do dia (linhas). Não utilize bibliotecas de calendário pré-prontas inchadas, pois elas quebram a estética brutalista.
- As colunas e linhas devem ter bordas sólidas rígidas na cor Azul Mutado (`#4b607f`).
- O fundo geral deve manter o padrão geométrico ou ser Preto (`#111111`).

### 4. Interatividade (Drag-and-Drop e Modais)
- Utilize a biblioteca `@dnd-kit/core` (ou a API nativa do HTML5) para permitir que os blocos de atividade sejam arrastáveis.
- **Visual do Bloco de Atividade:**
  - Retângulos de cantos secos (zero `border-radius`).
  - Fundo Laranja (`#f3701e`) para estudos, fundo Bege (`#e8d8c9`) com texto preto para trabalho, mantendo as "Hard Shadows" no hover.
- **Ações:**
  - Clicar em um espaço vazio na agenda deve abrir o "Modal de Nova Atividade" (com inputs com bordas quadradas).
  - Arrastar e soltar um bloco em um novo horário deve disparar um `PATCH` ou `PUT` silencioso para a API atualizando o `start_time` e `end_time`, sem recarregar a tela.

## Instruções de Validação para o Usuário
1. Suba o Backend e o Frontend.
2. Acesse a nova rota `/calendar`.
3. Clique em um horário na terça-feira e crie uma atividade chamada "Revisão de Redes TCP/IP" das 14h às 16h.
4. Verifique se o bloco laranja aparece no grid de forma proporcional ao tempo (ocupando 2 horas).
5. Arraste este bloco para a quarta-feira às 10h.
6. Atualize a página e verifique se o bloco permaneceu na quarta-feira (confirmando que o banco de dados processou o Drag-and-Drop).

## Critérios de Aceite (Definition of Done)
- O CRUD do `CalendarEvent` funciona perfeitamente via FastAPI.
- A funcionalidade de arrastar e soltar (Drag-and-Drop) recalcula e salva os horários.
- A estética da tela não foge do Design System (sombras rígidas, cores exatas, cantos quadrados).
- NENHUM emoji é utilizado no código-fonte, nos placeholders, ou nos retornos da API.