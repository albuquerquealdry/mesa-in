# Sprint 19: Refinamento de UX, Curadoria da IA e Painel Diário

## Objetivo
Corrigir a usabilidade dos links de referência, aprimorar o filtro de relevância do agente na busca de materiais, implementar a classificação de prioridade de leitura e integrar o agendamento direto de recursos para o calendário. Por fim, criar um painel central (Dashboard) que exiba exclusivamente as atividades programadas para o dia atual. NENHUM emoji deve ser utilizado no código ou na interface.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Curadoria e Relevância do Agente (`backend/src/agents/scaffolder.py`)
- **Restrição de Busca:** Atualize o `System Prompt` do agente. Exija que ele adicione operadores de busca avançada (ex: `site:aws.amazon.com`, `site:github.com`, ou domínios de alta autoridade técnica) nas chamadas da ferramenta `DuckDuckGoTools`. Ele deve rejeitar resultados de fóruns genéricos ou blogs de baixa qualidade.
- **Classificação de Momento:** No schema `ScaffoldBlock` (`backend/src/models/scaffold_models.py`), para o tipo `external-resource`, adicione o campo obrigatório `reading_priority` (Literal: "read-now", "read-later").
- O agente deve classificar como `read-now` apenas os fundamentos estritamente necessários para compreender a página atual. Aprofundamentos teóricos densos devem ser classificados como `read-later`.

### 2. Correção de Links e Interface Brutalista (`src/app/notebooks/[id]/page.tsx`)
- **Correção da Tag HTML:** Certifique-se de que o bloco `external-resource` utilize a tag `<a>` com os atributos `href={block.url}`, `target="_blank"` e `rel="noopener noreferrer"`.
- **Exibição da Prioridade:** Adicione uma *tag* visual rígida (retangular, sem bordas arredondadas) ao lado do título do link. Fundo Laranja (`#f3701e`) com texto preto para "LER AGORA" e fundo Azul Mutado (`#4b607f`) com texto branco para "LER DEPOIS".

### 3. Integração com o Calendário: "Agendar Leitura" (`src/components/ScheduleReadingModal.tsx`)
- Adicione um botão "AGENDAR LEITURA" (design flat, borda quadrada, texto em uppercase) posicionado à direita de cada link de referência.
- Ao clicar, um Modal deve ser aberto contendo:
  - Título do material (preenchido automaticamente, *readonly*).
  - Data (Input do tipo *date*).
  - Hora de Início e Término (Inputs do tipo *time*).
  - Botão "CONFIRMAR" (Hard shadow).
- **Ação:** O envio do formulário deve disparar um `POST` para `/api/v1/calendar/events` (criado na Sprint 15). O payload deve incluir a URL do material no campo `description` e o `related_notebook_id`.

### 4. O Painel de Hoje (Dashboard Diário) (`src/app/page.tsx` ou `/dashboard`)
- Crie ou atualize a página inicial do sistema para exibir um "Painel de Hoje".
- **Comportamento:** Ao carregar a página, faça um `GET /api/v1/calendar/weekly` filtrando internamente as atividades cujo `start_time` coincida com a data de hoje.
- **Renderização:** Exiba uma lista vertical simples e austera. Cada item deve mostrar o horário, o título da atividade e um botão "ACESSAR" (caso a atividade possua um `related_notebook_id` ou uma URL na descrição). Se não houver atividades, exiba o texto: "NENHUMA ATIVIDADE PROGRAMADA PARA HOJE".

## Instruções de Validação para o Usuário
1. Suba os serviços de Backend e Frontend.
2. Acesse a página inicial (Dashboard). O "Painel de Hoje" deve estar visível, listando apenas os eventos da data atual.
3. Crie um novo Notebook. Verifique se as referências geradas possuem as tags "LER AGORA" ou "LER DEPOIS".
4. Clique no link da referência e certifique-se de que ele abre corretamente em uma nova aba.
5. Clique no botão "AGENDAR LEITURA" ao lado de um material. Escolha um horário para a data de hoje e salve.
6. Volte para a página inicial e verifique se a leitura agendada apareceu imediatamente no seu "Painel de Hoje".

## Critérios de Aceite (Definition of Done)
- Links de recursos externos são funcionais e clicáveis na interface.
- O payload de criação do evento no calendário é enviado corretamente, preservando o contexto do estudo.
- O Painel Diário filtra e exibe adequadamente os eventos do dia atual.
- As restrições visuais do design Brutalista (tipografia, cantos quadrados e paleta de cores) são mantidas em todos os novos componentes e modais.
- Zero ocorrências de emojis no código e na interface.