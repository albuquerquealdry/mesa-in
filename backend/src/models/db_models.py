"""Modelos de dados para persistencia estruturada do Frontend.

Utiliza SQLModel (SQLAlchemy + Pydantic) para mapeamento ORM.
Hierarquia: Notebook 1:N NotebookPage 1:N NotebookBlock.
"""

import uuid
from datetime import datetime, timezone
from typing import List, Optional

from sqlmodel import SQLModel, Field, Relationship


def utcnow() -> datetime:
    """Retorna datetime UTC atual."""
    return datetime.now(timezone.utc)


def _new_uuid() -> str:
    return str(uuid.uuid4())


class Notebook(SQLModel, table=True):
    """Modelo de Notebook persistido para o Frontend.

    Cada Notebook esta vinculado a uma sessao de agente via agent_session_id
    e contem multiplas paginas hierarquicas.
    """
    __tablename__ = "notebooks"

    id: str = Field(
        default_factory=_new_uuid,
        primary_key=True,
        description="UUID do notebook"
    )
    agent_session_id: str = Field(
        ...,
        description="Chave que liga este caderno a memoria interna do agente no Agno"
    )
    title: str = Field(
        ...,
        max_length=300,
        description="Titulo do notebook"
    )
    objective: str = Field(
        default="",
        max_length=300,
        description="Objetivo do estudo"
    )
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)

    pages: List["NotebookPage"] = Relationship(back_populates="notebook")

    def completion_percentage(self) -> int:
        """Calcula o percentual de conclusao baseado no status das paginas.

        completed = 100%, in-progress = 50%, pending = 0%.
        """
        if not self.pages:
            return 0
        total = 0
        for p in self.pages:
            if p.status == "completed":
                total += 100
            elif p.status == "in-progress":
                total += 50
        return int(total / len(self.pages))


class NotebookPage(SQLModel, table=True):
    """Pagina (sub-topico) dentro de um Notebook.

    Relacionamento N:1 com Notebook e 1:N com NotebookBlock.
    """
    __tablename__ = "notebook_pages"

    id: str = Field(
        default_factory=_new_uuid,
        primary_key=True,
        description="UUID da pagina"
    )
    notebook_id: str = Field(
        ...,
        foreign_key="notebooks.id",
        description="FK para o notebook pai"
    )
    title: str = Field(
        ...,
        max_length=300,
        description="Titulo da pagina/sub-topico"
    )
    status: str = Field(
        default="pending",
        description="Status de aprendizado: pending, in-progress, completed"
    )
    sort_order: int = Field(default=0, description="Ordem de exibicao da pagina")
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)

    notebook: Optional[Notebook] = Relationship(back_populates="pages")
    blocks: List["NotebookBlock"] = Relationship(back_populates="page")


class UserGoal(SQLModel, table=True):
    """Metas e diretrizes do usuario para o Arquiteto de Rotinas.

    Armazena preferencias e objetivos que guiam a criacao de rotinas semanais.
    """
    __tablename__ = "user_goals"

    id: str = Field(
        default_factory=_new_uuid,
        primary_key=True,
        description="UUID da meta"
    )
    term: str = Field(
        ...,
        max_length=50,
        description="Horizonte temporal: short-term, long-term"
    )
    description: str = Field(
        ...,
        max_length=1000,
        description="Descricao detalhada da meta do usuario"
    )
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)


class CalendarEvent(SQLModel, table=True):
    """Evento de calendario para gestao de tempo.

    Representa atividades (estudo, trabalho, rotina) agendadas
    no calendario semanal interativo.
    """
    __tablename__ = "calendar_events"

    id: str = Field(
        default_factory=_new_uuid,
        primary_key=True,
        description="UUID do evento"
    )
    title: str = Field(
        ...,
        max_length=300,
        description="Titulo da atividade"
    )
    description: str = Field(
        default="",
        max_length=1000,
        description="Detalhes do que sera feito"
    )
    start_time: datetime = Field(
        ...,
        description="Inicio do evento"
    )
    end_time: datetime = Field(
        ...,
        description="Fim do evento"
    )
    event_type: str = Field(
        default="study",
        description="Tipo: study, work, routine"
    )
    status: str = Field(
        default="scheduled",
        description="Status: scheduled, completed, missed"
    )
    color: str = Field(
        default="#f3701e",
        max_length=7,
        description="Cor hex do evento"
    )
    pattern: str = Field(
        default="solid",
        description="Textura: solid, dashed, dotted"
    )
    is_recurring: bool = Field(
        default=False,
        description="Se o evento se repite"
    )
    recurrence_type: str = Field(
        default="none",
        description="Recorrencia: none, daily, weekly, biweekly, monthly"
    )
    recurrence_pattern: str = Field(
        default="",
        max_length=50,
        description="Dias da semana (ex: TUE,THU) ou padrao personalizado"
    )
    recurrence_end_date: Optional[datetime] = Field(
        default=None,
        description="Data final da recorrencia"
    )
    related_notebook_id: Optional[str] = Field(
        default=None,
        max_length=36,
        description="UUID opcional do notebook relacionado"
    )
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)


class NotebookBlock(SQLModel, table=True):
    """Bloco individual de conteudo dentro de uma pagina.

    Tipos suportados:
    - foundation: Texto base da IA (fundamento tecnico).
    - reference: Link/citacao para aprofundamento.
    - reflection-prompt: Pergunta para o usuario refletir e responder.
    - heading, bullet, empty-block: tipos legados (compatibilidade).
    """
    __tablename__ = "notebook_blocks"

    id: str = Field(
        default_factory=_new_uuid,
        primary_key=True,
        description="UUID do bloco"
    )
    page_id: str = Field(
        ...,
        foreign_key="notebook_pages.id",
        description="FK para a pagina pai"
    )
    block_type: str = Field(
        ...,
        description="Tipo do bloco: foundation, reference, reflection-prompt, external-resource, practical-exercise, custom-text, infographic, heading, bullet, empty-block"
    )
    content: str = Field(
        default="",
        max_length=2000,
        description="Conteudo do bloco gerado pela IA"
    )
    placeholder: str = Field(
        default="",
        max_length=500,
        description="Instrucao/pergunta para o usuario (reflection-prompt) ou descricao da referencia"
    )
    url: str = Field(
        default="",
        max_length=2000,
        description="URL para blocos external-resource e practical-exercise"
    )
    trigger_moment: str = Field(
        default="",
        max_length=300,
        description="Momento recomendado para consumir o recurso"
    )
    reading_priority: str = Field(
        default="",
        max_length=20,
        description="Prioridade de leitura para external-resource: read-now ou read-later"
    )
    resource_type: str = Field(
        default="",
        max_length=20,
        description="Tipo de recurso para external-resource: video, academic-paper, official-doc"
    )
    justification: str = Field(
        default="",
        max_length=300,
        description="Justificativa curta do porque este material foi selecionado"
    )
    user_response: str = Field(
        default="",
        max_length=5000,
        description="Resposta digitada pelo usuario (reflection-prompt)"
    )
    sort_order: int = Field(default=0, description="Ordem de exibicao do bloco")
    updated_at: datetime = Field(default_factory=utcnow)

    page: Optional[NotebookPage] = Relationship(back_populates="blocks")
