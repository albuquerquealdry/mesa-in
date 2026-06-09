"""Ferramentas centralizadas para agendamento no calendário.

Todas as funções são fortemente tipadas com Type Hints e possuem docstrings
exaustivas no formato Google/Sphinx para instruir o LLM através do Agno.
"""

import logging
from datetime import datetime, timedelta
from typing import List, Dict, Any
import uuid

from src.core.database import get_mesain_session
from src.models.db_models import CalendarEvent
from pydantic import BaseModel, Field, field_validator

logger = logging.getLogger(__name__)


class EventInput(BaseModel):
    """Modelo Pydantic para validação de entrada de evento.
    
    Garante que o LLM envie dados estruturados e validos antes de
    tentar gravar no banco de dados.
    """
    title: str = Field(..., description="Nome do evento")
    start_time: str = Field(..., description="Data e hora no formato ISO 8601 (YYYY-MM-DDTHH:MM:SS)")
    end_time: str = Field(..., description="Data e hora no formato ISO 8601 (YYYY-MM-DDTHH:MM:SS)")
    event_type: str = Field(..., description="Tipo do evento: 'routine', 'study' ou 'work'")
    
    @field_validator('event_type')
    @classmethod
    def validate_event_type(cls, v: str) -> str:
        """Valida que o tipo de evento é um dos valores permitidos."""
        if v not in ['routine', 'study', 'work']:
            raise ValueError(f"event_type deve ser 'routine', 'study' ou 'work', recebido: {v}")
        return v
    
    @field_validator('start_time', 'end_time')
    @classmethod
    def validate_iso8601(cls, v: str) -> str:
        """Valida que a string está em formato ISO 8601."""
        try:
            datetime.fromisoformat(v.replace('Z', '+00:00'))
        except ValueError as e:
            raise ValueError(f"Data deve estar no formato ISO 8601 (YYYY-MM-DDTHH:MM:SS), recebido: {v}") from e
        return v


class EventListInput(BaseModel):
    """Modelo Pydantic para lista de eventos."""
    events: List[EventInput] = Field(..., description="Lista de eventos a agendar")


def schedule_routine_events(title: str, start_time: str, end_time: str, event_type: str) -> str:
    """Agenda um único evento na rotina do usuário no banco de dados SQLite.
    
    Esta ferramenta é chamada pelo Agente LLM para criar um evento no calendário.
    O evento é validado usando Pydantic antes de ser inserido no banco.
    
    Args:
        title: Nome do evento.
        start_time: Data e hora no formato ISO 8601 (YYYY-MM-DDTHH:MM:SSZ).
        end_time: Data e hora no formato ISO 8601.
        event_type: Exatamente 'routine', 'study' ou 'work'.
                
    Returns:
        str: Mensagem de sucesso ou descrição do erro caso ocorra conflito.
        
    Exemplo de chamada:
        schedule_routine_events('Karatê', '2026-06-10T19:00:00Z', '2026-06-10T20:30:00Z', 'routine')
    """
    events = [{
        'title': title,
        'start_time': start_time,
        'end_time': end_time,
        'event_type': event_type
    }]
    
    count = 0
    errors = []
    
    try:
        with get_mesain_session() as session:
            for ev_data in events:
                try:
                    # Validar entrada com Pydantic
                    event_input = EventInput(**ev_data)
                    
                    # Converter strings para datetime
                    start_dt = datetime.fromisoformat(event_input.start_time.replace('Z', '+00:00'))
                    end_dt = datetime.fromisoformat(event_input.end_time.replace('Z', '+00:00'))
                    
                    # Verificar conflito de horário
                    existing = session.exec(
                        CalendarEvent.__table__.select().where(
                            CalendarEvent.start_time < end_dt,
                            CalendarEvent.end_time > start_dt,
                            CalendarEvent.status == "scheduled"
                        )
                    ).first()
                    
                    if existing:
                        errors.append(f"Conflito: '{event_input.title}' conflita com '{existing.title}'")
                        continue
                    
                    # Criar evento
                    evt = CalendarEvent(
                        id=str(uuid.uuid4()),
                        title=event_input.title,
                        description="Agendado pelo Arquiteto de Rotinas",
                        start_time=start_dt,
                        end_time=end_dt,
                        event_type=event_input.event_type,
                        status="scheduled",
                        color="#f3701e" if event_input.event_type == "study" else "#4b607f",
                        pattern="solid",
                    )
                    session.add(evt)
                    count += 1
                    
                except Exception as e:
                    error_msg = f"Erro ao processar '{ev_data.get('title', 'Desconhecido')}': {str(e)}"
                    logger.warning(error_msg)
                    errors.append(error_msg)
                    continue
            
            session.commit()
            
    except Exception as e:
        logger.error("Erro ao salvar eventos no banco: %s", str(e), exc_info=True)
        return f"Erro do sistema: {str(e)}"
    
    if errors:
        return f"Parcial: {count} eventos agendados. Erros: {'; '.join(errors)}"
    
    return f"{count} eventos agendados com sucesso."


