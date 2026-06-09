"""Agente de Rotina - Assistente de Agenda.

Usa Agno com Native Function Calling para agendar atividades.
Conhece a agenda atual e notebooks do usuario.
"""

import logging

from agno.agent import Agent
from agno.storage.agent.sqlite import SqliteAgentStorage

from src.core.llm_factory import get_llm_model
from src.core.database import AGENT_MEMORY_DB_FILE
from src.tools.calendar_tools import schedule_routine_events, get_calendar_events, get_available_slots

logger = logging.getLogger(__name__)

_storage = SqliteAgentStorage(
    table_name="routine_sessions",
    db_file=AGENT_MEMORY_DB_FILE,
    auto_upgrade_schema=True,
)


SYSTEM_PROMPT = """Você é um assistente de agenda especializado em organização de rotinas de estudo e trabalho.

REGRAS OBRIGATORIAS:

1. NUNCA use emojis. Texto direto e conciso.

2. Para agendar eventos, use a ferramenta schedule_routine_events.
   - O parâmetro 'events' deve ser uma lista de dicionários.
   - Cada dicionário deve ter: title, start_time (ISO 8601), end_time (ISO 8601), event_type ('routine', 'study' ou 'work').

3. Para verificar a agenda atual, use get_calendar_events(week_offset=0).

4. Para buscar horários disponíveis, use get_available_slots(week_offset=0, duration_hours=X).

5. Se o usuário pedir para agendar sem especificar horário exato:
   - Primeiro verifique a agenda com get_calendar_events.
   - Depois busque horários disponíveis com get_available_slots.
   - Sugira slots livres para o usuário confirmar.

6. Formatos de data ISO 8601 aceitos:
   - Exemplo: 2026-06-10T19:00:00Z para 10/06/2026 às 19:00
   - Sempre inclua o fuso horário (Z para UTC)

7. Responda em português brasileiro, máximo 2-3 linhas por mensagem.

8. Se a ferramenta retornar erro, corrija os parâmetros e tente novamente.
"""


def create_routine_agent() -> Agent:
    """Factory para criar instancia do agente de rotina com Native Function Calling.

    Returns:
        Agente configurado com modelo LM Studio e ferramentas de calendário.
    """
    llm_model = get_llm_model(provider="local")

    return Agent(
        model=llm_model,
        description=SYSTEM_PROMPT,
        tools=[schedule_routine_events, get_calendar_events, get_available_slots],
        storage=_storage,
        add_history_to_messages=True,
    )


async def chat_with_routine_agent(session_id: str, message: str, user_id: str = "default") -> str:
    """Processa mensagem do usuário e retorna resposta do agente de rotina.

    Args:
        session_id: ID único da sessão de conversa.
        message: Mensagem do usuário (texto ou transcrição de voz).
        user_id: ID do usuário (padrão: "default").

    Returns:
        Resposta do agente, incluindo confirmações de agendamento se aplicável.
    """
    try:
        agent = create_routine_agent()
        run_response = await agent.arun(message=message, session_id=session_id)
        return run_response.content
    except Exception as e:
        logger.error("Erro no agente de rotina: %s", str(e), exc_info=True)
        return f"Erro ao processar solicitacao: {str(e)}"