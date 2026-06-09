"""Router da API para calendario tatico (gestao de tempo).

CRUD de CalendarEvent com suporte a listagem semanal.
OWASP API Security: Validacao de input, schemas Pydantic separados,
tratamento seguro de excecoes.
"""

import logging
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from src.core.database import get_mesain_session
from src.models.db_models import CalendarEvent

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/calendar", tags=["calendar"])


class CalendarEventCreate(BaseModel):
    title: str = Field(..., max_length=300)
    description: str = Field(default="", max_length=1000)
    start_time: datetime
    end_time: datetime
    event_type: str = Field(default="study", pattern=r"^(study|work|routine)$")
    color: str = Field(default="#f3701e", max_length=7)
    pattern: str = Field(default="solid", pattern=r"^(solid|dashed|dotted)$")
    is_recurring: bool = Field(default=False)
    recurrence_type: str = Field(default="none", pattern=r"^(none|daily|weekly|biweekly|monthly)$")
    recurrence_pattern: str = Field(default="", max_length=50)
    recurrence_end_date: Optional[datetime] = None
    related_notebook_id: Optional[str] = Field(default=None, max_length=36)


class CalendarEventUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    event_type: Optional[str] = Field(default=None, pattern=r"^(study|work|routine)$")
    status: Optional[str] = Field(default=None, pattern=r"^(scheduled|completed|missed)$")
    color: Optional[str] = Field(default=None, max_length=7)
    pattern: Optional[str] = Field(default=None, pattern=r"^(solid|dashed|dotted)$")
    is_recurring: Optional[bool] = None
    recurrence_type: Optional[str] = Field(default=None, pattern=r"^(none|daily|weekly|biweekly|monthly)$")
    recurrence_pattern: Optional[str] = Field(default=None, max_length=50)
    recurrence_end_date: Optional[datetime] = None
    related_notebook_id: Optional[str] = Field(default=None, max_length=36)


class CalendarEventResponse(BaseModel):
    id: str
    title: str
    description: str
    start_time: datetime
    end_time: datetime
    event_type: str
    status: str
    color: str = "#f3701e"
    pattern: str = "solid"
    is_recurring: bool = False
    recurrence_type: str = "none"
    recurrence_pattern: str = ""
    recurrence_end_date: Optional[datetime] = None
    related_notebook_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


def _serialize_event(event: CalendarEvent) -> CalendarEventResponse:
    return CalendarEventResponse(
        id=event.id,
        title=event.title,
        description=event.description,
        start_time=event.start_time,
        end_time=event.end_time,
        event_type=event.event_type,
        status=event.status,
        color=event.color,
        pattern=event.pattern,
        is_recurring=event.is_recurring,
        recurrence_type=event.recurrence_type,
        recurrence_pattern=event.recurrence_pattern,
        recurrence_end_date=event.recurrence_end_date,
        related_notebook_id=event.related_notebook_id,
        created_at=event.created_at,
        updated_at=event.updated_at,
    )


@router.get(
    "/weekly",
    response_model=List[CalendarEventResponse],
    summary="Listar eventos de uma semana"
)
async def get_weekly_events(
    start: datetime = Query(..., description="Data de inicio da semana (ISO 8601)"),
    end: datetime = Query(..., description="Data de fim da semana (ISO 8601)"),
    db: Session = Depends(get_mesain_session),
) -> List[CalendarEventResponse]:
    try:
        statement = (
            select(CalendarEvent)
            .where(CalendarEvent.start_time >= start)
            .where(CalendarEvent.start_time < end)
            .order_by(CalendarEvent.start_time)
        )
        events = db.exec(statement).all()
        return [_serialize_event(e) for e in events]
    except Exception as e:
        logger.error(
            "Erro ao listar eventos semanais",
            extra={"error_type": type(e).__name__},
            exc_info=True,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro interno ao buscar eventos"
        )


@router.post(
    "/events",
    response_model=CalendarEventResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Criar novo evento"
)
async def create_event(
    request: CalendarEventCreate,
    db: Session = Depends(get_mesain_session),
) -> CalendarEventResponse:
    if request.start_time >= request.end_time:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="start_time deve ser anterior a end_time"
        )
    try:
        event = CalendarEvent(
            title=request.title,
            description=request.description,
            start_time=request.start_time,
            end_time=request.end_time,
            event_type=request.event_type,
            status="scheduled",
            color=request.color,
            pattern=request.pattern,
            is_recurring=request.is_recurring,
            recurrence_type=request.recurrence_type,
            recurrence_pattern=request.recurrence_pattern,
            recurrence_end_date=request.recurrence_end_date,
            related_notebook_id=request.related_notebook_id,
        )
        db.add(event)
        db.commit()
        db.refresh(event)

        logger.info(
            "Evento criado",
            extra={"event_id": event.id, "event_type": event.event_type},
        )
        return _serialize_event(event)
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(
            "Erro ao criar evento",
            extra={"error_type": type(e).__name__},
            exc_info=True,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro interno ao criar evento"
        )


@router.put(
    "/events/{event_id}",
    response_model=CalendarEventResponse,
    summary="Atualizar evento"
)
async def update_event(
    event_id: str,
    request: CalendarEventUpdate,
    db: Session = Depends(get_mesain_session),
) -> CalendarEventResponse:
    event = db.get(CalendarEvent, event_id)
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evento nao encontrado"
        )

    update_data = request.model_dump(exclude_unset=True)

    if "start_time" not in update_data:
        start = event.start_time
    else:
        start = update_data["start_time"]
    if "end_time" not in update_data:
        end = event.end_time
    else:
        end = update_data["end_time"]

    if start >= end:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="start_time deve ser anterior a end_time"
        )

    for field_name, value in update_data.items():
        setattr(event, field_name, value)

    event.updated_at = datetime.now(timezone.utc)
    db.add(event)
    db.commit()
    db.refresh(event)

    logger.info(
        "Evento atualizado",
        extra={"event_id": event.id},
    )
    return _serialize_event(event)


@router.delete(
    "/events/{event_id}",
    response_model=dict,
    summary="Excluir evento"
)
async def delete_event(
    event_id: str,
    db: Session = Depends(get_mesain_session),
) -> dict:
    event = db.get(CalendarEvent, event_id)
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evento nao encontrado"
        )

    db.delete(event)
    db.commit()

    logger.info(
        "Evento excluido",
        extra={"event_id": event_id},
    )
    return {"deleted": event_id}
