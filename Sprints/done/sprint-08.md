# Sprint 08: O Despertar do Cérebro (Backend, Agno com Gemini e Testes)

## Objetivo
Inicializar o backend (FastAPI + Python), construir a infraestrutura de LLMs e implementar o Agente Organizador (Scaffolder). Este agente deve ser ESTRITAMENTE AGNÓSTICO, capaz de estruturar estudos sobre qualquer domínio do conhecimento humano. A arquitetura deve permitir a fácil substituição do modelo Gemini por LLMs locais no futuro. NENHUM emoji deve ser utilizado no código, logs ou retornos.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Setup do Ambiente e Dependências (`/backend`)
- Crie o diretório `/backend` na raiz do repositório.
- Inicialize o ambiente virtual Python (`python -m venv venv`).
- Crie o `requirements.txt` com as seguintes dependências explícitas:
  `fastapi`, `uvicorn`, `agno`, `google-generativeai`, `pydantic`, `pydantic-settings`, `pytest`, `pytest-asyncio`, `httpx`.
- Crie o arquivo `.env` contendo apenas a variável `GOOGLE_API_KEY=sua_chave_aqui`. Adicione o `.env` ao `.gitignore` imediatamente para evitar vazamento de credenciais.

### 2. Infraestrutura de Modelos (LLM Factory em `backend/src/core/llm_factory.py`)
- Aplique o padrão de projeto Factory para instanciar o modelo do Agno.
- Crie uma função `get_llm_model(provider="gemini")`.
- **Implementação Principal:** Se o provider for "gemini", retorne a instância da classe `Gemini` (do `agno.models.google`) utilizando o modelo `gemini-2.5-flash` ou `gemini-1.5-pro`.
- **Preparação para Local:** Crie um bloco condicional `elif provider == "local":` que, por enquanto, levanta um `NotImplementedError("Suporte a Ollama/Local será ativado em breve")`, mas já deixa a estrutura arquitetural pronta para o futuro.

### 3. Modelagem de Dados Estrita (`backend/src/models/scaffold_models.py`)
- Crie os schemas Pydantic que farão a interface entre o Front-end e o LLM.
- `ScaffoldRequest`: Contém o `topic` (string, max_length=300).
- `ScaffoldBlock`: Contém `type` (Literal["heading", "bullet", "empty-block"]), `content` (string) e `placeholder` (string).
- `ScaffoldResponse`: Contém uma lista de `ScaffoldBlock`.

### 4. O Agente Organizador Agnóstico (`backend/src/agents/scaffolder.py`)
- Instancie o Agente do Agno injetando o modelo via `get_llm_model()`.
- Force o output estruturado utilizando `response_model=ScaffoldResponse`.
- **System Prompt (Engenharia de Prompt Agnóstica):**
  - Defina o agente como: "Especialista Sênior em Aprendizado Acelerado, Didática e Estruturação de Conhecimento".
  - Regra 1: "Ao receber um tópico, identifique primeiramente o domínio do conhecimento (ex: TI, Medicina, História, Matemática)."
  - Regra 2: "Adapte o vocabulário e a profundidade da estrutura de acordo com o domínio identificado."
  - Regra 3: "Quebre o assunto em uma trilha lógica de aprendizado. Use blocos 'heading' para macro-temas, 'bullet' para conceitos essenciais que a IA já pode adiantar, e 'empty-block' para criar lacunas estratégicas. O 'placeholder' do empty-block deve conter uma pergunta instigante ou instrução direta para o usuário pesquisar e preencher, forçando o aprendizado ativo (Active Recall)."

### 5. Rota da API Segura (`backend/src/api/routers/scaffold.py` e `main.py`)
- Crie o `main.py` instanciando o FastAPI com configurações seguras (sem documentação exposta se não estiver em ambiente de dev).
- Crie a rota `POST /api/v1/scaffold` que recebe o `ScaffoldRequest`.
- A rota deve conter validação de input, chamar o agente dentro de um bloco `try/except` seguro (logando o erro sanitizado e retornando um `HTTPException 500` genérico para o cliente em caso de falha).

### 6. Suíte de Testes Reais (`backend/tests/test_scaffolder.py`)
- Configure o `pytest`.
- Escreva um teste de integração que injeta tópicos de domínios completamente diferentes para provar que o agente é agnóstico. 
- Exemplo de asserts: Testar a geração de scaffold para "Física Quântica Básica" e "Configuração de Redes TCP/IP".
- O teste deve verificar se o tipo de retorno é uma lista válida de blocos e se o conteúdo obedece ao contrato do `ScaffoldResponse`.

## Instruções de Validação para o Usuário
Após a IA finalizar o código, o usuário irá validar executando:
1. `cd backend`
2. Ativar a venv e instalar os requirements: `pip install -r requirements.txt`
3. Configurar sua `GOOGLE_API_KEY` válida no `.env`.
4. Rodar o teste: `pytest tests/test_scaffolder.py -v -s`
5. Observar no console de testes (graças à flag `-s`) se a estrutura JSON gerada pelo Gemini está coerente e bem dividida entre texto e blocos vazios, independentemente do tema testado.

## Critérios de Aceite (Definition of Done)
- O código atende a TODAS as regras descritas em `.kilo/skills/backend-quality/standards.md`.
- O agente se provou agnóstico (não engessado em TI) via testes.
- A factory de LLMs está preparada para modelos locais.
- A tipagem do Python e do Pydantic está 100% rígida.
- Zero emojis em absolutamente qualquer arquivo gerado.