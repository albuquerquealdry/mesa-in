"""Router da API para atualizacao de blocos individuais.

Permite que o usuario salve sua resposta em blocos do tipo reflection-prompt
(autosave/commit do progresso de estudo).
"""

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlmodel import Session

from src.core.database import get_mesain_session
from src.models.db_models import NotebookBlock

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/blocks", tags=["blocks"])


class BlockUpdateRequest(BaseModel):
    """Requisicao para atualizar a resposta do usuario em um bloco.

    OWASP API3: Schema separado para update, sem permitir mass-assignment de
    campos sensiveis (page_id, block_type, etc).
    """
    user_response: str = Field(
        ...,
        max_length=5000,
        description="Resposta digitada pelo usuario para o bloco de reflexao"
    )


class BlockUpdateResponse(BaseModel):
    """Resposta da operacao de atualizacao."""
    id: str
    page_id: str
    block_type: str
    user_response: str
    updated_at: datetime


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
    """Persiste a resposta do usuario em um bloco do tipo reflection-prompt.

    Args:
        block_id: UUID do bloco a atualizar.
        request: Payload com user_response (max 5000 chars).
        db: Sessao do banco mesain.db.

    Returns:
        Bloco atualizado.

    Raises:
        HTTPException: 404 se bloco nao encontrado.
    """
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
