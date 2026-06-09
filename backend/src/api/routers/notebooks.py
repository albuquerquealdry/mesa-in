"""Router da API para notebooks hierarquicos (Notebook > Page > Block).

OWASP API Security: Validacao de input, tratamento seguro de excecoes,
sanitizacao de logs.
"""

import logging
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from src.core.database import get_mesain_session
from src.models.db_models import Notebook, NotebookPage, NotebookBlock
from src.agents.scaffolder import generate_scaffold
from src.memory.knowledge_base import (
    get_weaviate_client,
    ingest_blocks,
    get_notebook_vector_status,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/notebooks", tags=["notebooks"])


# --- Schemas Pydantic para request/response ---

class AgenticScaffoldRequest(BaseModel):
    """Requisicao para geracao de scaffold agenico.

    OWASP LLM01: Input limitado para prevencao de DoS/Prompt Injection.
    """
    topic: str = Field(..., max_length=300)
    objective: str = Field(default="", max_length=300)


class BlockResponse(BaseModel):
    """Bloco de conteudo na resposta."""
    id: str
    type: str
    content: str
    placeholder: str
    user_response: str = ""
    url: str = ""
    trigger_moment: str = ""
    reading_priority: str = ""
    resource_type: str = ""
    justification: str = ""
    sort_order: int = 0


class PageResponse(BaseModel):
    """Pagina com seus blocos."""
    id: str
    title: str
    status: str = "pending"
    sort_order: int
    blocks: List[BlockResponse] = []


class NotebookDetailResponse(BaseModel):
    """Resposta de um notebook persistido com paginas e blocos."""
    id: str
    title: str
    objective: str
    created_at: datetime
    updated_at: datetime
    completion_percentage: int = 0
    pages: List[PageResponse] = []


class NotebookListItem(BaseModel):
    """Item da lista de notebooks."""
    id: str
    title: str
    objective: str
    created_at: datetime
    updated_at: datetime
    pages_count: int
    blocks_count: int


class AgenticScaffoldResponse(BaseModel):
    """Resposta da geracao agenica de scaffold."""
    notebook_id: str
    title: str
    objective: str
    pages: List[PageResponse]


class VectorStatusResponse(BaseModel):
    """Status de ingestao de um notebook no Weaviate."""
    notebook_id: str
    in_weaviate: bool
    count: int
    sample: str
    sqlite_blocks_count: int


class ReingestResponse(BaseModel):
    """Resposta da operacao de reingestao."""
    notebook_id: str
    ingested: int
    total_blocks: int


# --- Helpers ---

def _serialize_notebook(notebook: Notebook) -> NotebookDetailResponse:
    """Serializa um Notebook com paginas e blocos ordenados."""
    pages = sorted(notebook.pages, key=lambda p: p.sort_order)
    return NotebookDetailResponse(
        id=notebook.id,
        title=notebook.title,
        objective=notebook.objective,
        created_at=notebook.created_at,
        updated_at=notebook.updated_at,
        completion_percentage=notebook.completion_percentage(),
        pages=[
            PageResponse(
                id=p.id,
                title=p.title,
                status=p.status,
                sort_order=p.sort_order,
                blocks=[
                    BlockResponse(
                        id=b.id,
                        type=b.block_type,
                        content=b.content,
                        placeholder=b.placeholder,
                        user_response=b.user_response,
                        url=b.url,
                        trigger_moment=b.trigger_moment,
                        reading_priority=b.reading_priority,
                        resource_type=b.resource_type,
                        justification=b.justification,
                        sort_order=b.sort_order,
                    )
                    for b in sorted(p.blocks, key=lambda x: x.sort_order)
                ],
            )
            for p in pages
        ],
    )


def _ingest_to_weaviate(notebook: Notebook) -> None:
    """Ingere todos os blocos de todas as paginas no Weaviate.

    Falhas sao apenas logadas, nao bloqueiam a resposta da API.
    """
    try:
        blocks_data: List[dict] = []
        for page in sorted(notebook.pages, key=lambda p: p.sort_order):
            for block in sorted(page.blocks, key=lambda b: b.sort_order):
                blocks_data.append({
                    "type": block.block_type,
                    "content": block.content,
                    "placeholder": block.placeholder,
                    "sort_order": block.sort_order,
                    "page_id": page.id,
                    "page_title": page.title,
                })

        client = get_weaviate_client()
        ingested = ingest_blocks(client, notebook.id, blocks_data)
        client.close()
        logger.info(
            "Ingestao Weaviate concluida",
            extra={"notebook_id": notebook.id, "ingested": ingested, "total": len(blocks_data)},
        )
    except Exception as e:
        logger.warning(
            "Ingestao Weaviate falhou (SQLite permanece integro)",
            extra={"notebook_id": notebook.id, "error_type": type(e).__name__},
        )


# --- Endpoints ---

@router.post(
    "/agentic-scaffold",
    response_model=AgenticScaffoldResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Gerar scaffold hierarquico agenico"
)
async def create_agentic_scaffold(
    request: AgenticScaffoldRequest,
    db: Session = Depends(get_mesain_session)
) -> AgenticScaffoldResponse:
    """Gera scaffold com paginas + blocos via IA e persiste em SQLite + Weaviate."""
    try:
        logger.info(
            "Gerando scaffold agenico hierarquico",
            extra={"topic_length": len(request.topic)}
        )

        notebook = Notebook(
            agent_session_id="",  # preenchido apos criacao
            title=request.topic.upper(),
            objective=request.objective or "Estrutura gerada pela IA",
        )
        db.add(notebook)
        db.commit()
        db.refresh(notebook)

        # Atualiza session_id com o proprio UUID
        notebook.agent_session_id = notebook.id
        db.add(notebook)
        db.commit()

        # Gera scaffold via IA usando o notebook.id como session_id
        result = generate_scaffold(topic=request.topic, session_id=notebook.id)

        # Persiste paginas e blocos
        for page_idx, page_data in enumerate(result.pages):
            page = NotebookPage(
                notebook_id=notebook.id,
                title=page_data.title,
                sort_order=page_idx,
            )
            db.add(page)
            db.commit()
            db.refresh(page)

            for block_idx, block_data in enumerate(page_data.blocks):
                block = NotebookBlock(
                    page_id=page.id,
                    block_type=block_data.type,
                    content=block_data.content,
                    placeholder=block_data.placeholder,
                    url=getattr(block_data, "url", "") or "",
                    trigger_moment=getattr(block_data, "trigger_moment", "") or "",
                    reading_priority=getattr(block_data, "reading_priority", None) or "",
                    resource_type=getattr(block_data, "resource_type", None) or "",
                    justification=getattr(block_data, "justification", None) or "",
                    sort_order=block_idx,
                )
                db.add(block)

        db.commit()
        db.refresh(notebook)

        logger.info(
            "Scaffold agenico hierarquico persistido",
            extra={
                "notebook_id": notebook.id,
                "pages_count": len(result.pages),
            },
        )

        # Ingestao em background
        _ingest_to_weaviate(notebook)

        serialized = _serialize_notebook(notebook)
        return AgenticScaffoldResponse(
            notebook_id=notebook.id,
            title=notebook.title,
            objective=notebook.objective,
            pages=serialized.pages,
        )

    except Exception as e:
        db.rollback()
        logger.error(
            "Erro na geracao de scaffold agenico",
            extra={"error_type": type(e).__name__},
            exc_info=True,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro interno ao processar requisicao"
        )


@router.get(
    "/",
    response_model=List[NotebookListItem],
    summary="Listar notebooks"
)
async def list_notebooks(
    db: Session = Depends(get_mesain_session)
) -> List[NotebookListItem]:
    """Retorna lista de notebooks com contagens de paginas e blocos."""
    notebooks = db.exec(select(Notebook).order_by(Notebook.updated_at.desc())).all()
    items: List[NotebookListItem] = []
    for nb in notebooks:
        pages_count = len(nb.pages)
        blocks_count = sum(len(p.blocks) for p in nb.pages)
        items.append(NotebookListItem(
            id=nb.id,
            title=nb.title,
            objective=nb.objective,
            created_at=nb.created_at,
            updated_at=nb.updated_at,
            pages_count=pages_count,
            blocks_count=blocks_count,
        ))
    return items


@router.get(
    "/{notebook_id}",
    response_model=NotebookDetailResponse,
    summary="Obter notebook completo com paginas e blocos"
)
async def get_notebook(
    notebook_id: str,
    db: Session = Depends(get_mesain_session)
) -> NotebookDetailResponse:
    """Retorna o notebook completo com paginas ordenadas e blocos."""
    notebook = db.get(Notebook, notebook_id)
    if not notebook:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notebook nao encontrado"
        )
    return _serialize_notebook(notebook)


