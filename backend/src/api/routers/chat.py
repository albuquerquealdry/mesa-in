"""Router da API para chat interativo com RAG.

OWASP API Security: Validacao de input, tratamento seguro de excecoes,
sanitizacao de logs.
"""

import logging
from typing import Optional

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from src.agents.chat_agent import chat_with_agent

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatRequest(BaseModel):
    """Requisicao de chat com o agente.

    OWASP LLM01: Input limitado para prevencao de DoS/Prompt Injection.
    """
    session_id: str = Field(
        ...,
        max_length=64,
        description="UUID da sessao (mesmo ID do notebook)"
    )
    message: str = Field(
        ...,
        max_length=1000,
        description="Mensagem do usuario"
    )
    notebook_id: Optional[str] = Field(
        default=None,
        max_length=64,
        description="UUID do notebook para filtrar busca no Weaviate"
    )


class ChatResponse(BaseModel):
    """Resposta do agente de chat."""
    reply: str


@router.post(
    "/",
    response_model=ChatResponse,
    status_code=status.HTTP_200_OK,
    summary="Chat com agente RAG",
    description="Envia mensagem ao agente de chat com acesso a base de conhecimento Weaviate"
)
async def send_chat_message(request: ChatRequest) -> ChatResponse:
    """Endpoint para chat interativo com RAG.

    Args:
        request: Requisicao contendo session_id, mensagem e notebook_id opcional

    Returns:
        Resposta do agente com base no historico e conhecimento

    Raises:
        HTTPException: 500 para erros internos (mensagem generica)
    """
    try:
        logger.info(
            "Processando mensagem de chat",
            extra={
                "session_id": request.session_id,
                "message_length": len(request.message),
            }
        )

        reply = chat_with_agent(
            session_id=request.session_id,
            message=request.message,
            notebook_id=request.notebook_id,
        )

        logger.info(
            "Resposta de chat gerada",
            extra={
                "session_id": request.session_id,
                "reply_length": len(reply),
            }
        )

        return ChatResponse(reply=reply)

    except Exception as e:
        logger.error(
            "Erro no processamento de chat",
            extra={
                "session_id": request.session_id,
                "error_type": type(e).__name__,
            },
            exc_info=True,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro interno ao processar requisicao"
        )
