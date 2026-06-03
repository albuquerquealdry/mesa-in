"""Factory para instanciacao de modelos LLM.

Segue o padrao Factory para permitir troca facil de providers
(Gemini, Local/Ollama, etc).
"""

from typing import Union
from agno.models.google import Gemini


def get_llm_model(provider: str = "gemini") -> Union[Gemini, None]:
    """Retorna instancia do modelo LLM baseado no provider.

    Args:
        provider: Nome do provider ("gemini" ou "local")

    Returns:
        Instancia do modelo configurado

    Raises:
        ValueError: Se provider nao for suportado
        NotImplementedError: Se provider local for solicitado
    """
    if provider == "gemini":
        return Gemini(id="gemini-2.5-flash")
    elif provider == "local":
        raise NotImplementedError("Suporte a Ollama/Local sera ativado em breve")
    else:
        raise ValueError(f"Provider nao suportado: {provider}")
