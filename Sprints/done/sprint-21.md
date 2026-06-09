# Sprint 21: Curadoria Multimídia Inteligente (Vídeos, Papers Acadêmicos e Artigos Oficiais)

## Objetivo
Evoluir o motor de busca do Agente Organizador (Agno + Web Search) para mapear e categorizar referências reais e de alta relevância divididas em três pilares: Vídeos Técnicos (YouTube), Leituras Acadêmicas (Papers/Artigos de Pesquisa) e Artigos de Engenharia Oficiais (Documentações). Manter o fluxo de agendamento tático para o calendário criado na Sprint 16. NENHUM emoji deve ser utilizado no código ou na interface.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Extensão da Modelagem de Referências (`backend/src/models/scaffold_models.py`)
- Atualize o schema do `NotebookBlock` e do `ScaffoldBlock` para suportar a categorização estrita de recursos externos.
- Adicione o campo `resource_type` (Literal: "video", "academic-paper", "official-doc").
- Garanta que o Pydantic valide os campos `url` (HttpUrl), `title` (string), `reading_priority` ("read-now" | "read-later"), e um novo campo `justification` (string curta explicando por que este material específico foi selecionado).

### 2. Orquestração de Busca Especializada no Agente (`backend/src/agents/scaffolder.py`)
- Configure o `System Prompt` e a execução das ferramentas de busca do Agno (`DuckDuckGoTools` ou similar) para realizar pesquisas direcionadas ao gerar a página:
  - **Para Vídeos:** O agente deve estruturar termos de busca anexando `site:youtube.com` ou focando em canais e conferências consolidadas do nicho técnico do assunto.
  - **Para Acadêmicos:** O agente deve buscar termos associados a pesquisas, teses ou publicações confiáveis do ecossistema do tema estudado (ex: focando em termos acadêmicos ou repositórios de pesquisa consolidados).
  - **Para Oficiais:** Documentações nativas das tecnologias associadas.
- **Filtro de Relevância Estrito:** O prompt deve instruir o LLM a atuar como um revisor de conteúdo. Se o link retornado pela busca web não contiver indicadores claros de autoridade técnica, ele deve ser descartado pelo agente imediatamente.

### 3. UI Temática e Funcional (`src/app/notebooks/[id]/page.tsx`)
- No componente de renderização dos blocos de recursos externos, crie designs visuais diferenciados para cada tipo de mídia, mantendo o minimalismo geométrico e as cores do Design System Brutalista:
  - **Tipo `video`:** Exibe uma tag de destaque "[VÍDEO]" com borda cinza, um ícone de `Play` (lucide-react), o título do vídeo, a URL real clicável abrindo em nova aba, e a justificativa da IA abaixo.
  - **Tipo `academic-paper`:** Exibe uma tag "[ACADÊMICO]", um ícone de `BookOpen` ou `FileText` (lucide-react), destacando que se trata de uma leitura científica ou teórica profunda.
  - **Tipo `official-doc`:** Exibe a tag "[DOCUMENTAÇÃO]", com ícone de `Compass` ou `Globe`, mantendo a identidade visual sólida já estabelecida.
- **Preservação de Recursos:** Todos os blocos novos devem renderizar o botão "AGENDAR LEITURA" perfeitamente acoplado à direita, herdando o comportamento de abertura de modal e criação de evento no calendário (`CalendarEvent`) com a URL no corpo do agendamento.

### 4. Cobertura de Testes para a Esteira Multimídia (`backend/tests/test_multimedia_agent.py`)
- Crie um arquivo de teste específico para validar a geração desse novo contrato de dados.
- O teste deve simular a criação de uma página sobre um tema misto (que exija tanto teoria acadêmica quanto aplicação prática) e verificar se o array retornado pelo agente popula corretamente o campo `resource_type` com os três tipos estipulados, garantindo que nenhum link venha vazio ou quebre o parser de URL.

## Instruções de Validação para o Usuário
1. Certifique-se de que o backend e frontend estão rodando.
2. Inicie a geração de uma nova página dentro de um caderno existente digitando um tema avançado (ex: "Criptografia Quântica" ou "Arquiteturas de Microserviços Event-Driven").
3. Aguarde o processamento das buscas em background pelo Agno.
4. Quando a página carregar, examine a seção de referências: confirme a existência dos cards distintos para vídeos, artigos oficiais e materiais de leitura acadêmica.
5. Clique no botão de agendamento de um vídeo, defina um horário para sua rotina de estudos e confirme no calendário se o link do YouTube foi devidamente indexado no evento.

## Critérios de Aceite (Definition of Done)
- O agente categoriza as referências de forma limpa seguindo o schema Pydantic sem misturar os tipos de recursos.
- Todos os links gerados são injetados em elementos HTML `<a>` válidos que funcionam e direcionam para as respectivas plataformas.
- A justificativa de relevância é exibida de forma clara em formato de texto abaixo de cada recurso.
- A paleta brutalista de cores (laranja, azul mutado, bege e preto) e a ausência de bordas arredondadas são mantidas.
- Zero ocorrências de emojis em qualquer código, string de banco ou retorno de interface.