"""Router da API para o Grafo de Conhecimento (Bussola).

Retorna nodes e edges em formato compativel com ReactFlow/XYFlow.

- Macro-nos = Notebooks.
- Sub-nos = Paginas (conectadas ao notebook pai).
- Arestas adicionais = similaridade semantica entre paginas (via Weaviate).
"""

import logging
from typing import List, Optional, Set, Tuple

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from src.core.database import get_mesain_session
from src.models.db_models import Notebook, NotebookPage
from src.memory.knowledge_base import get_weaviate_client, find_similar_pages

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/graph", tags=["graph"])


class GraphNode(BaseModel):
    """No do grafo (Notebook ou Pagina)."""
    id: str
    type: str = Field(..., description="notebook ou page")
    label: str
    completion_percentage: int = 0
    status: str = ""
    notebook_id: str = ""


class GraphEdge(BaseModel):
    """Aresta do grafo."""
    id: str
    source: str
    target: str
    kind: str = Field(..., description="hierarchy ou semantic")
    weight: float = 1.0


class GraphResponse(BaseModel):
    """Resposta do endpoint de grafo."""
    nodes: List[GraphNode]
    edges: List[GraphEdge]
    total_notebooks: int
    total_pages: int


@router.get(
    "/",
    response_model=GraphResponse,
    summary="Grafo de conhecimento (Notebooks + Paginas + conexoes semanticas)",
)
async def get_knowledge_graph(
    db: Session = Depends(get_mesain_session),
    similarity_limit: int = 3,
) -> GraphResponse:
    """Monta grafo hierarquico e semantico.

    Args:
        db: Sessao do banco.
        similarity_limit: Maximo de vizinhos semanticos por pagina (1-5).

    Returns:
        Nodes (notebooks + paginas) e edges (hierarquia + similaridade).
    """
    if similarity_limit < 1 or similarity_limit > 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="similarity_limit deve estar entre 1 e 5"
        )

    notebooks = db.exec(select(Notebook)).all()

    nodes: List[GraphNode] = []
    edges: List[GraphEdge] = []

    # Tracks para evitar arestas duplicadas (a,b) == (b,a)
    semantic_pairs: Set[Tuple[str, str]] = set()

    total_pages = 0

    # Tenta abrir o Weaviate (se falhar, grafo sai sem arestas semanticas)
    weaviate_client = None
    try:
        weaviate_client = get_weaviate_client()
    except Exception as e:
        logger.warning(
            "Weaviate indisponivel para grafo semantico",
            extra={"error_type": type(e).__name__},
        )

    for nb in notebooks:
        nb_percentage = nb.completion_percentage()
        nodes.append(GraphNode(
            id=f"notebook:{nb.id}",
            type="notebook",
            label=nb.title,
            completion_percentage=nb_percentage,
        ))

        for page in sorted(nb.pages, key=lambda p: p.sort_order):
            total_pages += 1
            page_percentage = {
                "completed": 100,
                "in-progress": 50,
                "pending": 0,
            }.get(page.status, 0)

            nodes.append(GraphNode(
                id=f"page:{page.id}",
                type="page",
                label=page.title,
                completion_percentage=page_percentage,
                status=page.status,
                notebook_id=nb.id,
            ))

            # Aresta hierarquica notebook -> page
            edges.append(GraphEdge(
                id=f"h:{nb.id}:{page.id}",
                source=f"notebook:{nb.id}",
                target=f"page:{page.id}",
                kind="hierarchy",
                weight=1.0,
            ))

            # Arestas semanticas entre paginas (distinta da hierarquia)
            if weaviate_client is not None:
                try:
                    similars = find_similar_pages(
                        client=weaviate_client,
                        query_text=page.title,
                        exclude_page_id=page.id,
                        limit=similarity_limit,
                    )
                    for sim in similars:
                        other_page_id = sim.get("page_id", "")
                        if not other_page_id:
                            continue
                        pair = tuple(sorted([page.id, other_page_id]))
                        if pair in semantic_pairs:
                            continue
                        semantic_pairs.add(pair)
                        distance = sim.get("distance") or 1.0
                        # weight maior quando mais similar (distancia menor)
                        weight = max(0.1, 1.0 - float(distance))
                        edges.append(GraphEdge(
                            id=f"s:{pair[0]}:{pair[1]}",
                            source=f"page:{pair[0]}",
                            target=f"page:{pair[1]}",
                            kind="semantic",
                            weight=round(weight, 3),
                        ))
                except Exception as e:
                    logger.warning(
                        "Falha ao buscar similaridade para pagina",
                        extra={
                            "page_id": page.id,
                            "error_type": type(e).__name__,
                        },
                    )

    if weaviate_client is not None:
        try:
            weaviate_client.close()
        except Exception:
            pass

    logger.info(
        "Grafo de conhecimento montado",
        extra={
            "notebooks": len(notebooks),
            "pages": total_pages,
            "edges": len(edges),
        },
    )

    return GraphResponse(
        nodes=nodes,
        edges=edges,
        total_notebooks=len(notebooks),
        total_pages=total_pages,
    )
