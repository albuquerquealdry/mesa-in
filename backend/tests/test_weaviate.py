"""Testes de integracao com o Weaviate.

Valida conexao, criacao de colecao, ingestao e busca vetorial.
Execucao: pytest tests/test_weaviate.py -v -s
"""

import os
import uuid

import pytest
from dotenv import load_dotenv

load_dotenv()

from src.memory.knowledge_base import (
    COLLECTION_NAME,
    get_weaviate_client,
    ensure_collection,
    ingest_blocks,
    search_similar,
)


@pytest.fixture(scope="module")
def weaviate_client():
    """Fixture que fornece um client Weaviate conectado."""
    url = os.getenv("WEAVIATE_URL")
    if not url:
        pytest.skip("WEAVIATE_URL nao configurada no .env")

    try:
        client = get_weaviate_client()
        yield client
    except ConnectionError:
        pytest.skip("Weaviate nao acessivel em " + url)
    finally:
        try:
            client.close()
        except Exception:
            pass


def test_conexao_weaviate(weaviate_client):
    """Valida que o client consegue se conectar ao Weaviate."""
    assert weaviate_client.is_ready(), "Weaviate nao esta ready"


def test_criacao_colecao(weaviate_client):
    """Valida que a colecao MesaInNotebooks pode ser criada."""
    # Remove colecao existente para teste limpo
    if weaviate_client.collections.exists(COLLECTION_NAME):
        weaviate_client.collections.delete(COLLECTION_NAME)

    ensure_collection(weaviate_client)
    assert weaviate_client.collections.exists(COLLECTION_NAME)


def test_ingestao_blocos(weaviate_client):
    """Valida ingestao de blocos mockados no Weaviate."""
    notebook_id = str(uuid.uuid4())
    blocks = [
        {"type": "heading", "content": "Teste de Seguranca em Kubernetes", "placeholder": "", "sort_order": 0},
        {"type": "bullet", "content": "RBAC e controle de acesso", "placeholder": "", "sort_order": 1},
        {"type": "empty-block", "content": "", "placeholder": "Descreva o processo de enumeracao...", "sort_order": 2},
    ]

    ingested = ingest_blocks(weaviate_client, notebook_id, blocks)
    assert ingested == 3, f"Esperado 3 blocos ingeridos, obtido {ingested}"


def test_busca_similar(weaviate_client):
    """Valida busca vetorial por similaridade."""
    # Aguarda indexacao
    import time
    time.sleep(2)

    results = search_similar(
        weaviate_client,
        query="seguranca kubernetes",
        limit=3,
    )
    assert len(results) > 0, "Busca vetorial retornou 0 resultados"
    assert "properties" in results[0], "Resultado sem propriedades"
    assert "content" in results[0]["properties"], "Resultado sem content"
