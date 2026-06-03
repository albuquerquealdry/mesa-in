"""Agente de Chat com RAG via Weaviate.

Implementa o KnowledgeChatAgent que consulta a base de conhecimento
vetorial para responder duvidas tecnicas contextualizadas.
Utiliza SqliteAgentStorage para manter historico por sessao.

A ferramenta de busca e construida via closure que captura o notebook_id
da requisicao, eliminando necessidade do LLM extrai-lo do texto.
"""

import logging
from typing import Callable, Optional

from agno.agent import Agent
from agno.storage.agent.sqlite import SqliteAgentStorage

from src.core.llm_factory import get_llm_model
from src.core.database import AGENT_MEMORY_DB_FILE
from src.memory.knowledge_base import get_weaviate_client, search_similar

logger = logging.getLogger(__name__)

SYSTEM_PROMPT: str = """Voce e um mentor tecnico senior. Ao responder, pesquise ativamente na base de conhecimento (Weaviate) para embasar sua resposta nos cadernos de estudo do usuario. Seja direto, tecnico e utilize formatacao Markdown para blocos de codigo. Nunca utilize emojis.

INSTRUCOES:
1. SEMPRE chame a ferramenta search_notebook_knowledge na primeira pergunta do usuario para buscar contexto no caderno atual.
2. Cite os conceitos encontrados nos cadernos do usuario para contextualizar a resposta.
3. Se a busca nao retornar resultados relevantes, responda com base no seu conhecimento geral, mas informe explicitamente que nao encontrou material no caderno.
4. Formate comandos e codigos com blocos de codigo Markdown.
5. Mantenha respostas concisas e tecnicas."""

_chat_storage = SqliteAgentStorage(
    table_name="chat_sessions",
    db_file=AGENT_MEMORY_DB_FILE,
    auto_upgrade_schema=True,
)


def _build_search_tool(notebook_id: Optional[str]) -> Callable[[str], str]:
    """Cria a ferramenta de busca com closure sobre notebook_id.

    Args:
        notebook_id: UUID do notebook ativo (filtro). None busca em toda a base.

    Returns:
        Funcao tool com docstring para registro no Agno.
    """

    def search_notebook_knowledge(query: str) -> str:
        """Busca na base de conhecimento (Weaviate) por trechos relevantes do caderno atual.

        Use esta ferramenta sempre que o usuario fizer uma pergunta sobre o conteudo do caderno.

        Args:
            query: Termos de busca relacionados a duvida do usuario.

        Returns:
            Texto formatado com os trechos encontrados ou mensagem informando ausencia.
        """
        logger.info(
            "Tool search_notebook_knowledge chamada",
            extra={"query": query[:80], "notebook_id": notebook_id},
        )

        try:
            client = get_weaviate_client()
            results = search_similar(
                client,
                query=query,
                notebook_id=notebook_id,
                limit=5,
            )
            client.close()
        except Exception as e:
            logger.error(
                "Falha na busca Weaviate no chat",
                extra={"error_type": type(e).__name__, "notebook_id": notebook_id},
                exc_info=True,
            )
            return "Erro ao consultar base de conhecimento."

        logger.info(
            "Tool search_notebook_knowledge resultados",
            extra={"count": len(results), "notebook_id": notebook_id},
        )

        if not results:
            return (
                "Nenhum resultado encontrado na base de conhecimento para este caderno. "
                "Informe ao usuario e responda com conhecimento geral."
            )

        output_parts = []
        for i, r in enumerate(results, 1):
            props = r.get("properties", {})
            content = props.get("content", "")
            block_type = props.get("block_type", "")
            distance = r.get("distance")

            if content:
                relevance = f" (relevancia: {1 - distance:.2f})" if distance is not None else ""
                output_parts.append(f"[{i}] [{block_type}]{relevance}: {content}")

        if output_parts:
            logger.info(
                "Tool retornou trechos",
                extra={"first_snippet": output_parts[0][:100]},
            )
            return "\n".join(output_parts)

        return "Nenhum conteudo relevante encontrado."

    return search_notebook_knowledge


def create_chat_agent(notebook_id: Optional[str] = None) -> Agent:
    """Factory para criar instancia do agente de chat com RAG.

    Args:
        notebook_id: UUID do notebook ativo (passado para a closure da tool).

    Returns:
        Agente configurado com modelo Gemini, storage persistente e ferramenta de busca.
    """
    llm_model = get_llm_model(provider="gemini")
    search_tool = _build_search_tool(notebook_id)

    return Agent(
        model=llm_model,
        description=SYSTEM_PROMPT,
        storage=_chat_storage,
        add_history_to_messages=True,
        read_chat_history=True,
        tools=[search_tool],
        show_tool_calls=True,
    )


def chat_with_agent(session_id: str, message: str, notebook_id: Optional[str] = None) -> str:
    """Processa uma mensagem do usuario via agente de chat com RAG.

    Args:
        session_id: ID da sessao (mesmo UUID do notebook).
        message: Mensagem do usuario.
        notebook_id: ID do notebook para filtrar busca no Weaviate.

    Returns:
        Resposta do agente.
    """
    logger.info(
        "Iniciando chat_with_agent",
        extra={"session_id": session_id, "notebook_id": notebook_id, "msg_len": len(message)},
    )

    agent = create_chat_agent(notebook_id=notebook_id)
    run_response = agent.run(message=message, session_id=session_id)

    content = run_response.content if isinstance(run_response.content, str) else str(run_response.content)

    logger.info(
        "Chat respondido",
        extra={"session_id": session_id, "reply_len": len(content)},
    )
    return content
