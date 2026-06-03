"""Router da API para operacoes de paginas do Notebook.

Endpoints:
- PATCH /pages/{id}/status: atualiza progresso
- DELETE /pages/{id}: exclui pagina (SQLite + Weaviate)
- POST /notebooks/{notebook_id}/pages/agentic: gera nova pagina via IA
"""

import logging
from datetime import datetime, timezone
from typing import List, Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlmodel import Session

from src.core.database import get_mesain_session
from src.models.db_models import Notebook, NotebookPage, NotebookBlock
from src.agents.scaffolder import generate_single_page
from src.memory.knowledge_base import (
    get_weaviate_client,
    ingest_blocks,
    delete_blocks_by_page,
)

logger = logging.getLogger(__name__)

router = APIRouter(tags=["pages"])


class PageStatusUpdateRequest(BaseModel):
    """Requisicao para atualizar status de uma pagina."""
    status: Literal["pending", "in-progress", "completed"] = Field(
        ...,
        description="Novo status da pagina"
    )


class PageStatusResponse(BaseModel):
    """Resposta de atualizacao/delete de pagina."""
    id: str
    notebook_id: str
    title: str
    status: str
    completion_percentage: int
    updated_at: datetime


class PageDeleteResponse(BaseModel):
    """Resposta de exclusao de pagina."""
    page_id: str
    notebook_id: str
    blocks_deleted_sqlite: int
    blocks_deleted_weaviate: int
    completion_percentage: int


class BlockInPage(BaseModel):
    """Bloco retornado apos criacao de pagina."""
    id: str
    type: str
    content: str
    placeholder: str
    user_response: str = ""
    url: str = ""
    trigger_moment: str = ""
    sort_order: int


class PageCreateResponse(BaseModel):
    """Resposta de criacao agenica de pagina."""
    id: str
    notebook_id: str
    title: str
    status: str
    sort_order: int
    blocks: List[BlockInPage]
    completion_percentage: int


class AgenticPageRequest(BaseModel):
    """Requisicao para geracao agenica de uma nova pagina.

    OWASP LLM01: max_length para mitigar prompt injection/DoS.
    """
    focus: str = Field(..., max_length=300)


# --- PATCH /pages/{id}/status ---

@router.patch(
    "/pages/{page_id}/status",
    response_model=PageStatusResponse,
    summary="Atualizar status de progresso de uma pagina",
)
async def update_page_status(
    page_id: str,
    request: PageStatusUpdateRequest,
    db: Session = Depends(get_mesain_session),
) -> PageStatusResponse:
    """Atualiza status de aprendizado da pagina.

    Args:
        page_id: UUID da pagina.
        request: Payload com novo status.
        db: Sessao do banco.

    Returns:
        Pagina atualizada + percentual do notebook.
    """
    page = db.get(NotebookPage, page_id)
    if not page:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pagina nao encontrada"
        )

    page.status = request.status
    page.updated_at = datetime.now(timezone.utc)
    db.add(page)
    db.commit()
    db.refresh(page)

    notebook = db.get(Notebook, page.notebook_id)
    percentage = notebook.completion_percentage() if notebook else 0

    logger.info(
        "Status de pagina atualizado",
        extra={"page_id": page.id, "status": page.status},
    )

    return PageStatusResponse(
        id=page.id,
        notebook_id=page.notebook_id,
        title=page.title,
        status=page.status,
        completion_percentage=percentage,
        updated_at=page.updated_at,
    )


# --- DELETE /pages/{id} ---

@router.delete(
    "/pages/{page_id}",
    response_model=PageDeleteResponse,
    summary="Deletar pagina (SQLite + Weaviate)",
)
async def delete_page(
    page_id: str,
    db: Session = Depends(get_mesain_session),
) -> PageDeleteResponse:
    """Remove pagina e seus blocos do SQLite e do Weaviate."""
    page = db.get(NotebookPage, page_id)
    if not page:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pagina nao encontrada"
        )

    notebook_id = page.notebook_id
    blocks_count = len(page.blocks)

    # Deleta blocos filhos
    for block in list(page.blocks):
        db.delete(block)
    db.delete(page)
    db.commit()

    # Deleta do Weaviate
    weaviate_deleted = 0
    try:
        client = get_weaviate_client()
        weaviate_deleted = delete_blocks_by_page(client, page_id)
        client.close()
    except Exception as e:
        logger.warning(
            "Falha ao limpar pagina no Weaviate",
            extra={"page_id": page_id, "error_type": type(e).__name__},
        )

    notebook = db.get(Notebook, notebook_id)
    percentage = notebook.completion_percentage() if notebook else 0

    logger.info(
        "Pagina deletada",
        extra={
            "page_id": page_id,
            "blocks_sqlite": blocks_count,
            "blocks_weaviate": weaviate_deleted,
        },
    )

    return PageDeleteResponse(
        page_id=page_id,
        notebook_id=notebook_id,
        blocks_deleted_sqlite=blocks_count,
        blocks_deleted_weaviate=weaviate_deleted,
        completion_percentage=percentage,
    )


