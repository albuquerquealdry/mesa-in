"""Base de Conhecimento Vetorial com Weaviate.

Gerencia a conexao e ingestao de documentos no Weaviate
utilizando o modulo text2vec-google para embeddings server-side.

OWASP LLM06: Credenciais NUNCA logadas. URLs sanitizadas.
OWASP LLM01: Inputs validados antes da ingestao.
"""

import logging
import os
import re
from typing import Any, Dict, List, Optional

import weaviate
from weaviate.classes.config import Configure, Property, DataType
from weaviate.classes.query import Filter

logger = logging.getLogger(__name__)

COLLECTION_NAME = "MesaInNotebooks"

# Regex para sanitizacao de logs: mascara IPs, chaves e tokens
_SENSITIVE_PATTERN = re.compile(
    r"(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})"
    r"|(AIza[A-Za-z0-9_-]{30,})"
    r"|(eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)",
    re.IGNORECASE,
)


def _sanitize_log(msg: str) -> str:
    """Mascara dados sensiveis em mensagens de log."""
    return _SENSITIVE_PATTERN.sub("[MASKED]", msg)


def _get_weaviate_url() -> str:
    """Retorna a URL do Weaviate a partir do .env."""
    url = os.getenv("WEAVIATE_URL", "")
    if not url:
        raise ValueError("WEAVIATE_URL nao configurada no .env")
    return url


def _get_google_api_key() -> str:
    """Retorna a Google API Key a partir do .env."""
    key = os.getenv("GOOGLE_API_KEY", "")
    if not key:
        raise ValueError("GOOGLE_API_KEY nao configurada no .env")
    return key


def get_weaviate_client() -> weaviate.WeaviateClient:
    """Cria e retorna um client conectado ao Weaviate.

    Returns:
        Client do Weaviate v4 conectado e pronto para uso.

    Raises:
        ValueError: Se variaveis de ambiente estao ausentes.
        ConnectionError: Se nao for possivel conectar.
    """
    url = _get_weaviate_url()
    api_key = _get_google_api_key()

    try:
        client = weaviate.connect_to_custom(
            http_host=url.replace("http://", "").replace("https://", "").split(":")[0],
            http_port=int(url.split(":")[-1].rstrip("/")),
            http_secure=url.startswith("https"),
            grpc_host=url.replace("http://", "").replace("https://", "").split(":")[0],
            grpc_port=50051,
            grpc_secure=url.startswith("https"),
            headers={"X-Google-Api-Key": api_key},
        )
        logger.info("Conexao com Weaviate estabelecida")
        return client
    except Exception as e:
        logger.error(
            "Falha ao conectar ao Weaviate",
            extra={"error_type": type(e).__name__, "sanitized": _sanitize_log(str(e))},
            exc_info=True,
        )
        raise ConnectionError(f"Erro ao conectar ao Weaviate: {type(e).__name__}")


def ensure_collection(client: weaviate.WeaviateClient) -> None:
    """Garante que a colecao MesaInNotebooks existe no Weaviate.

    Cria a colecao com o vectorizer text2vec-google se nao existir.

    Args:
        client: Client do Weaviate conectado.
    """
    if client.collections.exists(COLLECTION_NAME):
        logger.info(f"Colecao {COLLECTION_NAME} ja existe")
        return

    client.collections.create(
        name=COLLECTION_NAME,
        vectorizer_config=Configure.Vectorizer.text2vec_google_aistudio(
            model_id="gemini-embedding-001",
        ),
        properties=[
            Property(name="notebook_id", data_type=DataType.TEXT),
            Property(name="page_id", data_type=DataType.TEXT),
            Property(name="page_title", data_type=DataType.TEXT),
            Property(name="block_type", data_type=DataType.TEXT),
            Property(name="content", data_type=DataType.TEXT),
            Property(name="placeholder", data_type=DataType.TEXT),
            Property(name="sort_order", data_type=DataType.INT),
        ],
    )
    logger.info(f"Colecao {COLLECTION_NAME} criada com sucesso")


def ingest_blocks(
    client: weaviate.WeaviateClient,
    notebook_id: str,
    blocks: List[Dict[str, Any]],
) -> int:
    """Ingere blocos de scaffold no Weaviate como documentos vetoriais.

    Args:
        client: Client do Weaviate conectado.
        notebook_id: UUID do notebook no SQLite.
        blocks: Lista de dicionarios com keys: type, content, placeholder, sort_order.

    Returns:
        Numero de blocos ingeridos com sucesso.
    """
    ensure_collection(client)
    collection = client.collections.get(COLLECTION_NAME)

    ingested = 0
    for block in blocks:
        content = block.get("content", "")
        if not content and not block.get("placeholder", ""):
            continue

        try:
            collection.data.insert(
                properties={
                    "notebook_id": notebook_id,
                    "page_id": block.get("page_id", ""),
                    "page_title": block.get("page_title", ""),
                    "block_type": block.get("type", ""),
                    "content": content,
                    "placeholder": block.get("placeholder", ""),
                    "sort_order": block.get("sort_order", 0),
                },
            )
            ingested += 1
        except Exception as e:
            logger.warning(
                "Falha ao ingerir bloco no Weaviate",
                extra={
                    "notebook_id": notebook_id,
                    "block_type": block.get("type", ""),
                    "error_type": type(e).__name__,
                    "sanitized": _sanitize_log(str(e)),
                },
            )

    logger.info(
        "Ingestao no Weaviate concluida",
        extra={"notebook_id": notebook_id, "ingested": ingested, "total": len(blocks)},
    )
    return ingested


