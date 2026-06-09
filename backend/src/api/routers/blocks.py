"""Router da API para atualizacao e reordenacao de blocos.

Permite que o usuario salve respostas, crie blocos customizados
e reordene blocos livremente.
"""

import logging
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from src.core.database import get_mesain_session
from src.models.db_models import NotebookBlock, _new_uuid

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/blocks", tags=["blocks"])


class BlockUpdateRequest(BaseModel):
    user_response: str = Field(
        ...,
        max_length=5000,
        description="Resposta digitada pelo usuario para o bloco de reflexao"
    )


class BlockUpdateResponse(BaseModel):
    id: str
    page_id: str
    block_type: str
    user_response: str
    updated_at: datetime


class BlockGenericUpdateRequest(BaseModel):
    content: Optional[str] = Field(default=None, max_length=5000)
    user_response: Optional[str] = Field(default=None, max_length=5000)


class ReorderRequest(BaseModel):
    block_ids: List[str] = Field(..., description="Lista de block IDs na nova ordem")


class CreateCustomBlockRequest(BaseModel):
    page_id: str = Field(..., max_length=36)
    content: str = Field(default="", max_length=5000)
    insert_after_sort_order: int = Field(default=-1)


class BlockCreateResponse(BaseModel):
    id: str
    page_id: str
    block_type: str
    content: str
    sort_order: int


@router.put(
    "/{block_id}",
    response_model=BlockUpdateResponse,
    summary="Atualizar resposta do usuario em um bloco",
)
async def update_block(
    block_id: str,
    request: BlockUpdateRequest,
    db: Session = Depends(get_mesain_session),
) -> BlockUpdateResponse:
    block = db.get(NotebookBlock, block_id)
    if not block:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bloco nao encontrado",
        )

    block.user_response = request.user_response
    block.updated_at = datetime.now(timezone.utc)
    db.add(block)
    db.commit()
    db.refresh(block)

    logger.info(
        "Bloco atualizado",
        extra={"block_id": block.id, "response_len": len(block.user_response)},
    )

    return BlockUpdateResponse(
        id=block.id,
        page_id=block.page_id,
        block_type=block.block_type,
        user_response=block.user_response,
        updated_at=block.updated_at,
    )


@router.patch(
    "/{block_id}/content",
    response_model=BlockUpdateResponse,
    summary="Atualizar conteudo generico de um bloco",
)
async def update_block_content(
    block_id: str,
    request: BlockGenericUpdateRequest,
    db: Session = Depends(get_mesain_session),
) -> BlockUpdateResponse:
    block = db.get(NotebookBlock, block_id)
    if not block:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bloco nao encontrado",
        )

    if request.content is not None:
        block.content = request.content
    if request.user_response is not None:
        block.user_response = request.user_response
    block.updated_at = datetime.now(timezone.utc)
    db.add(block)
    db.commit()
    db.refresh(block)

    return BlockUpdateResponse(
        id=block.id,
        page_id=block.page_id,
        block_type=block.block_type,
        user_response=block.user_response,
        updated_at=block.updated_at,
    )


@router.patch(
    "/pages/{page_id}/reorder",
    summary="Reordenar blocos de uma pagina",
)
async def reorder_blocks(
    page_id: str,
    request: ReorderRequest,
    db: Session = Depends(get_mesain_session),
) -> dict:
    for idx, block_id in enumerate(request.block_ids):
        block = db.get(NotebookBlock, block_id)
        if block and block.page_id == page_id:
            block.sort_order = idx
            db.add(block)
    db.commit()

    logger.info(
        "Blocos reordenados",
        extra={"page_id": page_id, "count": len(request.block_ids)},
    )
    return {"reordered": len(request.block_ids)}


@router.post(
    "/custom-text",
    response_model=BlockCreateResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Criar bloco de texto customizado",
)
async def create_custom_text_block(
    request: CreateCustomBlockRequest,
    db: Session = Depends(get_mesain_session),
) -> BlockCreateResponse:
    insert_after = request.insert_after_sort_order

    existing_blocks = db.exec(
        select(NotebookBlock).where(
            NotebookBlock.page_id == request.page_id,
            NotebookBlock.sort_order > insert_after,
        )
    ).all()
    for eb in existing_blocks:
        eb.sort_order += 1
        db.add(eb)

    block = NotebookBlock(
        id=_new_uuid(),
        page_id=request.page_id,
        block_type="custom-text",
        content=request.content,
        sort_order=insert_after + 1,
    )
    db.add(block)
    db.commit()
    db.refresh(block)

    logger.info(
        "Bloco custom-text criado",
        extra={"block_id": block.id, "page_id": request.page_id},
    )

    return BlockCreateResponse(
        id=block.id,
        page_id=block.page_id,
        block_type=block.block_type,
        content=block.content,
        sort_order=block.sort_order,
    )