# --- POST /notebooks/{id}/pages/agentic ---

@router.post(
    "/notebooks/{notebook_id}/pages/agentic",
    response_model=PageCreateResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Gerar nova pagina via IA com contexto do notebook",
)
async def create_agentic_page(
    notebook_id: str,
    request: AgenticPageRequest,
    db: Session = Depends(get_mesain_session),
) -> PageCreateResponse:
    """Expande o notebook com uma nova pagina contextualizada.

    O agente recebe:
    - O titulo e objetivo do notebook.
    - Titulos de todas as paginas existentes.
    - Foundation de cada pagina (resumo ja produzido).

    Args:
        notebook_id: UUID do notebook.
        request: Payload com "focus" (direcionamento do usuario).
        db: Sessao do banco.

    Returns:
        Pagina recem-criada com seus blocos.
    """
    notebook = db.get(Notebook, notebook_id)
    if not notebook:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notebook nao encontrado"
        )

    # Monta contexto do notebook
    context_lines: List[str] = [
        f"Titulo do caderno: {notebook.title}",
        f"Objetivo: {notebook.objective}",
        "",
        "Paginas existentes:",
    ]
    for p in sorted(notebook.pages, key=lambda x: x.sort_order):
        foundation_snippet = ""
        for b in p.blocks:
            if b.block_type == "foundation":
                foundation_snippet = b.content[:200]
                break
        context_lines.append(f"- {p.title}: {foundation_snippet}")

    notebook_context = "\n".join(context_lines)

    try:
        result = generate_single_page(
            topic_focus=request.focus,
            notebook_context=notebook_context,
            session_id=notebook_id,
        )
    except Exception as e:
        logger.error(
            "Falha na geracao agenica de pagina",
            extra={"notebook_id": notebook_id, "error_type": type(e).__name__},
            exc_info=True,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro ao gerar nova pagina via IA"
        )

    if not result.pages:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="IA nao retornou paginas"
        )

    page_data = result.pages[0]
    sort_order = len(notebook.pages)

    new_page = NotebookPage(
        notebook_id=notebook_id,
        title=page_data.title,
        sort_order=sort_order,
    )
    db.add(new_page)
    db.commit()
    db.refresh(new_page)

    blocks_data: List[dict] = []
    for idx, block_data in enumerate(page_data.blocks):
        block = NotebookBlock(
            page_id=new_page.id,
            block_type=block_data.type,
            content=block_data.content,
            placeholder=block_data.placeholder,
            url=getattr(block_data, "url", "") or "",
            trigger_moment=getattr(block_data, "trigger_moment", "") or "",
            sort_order=idx,
        )
        db.add(block)
        db.commit()
        db.refresh(block)
        blocks_data.append({
            "type": block.block_type,
            "content": block.content,
            "placeholder": block.placeholder,
            "sort_order": block.sort_order,
            "page_id": new_page.id,
            "page_title": new_page.title,
        })

    # Ingestao no Weaviate
    try:
        client = get_weaviate_client()
        ingest_blocks(client, notebook_id, blocks_data)
        client.close()
    except Exception as e:
        logger.warning(
            "Ingestao Weaviate falhou para nova pagina",
            extra={"page_id": new_page.id, "error_type": type(e).__name__},
        )

    db.refresh(notebook)
    percentage = notebook.completion_percentage()

    logger.info(
        "Pagina agenica criada",
        extra={
            "notebook_id": notebook_id,
            "page_id": new_page.id,
            "blocks_count": len(page_data.blocks),
        },
    )

    blocks_out = [
        BlockInPage(
            id=b.id,
            type=b.block_type,
            content=b.content,
            placeholder=b.placeholder,
            user_response=b.user_response,
            url=b.url,
            trigger_moment=b.trigger_moment,
            sort_order=b.sort_order,
        )
        for b in sorted(new_page.blocks, key=lambda x: x.sort_order)
    ]

    return PageCreateResponse(
        id=new_page.id,
        notebook_id=notebook_id,
        title=new_page.title,
        status=new_page.status,
        sort_order=new_page.sort_order,
        blocks=blocks_out,
        completion_percentage=percentage,
    )
