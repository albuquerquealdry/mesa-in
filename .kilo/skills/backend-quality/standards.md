# Padrões de Engenharia, DevSecOps e Qualidade (Mesa-in)

## 1. Regras de Código e Arquitetura (Python & FastAPI)
Todo código gerado deve parecer escrito por um Engenheiro de Software Sênior, focando em manutenibilidade e Clean Architecture:

- **Tipagem Estrita (Strict Type Hints):**
  - 100% das funções, métodos e variáveis DEVEM ter Type Hints do Python (3.11+).
  - O código deve estar preparado para passar em verificadores estáticos como o `mypy`.
- **Desacoplamento e Clean Architecture:**
  - **Rotas (`routers/`):** Apenas injeção de dependências e retorno HTTP. NENHUMA lógica de negócio ou prompt de LLM aqui.
  - **Serviços/Agentes (`agents/`):** Lógica do Agno isolada. Eles não conhecem o contexto de Request/Response do FastAPI.
- **Tratamento de Exceções Seguras:**
  - Exceções capturadas devem ser convertidas em `HTTPException` com mensagens genéricas para o cliente, enquanto o erro real e o stack trace vão apenas para o logger interno sanitizado.

## 2. Regras de Testes (TDD Obrigatório)
- Nenhuma feature é considerada "Done" sem testes no `pytest`.
- Em testes de rotas ou agentes, faça o *mock* das chamadas de banco de dados e APIs externas (OpenAI/Anthropic) para garantir testes rápidos e sem custo.

## 3. DevSecOps: OWASP API Security Top 10 (Proteção da Porta de Entrada)
Todo código de rota e modelo de dados deve mitigar ativamente falhas de API:

- **API1: Broken Object Level Authorization (BOLA/IDOR):**
  - O backend deve SEMPRE validar se o recurso (ex: um notebook) pertence ao usuário que fez a requisição. O ID do recurso na URL nunca é garantia de propriedade.
- **API2: Broken Authentication:**
  - Proteção de endpoints via injeção de dependência (`Depends(get_current_user)`). 
- **API3: Broken Object Property Level Authorization (Mass Assignment):**
  - Proibido o uso de `**kwargs` para salvar dados no banco a partir de requisições. 
  - OBRIGATÓRIO o uso de schemas Pydantic separados para criação (`CreateSchema`), atualização (`UpdateSchema`) e resposta (`ResponseSchema`), garantindo que campos sensíveis não sejam injetados pelo cliente.
- **API8: Security Misconfiguration:**
  - CORS restrito a origens conhecidas (ex: URLs do Next.js).
  - Proibido o uso de `Debug=True` ou exposição de Swagger (`/docs`) sem autenticação em ambientes de produção.
- **Injection (SQL/NoSQL):**
  - Proibida a concatenação de strings para consultas a banco. Uso exclusivo de ORMs/ODMs com queries parametrizadas.

## 4. DevSecOps: OWASP Top 10 para LLM (Proteção do Cérebro)
Todo código envolvendo o Agno e processamento de prompts deve respeitar:

- **LLM01 (Prompt Injection) & LLM04 (DoS):**
  - O Pydantic DEVE limitar o tamanho (`max_length`) de todos os inputs que irão para o LLM.
- **LLM02 (Insecure Output Handling):**
  - Uso obrigatório do `response_model` no Agno para forçar a saída a respeitar um schema Pydantic estruturado. 
  - A API deve validar a saída do agente antes de repassar ao cliente.
- **LLM06 (Sensitive Info Disclosure) & LLM10 (Model Theft):**
  - Credenciais NUNCA podem ser logadas. Gerenciamento OBRIGATÓRIO via variáveis de ambiente (`pydantic_settings`).
- **LLM08 (Excessive Agency):**
  - Agentes não têm acesso direto de escrita/deleção ao banco de dados e não podem invocar ferramentas de shell/sistema operacional.

## 5. Padrão de Logs e Sanitização (Data Privacy)
- Logs OBRIGATORIAMENTE em JSON estruturado.
- Uso de filtros Regex estritos no Logger para mascarar (`[MASKED]`) chaves AWS, chaves OpenAI, tokens JWT e senhas antes de escrever na saída padrão.

## 6. Estabilidade Inegociável
- O código submetido não pode conter erros de linting (`flake8` ou `ruff` devem passar).
- O código não pode quebrar a inicialização do `uvicorn`.