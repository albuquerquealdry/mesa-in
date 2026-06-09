"""Pacote de ferramentas do backend para Tool Calling."""

from .calendar_tools import schedule_routine_events, get_calendar_events, get_available_slots
from .web_search_tools import search_web_resources, validate_url

__all__ = [
    "schedule_routine_events",
    "get_calendar_events",
    "get_available_slots",
    "search_web_resources",
    "validate_url",
]