@router.get(
    "/{notebook_id}/vector-status",
    response_model=VectorStatusResponse,
    summary="Status de ingestao vetorial do notebook"
)
async def get_vector_status(
    notebook_id: str,
    db: Session = Depends(get_mesain_session)
) -> VectorStatusResponse:
    """Inspeciona se o notebook foi ingerido no Weaviate."""
    notebook = db.get(Notebook, notebook_id)
    if not notebook:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notebook nao encontrado"
        )

    sqlite_count = sum(len(p.blocks) for p in notebook.pages)

    try:
        client = get_weaviate_client()
        vector_status = get_notebook_vector_status(client, notebook_id)
        client.close()
    except Exception as e:
        logger.warning(
            "Falha ao consultar Weaviate em vector-status",
            extra={"notebook_id": notebook_id, "error_type": type(e).__name__},
        )
        vector_status = {"in_weaviate": False, "count": 0, "sample": ""}

    return VectorStatusResponse(
        notebook_id=notebook_id,
        in_weaviate=vector_status["in_weaviate"],
        count=vector_status["count"],
        sample=vector_status["sample"],
        sqlite_blocks_count=sqlite_count,
    )


@router.post(
    "/{notebook_id}/reingest",
    response_model=ReingestResponse,
    summary="Reingerir blocos do notebook no Weaviate"
)
async def reingest_notebook(
    notebook_id: str,
    db: Session = Depends(get_mesain_session)
) -> ReingestResponse:
    """Le paginas/blocos do SQLite e ingere no Weaviate (idempotente)."""
    notebook = db.get(Notebook, notebook_id)
    if not notebook:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notebook nao encontrado"
        )

    blocks_data: List[dict] = []
    for page in sorted(notebook.pages, key=lambda p: p.sort_order):
        for block in sorted(page.blocks, key=lambda b: b.sort_order):
            blocks_data.append({
                "type": block.block_type,
                "content": block.content,
                "placeholder": block.placeholder,
                "sort_order": block.sort_order,
                "page_id": page.id,
                "page_title": page.title,
            })

    try:
        client = get_weaviate_client()
        ingested = ingest_blocks(client, notebook_id, blocks_data)
        client.close()

        return ReingestResponse(
            notebook_id=notebook_id,
            ingested=ingested,
            total_blocks=len(blocks_data),
        )
    except Exception as e:
        logger.error(
            "Falha na reingestao",
            extra={"notebook_id": notebook_id, "error_type": type(e).__name__},
            exc_info=True,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro ao reingerir notebook no Weaviate"
        )
