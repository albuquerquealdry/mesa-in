"""Agente gerador de infograficos / mapas mentais via SLM local (LM Studio).

Schema estrutural puro (sem coordenadas espaciais). O layout e calculado
pelo frontend via Dagre.
"""

import json
import logging
from typing import List, Optional

from agno.agent import Agent
from pydantic import BaseModel, Field

from src.core.llm_factory import get_llm_model

logger = logging.getLogger(__name__)


class NodeData(BaseModel):
    label: str = Field(..., max_length=50)


class FlowNode(BaseModel):
    id: str
    label: str = Field(..., max_length=50)
    node_type: str = Field(
        default="leaf",
        description="Tipo: root, parent, leaf"
    )


class FlowEdge(BaseModel):
    id: str
    source: str
    target: str


class ReactFlowSchema(BaseModel):
    nodes: List[FlowNode] = []
    edges: List[FlowEdge] = []


SYSTEM_PROMPT: str = (
    "Voce e um gerador de mapas mentais estruturais. "
    "Sua tarefa e ler o escopo do estudo e quebra-lo em uma arvore hierarquica estrita de conceitos. "
    "Identifique o no raiz (root), os conceitos pilares (parent) e os detalhes operacionais (leaf). "
    "Cada no deve ter id unico (string simples como 'n1', 'n2', etc), label curto (max 50 chars) e node_type ('root', 'parent' ou 'leaf'). "
    "As edges conectam os nos formando uma arvore hierarquica clara. "
    "Retorne estritamente o JSON estrutural. NENHUM calculo de posicao. "
    "NENHUM texto adicional."
)

SYSTEM_PROMPT_DEEPEN: str = (
    "Voce e um gerador de mapas mentais estruturais. "
    "Aprofunde o conceito solicitado extraindo subconceitos e detalhes operacionais. "
    "Gere apenas os NOVOS nos filhos do conceito alvo e as edges que os conectam ao no pai. "
    "Cada no deve ter id unico, label curto (max 50 chars) e node_type ('parent' ou 'leaf'). "
    "Retorne estritamente o JSON estrutural. NENHUM calculo de posicao. "
    "NENHUM texto adicional."
)


def generate_infographic(text: str, deepen: bool = False) -> ReactFlowSchema:
    """Gera mapa mental a partir de texto usando SLM local.

    Args:
        text: Texto base para extracao de conceitos.
        deepen: Se True, usa prompt de aprofundamento.

    Returns:
        Schema estrutural com nodes e edges (sem coordenadas).
    """
    try:
        llm = get_llm_model(provider="local")
    except Exception as e:
        logger.error(
            "LM Studio indisponivel",
            extra={"error_type": type(e).__name__},
        )
        raise ConnectionError("Servidor LM Studio nao encontrado em http://127.0.0.1:1234")

    prompt = SYSTEM_PROMPT_DEEPEN if deepen else SYSTEM_PROMPT

    agent = Agent(
        model=llm,
        description=prompt,
        response_model=ReactFlowSchema,
        structured_outputs=True,
    )

    try:
        run_response = agent.run(message=text)
        result: ReactFlowSchema = run_response.content
        logger.info(
            "Infografico gerado",
            extra={"nodes": len(result.nodes), "edges": len(result.edges), "deepen": deepen},
        )
        return result
    except Exception as e:
        logger.error(
            "Falha na geracao do infografico",
            extra={"error_type": type(e).__name__},
            exc_info=True,
        )
        raise RuntimeError(f"Erro ao gerar infografico: {type(e).__name__}")


def expand_node(parent_label: str, context: str) -> ReactFlowSchema:
    """Expande um no gerando sub-nodes filhos via SLM local.

    Args:
        parent_label: Label do no a ser expandido.
        context: Contexto adicional do caderno.

    Returns:
        Novos nodes e edges para anexar ao grafo.
    """
    message = f"Expanda o conceito: {parent_label}\n\nContexto do caderno: {context[:500]}"
    return generate_infographic(message, deepen=True)
