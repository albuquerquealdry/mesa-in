# Sprint 23: Controle Absoluto (Native Function Calling e Strict Tools)

## Objetivo
Refatorar as ações do sistema (como agendamento no calendário, buscas e geração de páginas) para utilizarem Native Function Calling estrito. Substituir dependências de engenharia de prompt por ferramentas fortemente tipadas (Pydantic/Type Hints) para zerar a taxa de falha (hallucinations) na execução de tarefas do Agente. NENHUM emoji deve ser utilizado em todo o código e logs.

## Tarefas a Executar (Detalhamento Técnico)

### 1. Centralização e Tipagem de Ferramentas (`backend/src/tools/calendar_tools.py`)
- Remova as funções genéricas passadas para o agente. Crie um arquivo dedicado para as ferramentas (Tools) que a IA poderá chamar.
- Toda ferramenta DEVE ser uma função Python pura com Type Hints estritos (Python 3.11+).
- **Regra de Ouro (Docstrings como Prompt):** O Agno lê a docstring da função para ensinar ao LLM o que a ferramenta faz. Escreva docstrings exaustivas no formato Google ou Sphinx, detalhando exatamente o que cada parâmetro significa.
  ```python
  def schedule_routine_events(events: List[Dict[str, Any]]) -> str:
      """
      Agenda múltiplos eventos na rotina do usuário no banco de dados SQLite.
      
      Args:
          events: Lista de dicionários. Cada dicionário deve conter as chaves estritas:
                  - 'title' (str): Nome do evento.
                  - 'start_time' (str): Data e hora no formato ISO 8601 (YYYY-MM-DDTHH:MM:SSZ).
                  - 'end_time' (str): Data e hora no formato ISO 8601.
                  - 'event_type' (str): Exatamente 'routine', 'study' ou 'work'.
                  
      Returns:
          str: Mensagem de sucesso ou o erro detalhado da transação.
      """
2. Validação Pydantic nas Ferramentas
Para funções mais complexas, crie classes de args_schema utilizando Pydantic BaseModel. Isso delega a validação de tipos (ex: garantir que um UUID é válido ou que uma URL está bem formada) para o Pydantic antes mesmo da função Python ser executada, mitigando injeções maliciosas ou erros do LLM.

3. Tratamento Defensivo nas Ferramentas (Feedback Loop)
A função chamada pelo LLM NUNCA deve quebrar o backend (levantar um erro 500 sem tratamento).

Envolva a lógica de negócio (ex: o session.commit() do SQLModel) em blocos try/except.

Se ocorrer um erro (ex: conflito de horário no banco, erro de validação), a ferramenta deve retornar uma string contendo a descrição do erro (ex: return "Erro: O horário das 14h já está ocupado."). O Agno pegará essa string de erro e a devolverá ao LLM, permitindo que a IA se auto-corrija e tente chamar a ferramenta novamente com novos parâmetros.

4. Atualização dos Agentes (backend/src/agents/routine_agent.py e scaffolder.py)
Injete as novas ferramentas refatoradas no parâmetro tools=[schedule_routine_events, ...].

Se estiver utilizando modelos OpenAI, Gemini ou LM Studio (Llama 3.1+ / Qwen 2.5), certifique-se de que a configuração do modelo possui o suporte a tool calling habilitado nativamente pela biblioteca do provedor.

Limpe os System Prompts. Você não precisa mais explicar exaustivamente como montar o JSON do calendário no prompt, pois a docstring da função já faz isso de forma algorítmica.

Instruções de Validação para o Usuário
Suba a aplicação com as modificações aplicadas.

Acesse o Dashboard e inicie uma gravação de voz (ou texto) pedindo uma rotina complexa (ex: "Coloque Karatê terça e quinta às 19h e Estudo de Python quarta às 20h").

Observe os logs do FastAPI no terminal. Você deve ver o evento de Function Call (ou ToolCall) sendo interceptado pelo Agno, exibindo exatamente os argumentos passados pelo modelo.

Verifique se o calendário foi populado corretamente.

Teste de Estresse (Auto-correção): Modifique temporariamente o código da ferramenta para forçar um erro simulado e retornar a string "Erro simulado: Tente novamente alterando o horário para 21h". Valide se o agente percebe o erro, altera os parâmetros sozinho e chama a ferramenta novamente.

Critérios de Aceite (Definition of Done)
100% das ações de alteração de estado (escrita no banco de dados, chamadas a APIs externas) são feitas via funções Python tipadas (Tool Calling) e não por parseamento manual de JSON no código principal.

As funções possuem docstrings ricas que atuam como schema de instrução para o LLM.

O sistema não quebra se o LLM enviar um tipo incorreto; a exceção é capturada e retornada ao modelo para auto-correção.

A aplicação segue estritamente o padrão estético Brutalista sem alterações visuais não solicitadas.

Absolutamente nenhum emoji presente no repositóri