def find_similar_pages(
    client: weaviate.WeaviateClient,
    query_text: str,
    exclude_page_id: Optional[str] = None,
    limit: int = 5,
) -> List[Dict[str, Any]]:
    """Encontra paginas semanticamente similares a um texto.

    Util para construir arestas no grafo de conhecimento.

    Args:
        client: Client do Weaviate conectado.
        query_text: Texto base para busca de similaridade.
        exclude_page_id: ID de pagina a ignorar (geralmente a propria pagina).
        limit: Numero maximo de paginas similares retornadas.

    Returns:
        Lista de paginas agregadas (page_id, page_title, notebook_id, distance).
    """
    if not client.collections.exists(COLLECTION_NAME):
        return []

    collection = client.collections.get(COLLECTION_NAME)
    try:
        # Buscamos mais objetos do que paginas para depois agrupar
        results = collection.query.near_text(
            query=query_text,
            limit=limit * 6,
        )
        seen: Dict[str, Dict[str, Any]] = {}
        for obj in results.objects:
            props = obj.properties
            page_id = props.get("page_id", "")
            if not page_id or page_id == exclude_page_id:
                continue
            if page_id in seen:
                continue
            distance = obj.metadata.distance if obj.metadata else None
            seen[page_id] = {
                "page_id": page_id,
                "page_title": props.get("page_title", ""),
                "notebook_id": props.get("notebook_id", ""),
                "distance": distance,
            }
            if len(seen) >= limit:
                break
        return list(seen.values())
    except Exception as e:
        logger.warning(
            "Falha em find_similar_pages",
            extra={"error_type": type(e).__name__},
        )
        return []


def delete_blocks_by_page(
    client: weaviate.WeaviateClient,
    page_id: str,
) -> int:
    """Remove todos os blocos do Weaviate associados a uma pagina.

    Args:
        client: Client do Weaviate conectado.
        page_id: UUID da pagina cujos blocos devem ser removidos.

    Returns:
        Numero de objetos deletados.
    """
    if not client.collections.exists(COLLECTION_NAME):
        return 0

    collection = client.collections.get(COLLECTION_NAME)
    try:
        result = collection.data.delete_many(
            where=Filter.by_property("page_id").equal(page_id),
        )
        deleted = getattr(result, "successful", 0)
        logger.info(
            "Blocos deletados do Weaviate",
            extra={"page_id": page_id, "deleted": deleted},
        )
        return deleted
    except Exception as e:
        logger.warning(
            "Falha ao deletar blocos do Weaviate",
            extra={"page_id": page_id, "error_type": type(e).__name__},
        )
        return 0


def get_notebook_vector_status(
    client: weaviate.WeaviateClient,
    notebook_id: str,
) -> Dict[str, Any]:
    """Retorna status de ingestao de um notebook no Weaviate.

    Args:
        client: Client do Weaviate conectado.
        notebook_id: UUID do notebook.

    Returns:
        Dicionario com count, in_weaviate (bool) e sample do primeiro bloco.
    """
    if not client.collections.exists(COLLECTION_NAME):
        return {"in_weaviate": False, "count": 0, "sample": ""}

    collection = client.collections.get(COLLECTION_NAME)
    try:
        results = collection.query.fetch_objects(
            filters=Filter.by_property("notebook_id").equal(notebook_id),
            limit=200,
        )
        count = len(results.objects)
        sample = ""
        if count > 0:
            sample = str(results.objects[0].properties.get("content", ""))[:200]

        return {
            "in_weaviate": count > 0,
            "count": count,
            "sample": sample,
        }
    except Exception as e:
        logger.error(
            "Falha ao consultar status vetorial",
            extra={"notebook_id": notebook_id, "error_type": type(e).__name__},
            exc_info=True,
        )
        return {"in_weaviate": False, "count": 0, "sample": ""}


def search_similar(
    client: weaviate.WeaviateClient,
    query: str,
    notebook_id: Optional[str] = None,
    limit: int = 5,
) -> List[Dict[str, Any]]:
    """Busca documentos similares no Weaviate via similaridade vetorial.

    Args:
        client: Client do Weaviate conectado.
        query: Texto de busca.
        notebook_id: Filtro opcional por notebook.
        limit: Numero maximo de resultados.

    Returns:
        Lista de documentos com propriedades e score de similaridade.
    """
    ensure_collection(client)
    collection = client.collections.get(COLLECTION_NAME)

    filters = None
    if notebook_id:
        filters = Filter.by_property("notebook_id").equal(notebook_id)

    try:
        results = collection.query.near_text(
            query=query,
            limit=limit,
            filters=filters,
        )
        return [
            {
                "properties": obj.properties,
                "distance": obj.metadata.distance if obj.metadata else None,
            }
            for obj in results.objects
        ]
    except Exception as e:
        logger.error(
            "Falha na busca vetorial",
            extra={"error_type": type(e).__name__, "sanitized": _sanitize_log(str(e))},
            exc_info=True,
        )
        return []
