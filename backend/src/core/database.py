"""Configuracao do banco de dados hibrido.

- mesain.db: Persistencia estruturada para o Frontend (sqlmodel).
- agent_memory.db: Memoria bruta do Agente (SqliteAgentStorage do Agno).

Inclui auto-migracao que adiciona colunas faltantes sem perder dados.
"""

import logging
import os
from sqlmodel import SQLModel, Session, create_engine
from sqlalchemy import inspect, text

logger = logging.getLogger(__name__)

DB_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data")
os.makedirs(DB_DIR, exist_ok=True)

MESAIN_DB_URL = f"sqlite:///{os.path.join(DB_DIR, 'mesain.db')}"
AGENT_MEMORY_DB_FILE = os.path.join(DB_DIR, "agent_memory.db")

mesain_engine = create_engine(MESAIN_DB_URL, echo=False)


def _auto_migrate() -> None:
    """Adiciona colunas faltantes em tabelas existentes.

    Compara o schema do SQLModel com as colunas reais no SQLite.
    Se uma coluna do modelo nao existe na tabela, faz ALTER TABLE ADD COLUMN.
    Isso evita perda de dados ao adicionar novos campos.
    """
    insp = inspect(mesain_engine)
    existing_tables = set(insp.get_table_names())

    for table_name, table_obj in SQLModel.metadata.tables.items():
        if table_name not in existing_tables:
            continue

        existing_cols = {col["name"] for col in insp.get_columns(table_name)}
        model_cols = {col.name for col in table_obj.columns}

        missing_cols = model_cols - existing_cols
        for col_name in missing_cols:
            col_obj = table_obj.columns[col_name]
            col_type = str(col_obj.type).upper()

            default_clause = ""
            if col_obj.default is not None:
                val = col_obj.default.arg if hasattr(col_obj.default, "arg") else col_obj.default
                if isinstance(val, str):
                    default_clause = f" DEFAULT '{val}'"
                elif isinstance(val, bool):
                    default_clause = f" DEFAULT {1 if val else 0}"
                elif isinstance(val, (int, float)):
                    default_clause = f" DEFAULT {val}"
            elif col_obj.nullable or col_obj.foreign_keys:
                default_clause = " DEFAULT NULL"
            elif not col_obj.primary_key:
                default_clause = " DEFAULT ''"

            alter_sql = f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_type}{default_clause}"
            try:
                with mesain_engine.connect() as conn:
                    conn.execute(text(alter_sql))
                    conn.commit()
                logger.info(
                    "Coluna adicionada via auto-migracao",
                    extra={"table": table_name, "column": col_name, "type": col_type},
                )
            except Exception as e:
                logger.warning(
                    "Falha ao adicionar coluna",
                    extra={"table": table_name, "column": col_name, "error_type": type(e).__name__},
                )


def create_mesain_tables() -> None:
    """Cria tabelas inexistentes e faz auto-migracao de colunas faltantes."""
    SQLModel.metadata.create_all(mesain_engine)
    _auto_migrate()


def get_mesain_session() -> Session:
    """Retorna uma sessao do mesain.db para injecao de dependencia."""
    return Session(mesain_engine)
