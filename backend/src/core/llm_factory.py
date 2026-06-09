"""Factory para instanciacao de modelos LLM.

Segue o padrao Factory para permitir troca facil de providers
(Gemini, Local/LM Studio, etc).
"""

from typing import Union
from agno.models.google import Gemini
from agno.models.openai import OpenAIChat


def get_llm_model(provider: str = "gemini") -> Union[Gemini, OpenAIChat, None]:
    """Retorna instancia do modelo LLM baseado no provider.

    Args:
        provider: Nome do provider ("gemini", "local")

    Returns:
        Instancia do modelo configurado

    Raises:
        ValueError: Se provider nao for suportado
    """
    if provider == "gemini":
        return Gemini(id="gemini-2.5-flash")
    elif provider == "local":
        return OpenAIChat(
            base_url="http://127.0.0.1:1234/v1",
            api_key="lm-studio",
            id="qwen2.5-coder-7b-instruct-mlx",
        )
    else:
        raise ValueError(f"Provider nao suportado: {provider}")
