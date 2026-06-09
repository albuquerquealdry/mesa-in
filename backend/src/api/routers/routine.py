"""Router da API para Arquiteto de Rotinas.

Implementa endpoints para chat com o agente de rotina e transcrição de voz.
OWASP API Security: Validação de input, tratamento seguro de exceções.
"""

import logging
from typing import Dict, List

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from sqlmodel import select

from src.agents.routine_agent import chat_with_routine_agent
from src.core.database import get_mesain_session
from src.models.db_models import CalendarEvent

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/routine", tags=["routine"])


class RoutineChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    session_id: str = Field(..., min_length=1, max_length=100)
    user_id: str = Field(default="default", max_length=50)


class RoutineChatResponse(BaseModel):
    response: str
    session_id: str


class ChatMessageResponse(BaseModel):
    role: str
    content: str
    timestamp: str


@router.get("/chat/{session_id}", response_model=List[ChatMessageResponse])
async def get_chat_history(session_id: str) -> List[ChatMessageResponse]:
    """Recupera o historico do chat de rotina."""
    try:
        return []
    except Exception as e:
        logger.error("Erro ao carregar historico: %s", str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro ao carregar historico"
        )


@router.post("/chat", response_model=RoutineChatResponse)
async def routine_chat(request: RoutineChatRequest) -> RoutineChatResponse:
    """Chat com o Agente de Rotina."""
    try:
        response = await chat_with_routine_agent(
            session_id=request.session_id,
            message=request.message,
            user_id=request.user_id,
        )

        return RoutineChatResponse(
            response=response,
            session_id=request.session_id,
        )

    except Exception as e:
        logger.error("Erro no chat com agente de rotina: %s", str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erro interno ao processar mensagem: {str(e)}"
        )


@router.get("/weekly/stats")
async def get_weekly_stats() -> Dict[str, int]:
    """Metricas semanais de progresso."""
    try:
        from datetime import datetime, timedelta, timezone

        now = datetime.now(timezone.utc)
        week_start = (now - timedelta(days=now.weekday())).replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        week_end = week_start + timedelta(days=7)

        with get_mesain_session() as session:
            total = len(
                session.exec(
                    select(CalendarEvent)
                    .where(CalendarEvent.start_time >= week_start)
                    .where(CalendarEvent.start_time < week_end)
                ).all()
            )
            completed = len(
                session.exec(
                    select(CalendarEvent)
                    .where(CalendarEvent.start_time >= week_start)
                    .where(CalendarEvent.start_time < week_end)
                    .where(CalendarEvent.status == "completed")
                    .where(
                        (CalendarEvent.event_type == "routine")
                        | (CalendarEvent.event_type == "study")
                    )
                ).all()
            )

        return {"total_events": total, "completed_events": completed}

    except Exception as e:
        logger.error("Erro ao calcular metricas: %s", str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro interno ao calcular metricas"
        )