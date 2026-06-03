"""Router da API para geracao de scaffolds.

OWASP API Security: Validacao de input, tratamento seguro de excecoes,
sanitizacao de logs.
"""

import logging
from typing import Dict, Any

from fastapi import APIRouter, HTTPException, status

from src.models.scaffold_models import ScaffoldRequest, ScaffoldResponse
from src.agents.scaffolder import generate_scaffold

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/scaffold", tags=["scaffold"])


@router.post(
    "/",
    response_model=ScaffoldResponse,
    status_code=status.HTTP_200_OK,
    summary="Gerar scaffold de estudo",
    description="Recebe um topico e retorna estrutura de estudo agnostica"
)
async def create_scaffold(request: ScaffoldRequest) -> ScaffoldResponse:
    """Endpoint para geracao de scaffold de estudo.

    Args:
        request: Requisicao contendo o topico

    Returns:
        Scaffold estruturado com blocos de conteudo

    Raises:
        HTTPException: 500 para erros internos (mensagem generica)
    """
    try:
        # OWASP LLM01: Input ja validado pelo Pydantic (max_length)
        logger.info(
            "Gerando scaffold",
            extra={"topic_length": len(request.topic)}
        )

        result: ScaffoldResponse = generate_scaffold(request.topic, session_id="default-session")

        logger.info(
            "Scaffold gerado com sucesso",
            extra={"pages_count": len(result.pages)}
        )

        return result

    except Exception as e:
        # OWASP API: Log do erro real, mensagem generica para cliente
        logger.error(
            "Erro na geracao de scaffold",
            extra={"error_type": type(e).__name__, "error_msg": str(e)},
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro interno ao processar requisicao"
        )
