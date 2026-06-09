"""Router da API para geracao de infograficos via LM Studio.

OWASP LLM01: Input validado com max_length.
OWASP LLM02: Output validado via Pydantic response_model.
"""

import json
import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from src.core.database import get_mesain_session
from src.models.db_models import NotebookBlock, NotebookPage, _new_uuid
from src.agents.infographic_agent import generate_infographic, expand_node, ReactFlowSchema

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/infographic", tags=["infographic"])


class InfographicRequest(BaseModel):
    page_id: str = Field(..., max_length=36)
    topic: str = Field(..., max_length=500)
    insert_after_sort_order: int = Field(default=-1)
    deepen: bool = Field(default=False)


class ExpandNodeRequest(BaseModel):
    block_id: str = Field(..., max_length=36)
    node_label: str = Field(..., max_length=100)
    context: str = Field(default="", max_length=2000)


class InfographicResponse(BaseModel):
    block_id: str
    nodes_count: int
    edges_count: int


class ExpandResponse(BaseModel):
    new_nodes: list
    new_edges: list


def _update_block_content(db: Session, block_id: str, data: dict) -> NotebookBlock:
    """Atualiza o JSON de conteudo de um bloco infographic."""
    block = db.get(NotebookBlock, block_id)
    if not block:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bloco nao encontrado"
        )
    block.content = json.dumps(data, ensure_ascii=False)
    block.updated_at = datetime.now(timezone.utc)
    db.add(block)
    db.commit()
    db.refresh(block)
    return block


@router.post(
    "/generate",
    response_model=InfographicResponse,
    summary="Gerar mapa mental via LM Studio"
)
async def create_infographic(
    request: InfographicRequest,
    db: Session = Depends(get_mesain_session),
) -> InfographicResponse:
    page = db.get(NotebookPage, request.page_id)
    if not page:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pagina nao encontrada"
        )

    try:
        schema: ReactFlowSchema = generate_infographic(request.topic, deepen=request.deepen)
    except ConnectionError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="LM Studio indisponivel. Verifique se o servidor esta rodando na porta 1234."
        )
    except RuntimeError as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

    flow_json = json.dumps(schema.model_dump(), ensure_ascii=False)

    block = NotebookBlock(
        id=_new_uuid(),
        page_id=request.page_id,
        block_type="infographic",
        content=flow_json,
        placeholder=request.topic[:500],
        sort_order=request.insert_after_sort_order + 1,
    )
    db.add(block)

    existing_blocks = db.exec(
        select(NotebookBlock).where(
            NotebookBlock.page_id == request.page_id,
            NotebookBlock.sort_order > request.insert_after_sort_order,
            NotebookBlock.id != block.id,
        )
    ).all()
    for eb in existing_blocks:
        eb.sort_order += 1
        db.add(eb)

    db.commit()
    db.refresh(block)

    logger.info(
        "Bloco infografico criado",
        extra={"block_id": block.id, "nodes": len(schema.nodes), "edges": len(schema.edges)},
    )

    return InfographicResponse(
        block_id=block.id,
        nodes_count=len(schema.nodes),
        edges_count=len(schema.edges),
    )


@router.post(
    "/expand",
    response_model=ExpandResponse,
    summary="Expandir no do mapa mental"
)
async def expand_infographic_node(
    request: ExpandNodeRequest,
    db: Session = Depends(get_mesain_session),
) -> ExpandResponse:
    block = db.get(NotebookBlock, request.block_id)
    if not block:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bloco nao encontrado"
        )

    try:
        new_schema: ReactFlowSchema = expand_node(request.node_label, request.context)
    except ConnectionError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="LM Studio indisponivel."
        )
    except RuntimeError as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

    try:
        existing = json.loads(block.content) if block.content else {"nodes": [], "edges": []}
    except json.JSONDecodeError:
        existing = {"nodes": [], "edges": []}

    existing_max = 0
    for n in existing.get("nodes", []):
        try:
            nid = int(n.get("id", "0").replace("n", ""))
            if nid > existing_max:
                existing_max = nid
        except ValueError:
            pass

    remapped_nodes = []
    remapped_edges = []
    id_map = {}
    for i, node in enumerate(new_schema.nodes, start=existing_max + 1):
        new_id = f"n{i}"
        id_map[node.id] = new_id
        remapped_nodes.append({
            "id": new_id,
            "label": node.label,
            "node_type": node.node_type,
        })

    for edge in new_schema.edges:
        new_edge_id = f"e{id_map.get(edge.source, edge.source)}-{id_map.get(edge.target, edge.target)}"
        remapped_edges.append({
            "id": new_edge_id,
            "source": id_map.get(edge.source, edge.source),
            "target": id_map.get(edge.target, edge.target),
        })

    remapped_edges.append({
        "id": f"e-expand-{request.node_label[:10]}",
        "source": "root" if not existing.get("nodes") else existing["nodes"][0]["id"],
        "target": remapped_nodes[0]["id"] if remapped_nodes else "",
    })

    existing["nodes"].extend(remapped_nodes)
    existing["edges"].extend(remapped_edges)

    _update_block_content(db, request.block_id, existing)

    logger.info(
        "No expandido",
        extra={"block_id": request.block_id, "new_nodes": len(remapped_nodes)},
    )

    return ExpandResponse(
        new_nodes=remapped_nodes,
        new_edges=remapped_edges,
    )


@router.put(
    "/{block_id}/content",
    summary="Atualizar conteudo JSON do infografico"
)
async def update_infographic_content(
    block_id: str,
    data: dict,
    db: Session = Depends(get_mesain_session),
) -> dict:
    _update_block_content(db, block_id, data)
    return {"updated": block_id}
