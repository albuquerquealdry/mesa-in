"""Script de diagnostico da pipeline RAG (SQLite + Weaviate).

Uso: python scripts/diagnose_rag.py

Reporta:
- Status do servidor Weaviate (versao, modulos)
- Schema/colecoes existentes
- Notebooks no SQLite
- Contagem de blocos no Weaviate por notebook_id
- Divergencias entre SQLite e Weaviate
"""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from dotenv import load_dotenv
load_dotenv()

from sqlmodel import Session, select  # noqa: E402
from weaviate.classes.query import Filter  # noqa: E402

from src.core.database import mesain_engine  # noqa: E402
from src.models.db_models import Notebook, NotebookBlock  # noqa: E402
from src.memory.knowledge_base import (  # noqa: E402
    COLLECTION_NAME,
    get_weaviate_client,
    ensure_collection,
)


def _section(title: str) -> None:
    print()
    print("=" * 60)
    print(title)
    print("=" * 60)


def diagnose_weaviate_server(client) -> None:
    _section("1. Servidor Weaviate")
    try:
        ready = client.is_ready()
        print(f"  Ready: {ready}")

        meta = client.get_meta()
        print(f"  Versao: {meta.get('version')}")

        modules = meta.get("modules", {}) or {}
        google_mods = [m for m in modules if "google" in m.lower() or "gemini" in m.lower()]
        print(f"  Modulos Google/Gemini disponiveis: {google_mods}")
    except Exception as e:
        print(f"  ERRO ao consultar servidor: {type(e).__name__}: {e}")


def diagnose_collections(client) -> None:
    _section("2. Colecoes no Weaviate")
    try:
        collections = client.collections.list_all()
        print(f"  Total de colecoes: {len(collections)}")
        for name in collections:
            col = client.collections.get(name)
            count = col.aggregate.over_all(total_count=True).total_count
            print(f"   - {name}: {count} objetos")
    except Exception as e:
        print(f"  ERRO ao listar colecoes: {type(e).__name__}: {e}")


def diagnose_sqlite_notebooks() -> list:
    _section("3. Notebooks no SQLite")
    notebooks = []
    try:
        with Session(mesain_engine) as session:
            notebooks = session.exec(select(Notebook)).all()
            print(f"  Total de notebooks: {len(notebooks)}")
            for nb in notebooks:
                blocks_count = session.exec(
                    select(NotebookBlock).where(NotebookBlock.notebook_id == nb.id)
                ).all()
                print(f"   - {nb.id[:8]}... | '{nb.title[:40]}' | {len(blocks_count)} blocos")
    except Exception as e:
        print(f"  ERRO ao consultar SQLite: {type(e).__name__}: {e}")
    return notebooks


def diagnose_weaviate_per_notebook(client, notebooks) -> None:
    _section("4. Blocos no Weaviate por Notebook")
    if not client.collections.exists(COLLECTION_NAME):
        print(f"  Colecao {COLLECTION_NAME} nao existe. Tentando criar...")
        try:
            ensure_collection(client)
            print(f"  Colecao {COLLECTION_NAME} criada com sucesso.")
        except Exception as e:
            print(f"  ERRO ao criar colecao: {type(e).__name__}: {e}")
            return

    try:
        col = client.collections.get(COLLECTION_NAME)
        total_in_weaviate = col.aggregate.over_all(total_count=True).total_count
        print(f"  Total geral no Weaviate: {total_in_weaviate} blocos")
        print()

        for nb in notebooks:
            res = col.query.fetch_objects(
                filters=Filter.by_property("notebook_id").equal(nb.id),
                limit=200,
            )
            count = len(res.objects)
            sample = ""
            if count > 0:
                sample_content = res.objects[0].properties.get("content", "")
                sample = f" | sample: {sample_content[:50]}..."
            status = "OK" if count > 0 else "VAZIO"
            print(f"   [{status}] {nb.id[:8]}... | {count} blocos no Weaviate{sample}")
    except Exception as e:
        print(f"  ERRO ao buscar no Weaviate: {type(e).__name__}: {e}")


def main() -> None:
    print("Diagnostico RAG - Mesa-in")
    try:
        client = get_weaviate_client()
    except Exception as e:
        print(f"FALHA ao conectar ao Weaviate: {type(e).__name__}: {e}")
        return

    try:
        diagnose_weaviate_server(client)
        diagnose_collections(client)
        notebooks = diagnose_sqlite_notebooks()
        diagnose_weaviate_per_notebook(client, notebooks)
    finally:
        client.close()
        print()
        print("Diagnostico concluido.")


if __name__ == "__main__":
    main()