def get_calendar_events(week_offset: int = 0) -> str:
    """Retorna todos os eventos do calendário para uma determinada semana.
    
    Esta ferramenta permite que o Agente LLM verifique a disponibilidade
    e conflitos antes de agendar novos eventos.
    
    Args:
        week_offset: Número de semanas a partir da semana atual. Use 0 para a semana
                     atual, 1 para próxima semana, -1 para semana passada, etc.
                     
    Returns:
        str: Lista formatada de eventos com dia da semana, data e horário, ou
             mensagem de erro. Cada linha no formato:
             "SEG 10/06 das 09:00 as 10:00: Karatê"
             
    Exemplo de uso:
        >>> result = get_calendar_events(week_offset=0)
        >>> print(result)
        SEG 08/06 das 19:00 as 20:30: Karatê
        QUA 10/06 das 20:00 as 21:30: Estudo de Python
    """
    try:
        now = datetime.now()
        week_start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
        week_start += timedelta(weeks=week_offset)
        week_end = week_start + timedelta(days=7)
        
        day_names = ["segunda", "terca", "quarta", "quinta", "sexta", "sabado", "domingo"]
        
        with get_mesain_session() as session:
            events = session.exec(
                CalendarEvent.__table__.select().where(
                    CalendarEvent.start_time >= week_start,
                    CalendarEvent.start_time < week_end,
                    CalendarEvent.status == "scheduled"
                )
            ).all()
        
        if not events:
            return "Nenhum evento marcado nesta semana."
        
        lines = []
        for ev in sorted(events, key=lambda e: e.start_time):
            day = day_names[ev.start_time.weekday()]
            line = f"{day.upper()} {ev.start_time.strftime('%d/%m')} das {ev.start_time.strftime('%H:%M')} as {ev.end_time.strftime('%H:%M')}: {ev.title}"
            lines.append(line)
        
        return "\n".join(lines)
        
    except Exception as e:
        logger.warning("Erro ao carregar calendario: %s", str(e))
        return f"Erro ao carregar agenda: {str(e)}"


def get_available_slots(week_offset: int = 0, duration_hours: float = 1.0) -> str:
    """Identifica horários disponíveis na agenda para novos agendamentos.
    
    Esta ferramenta ajuda o Agente LLM a encontrar horários livres
    considerando a duração necessária para o novo evento.
    
    Args:
        week_offset: Número de semanas a partir da semana atual (padrão: 0).
        duration_hours: Duração necessária em horas (padrão: 1.0).
        
    Returns:
        str: Lista de horários disponíveis formatados por dia, ou mensagem
             de erro. Cada slot no formato:
             "SEG 10/06: 09:00-10:00, 14:00-15:00"
             
    Exemplo de uso:
        >>> result = get_available_slots(week_offset=0, duration_hours=1.5)
        >>> print(result)
        SEG 08/06: 18:00-19:30, 20:30-22:00
        TER 09/06: 09:00-10:30, 15:00-16:30
    """
    try:
        now = datetime.now()
        week_start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
        week_start += timedelta(weeks=week_offset)
        week_end = week_start + timedelta(days=7)
        
        day_names = ["segunda", "terca", "quarta", "quinta", "sexta", "sabado", "domingo"]
        
        with get_mesain_session() as session:
            events = session.exec(
                CalendarEvent.__table__.select().where(
                    CalendarEvent.start_time >= week_start,
                    CalendarEvent.start_time < week_end,
                    CalendarEvent.status == "scheduled"
                )
            ).all()
        
        # Agrupar eventos por dia (0-6)
        daily_events = {i: [] for i in range(7)}
        for ev in events:
            day_idx = ev.start_time.weekday()
            daily_events[day_idx].append((ev.start_time, ev.end_time))
        
        # Encontrar slots livres em cada dia
        available = []
        for day_idx in range(7):
            events_today = sorted(daily_events[day_idx])
            
            # Horário comercial: 08:00 - 22:00
            day_start = week_start + timedelta(days=day_idx, hours=8)
            day_end = week_start + timedelta(days=day_idx, hours=22)
            
            slots = []
            cursor = day_start
            
            for ev_start, ev_end in events_today:
                if cursor + timedelta(hours=duration_hours) <= ev_start:
                    slots.append(f"{cursor.strftime('%H:%M')}-{ev_start.strftime('%H:%M')}")
                cursor = max(cursor, ev_end)
            
            # Último slot do dia
            if cursor + timedelta(hours=duration_hours) <= day_end:
                slots.append(f"{cursor.strftime('%H:%M')}-{day_end.strftime('%H:%M')}")
            
            if slots:
                day_name = day_names[day_idx].upper()
                date_str = (week_start + timedelta(days=day_idx)).strftime('%d/%m')
                available.append(f"{day_name} {date_str}: {', '.join(slots)}")
        
        if not available:
            return "Sem horarios disponiveis nesta semana para a duracao solicitada."
        
        return "\n".join(available)
        
    except Exception as e:
        logger.warning("Erro ao buscar horarios disponiveis: %s", str(e))
        return f"Erro ao buscar disponibilidade: {str(e)}"