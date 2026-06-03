# Sprint 08: A Ponte (Integração Frontend e Backend)

## Objetivo
Conectar a interface do Mesa-in (Next.js) à API do Agente Organizador (FastAPI). O modal de "Novo Notebook" deve capturar o input do usuário, fazer a requisição HTTP real para o backend e injetar o resultado estruturado gerado pela IA diretamente no Canvas de Estudo. NENHUM emoji deve ser utilizado no código ou na UI.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Ajuste de CORS no Backend (`backend/src/main.py`)
- Garanta que o middleware `CORSMiddleware` está configurado no FastAPI.
- A origem `http://localhost:3000` (porta padrão do Next.js) deve estar explicitamente permitida em `allow_origins`.
- Permita todos os métodos (`allow_methods=["*"]`) e cabeçalhos (`allow_headers=["*"]`).

### 2. Serviço de API no Frontend (`src/services/api.ts`)
- Crie um arquivo dedicado para centralizar as chamadas ao backend.
- Crie uma função assíncrona `generateNotebookScaffold(topic: string)` usando a API nativa `fetch`.
- Aponte a requisição para `http://localhost:8000/api/v1/scaffold`.
- Implemente tratamento de erros (try/catch): se o backend retornar erro (500) ou estiver fora do ar, lance uma exceção clara.

### 3. Integração no Modal de Criação (`src/app/notebooks/page.tsx` ou Componente do Modal)
- Adicione estado (`useState`) para controlar o valor do input "Tópico de Estudo".
- Adicione um estado de carregamento (`isLoading`).
- Ao clicar em "GERAR SCAFFOLD":
  - Altere o botão para o estado de carregamento (ex: mude o texto para "PROCESSANDO..." e adicione um ícone de `Loader2` do `lucide-react` girando, mantendo o design flat e brutalista).
  - Chame o serviço `generateNotebookScaffold`.
  - Se sucesso: Salve o array de blocos recebido em um estado global/local (ou simule o redirecionamento passando os dados via query/contexto para a rota do Canvas).
  - Se falha: Exiba um Toast/Alerta brutalista (fundo preto, borda vermelha/laranja sólida) informando a falha de conexão.

### 4. Renderização Dinâmica no Canvas (`src/app/notebooks/[id]/page.tsx`)
- Remova o array estático `mockNoteStructure`.
- Prepare o componente para receber o array de blocos via `props` ou estado da aplicação.
- Mapeie (`.map`) os blocos retornados pela API:
  - Se `type === "heading"`, renderize como um H2 brutalista (cor `#e8d8c9`, uppercase).
  - Se `type === "bullet"`, renderize como um item de lista.
  - Se `type === "empty-block"`, renderize como o container tracejado de preenchimento ativo, exibindo a string `placeholder` que o Gemini gerou.

## Instruções de Validação para o Usuário
Após a IA finalizar o código, o usuário fará o teste de ponta a ponta:
1. Abra dois terminais.
2. Terminal 1 (Backend): Ative a venv, verifique se a `GOOGLE_API_KEY` está no `.env` e rode `uvicorn src.main:app --reload`.
3. Terminal 2 (Frontend): Rode `npm run dev`.
4. Abra `http://localhost:3000/notebooks`, clique em "Novo Notebook", digite "Princípios de Criptografia Assimétrica" e clique em gerar.
5. Verifique se o botão mostra o carregamento e, logo após, se a tela exibe a estrutura inteligente formatada.

## Critérios de Aceite (Definition of Done)
- O CORS não bloqueia a requisição local.
- O Frontend captura dados reais da API e renderiza no formato brutalista sem quebrar o layout.
- Erros de API (backend desligado, timeout) são tratados e informados visualmente ao usuário.
- NENHUM emoji em toda a base de código, logs e UI gerada. Apenas `lucide-react`.