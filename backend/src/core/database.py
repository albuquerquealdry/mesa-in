"""Configuracao do banco de dados hibrido.

- mesain.db: Persistencia estruturada para o Frontend (sqlmodel).
- agent_memory.db: Memoria bruta do Agente (SqliteAgentStorage do Agno).
"""

import os
from sqlmodel import SQLModel, Session, create_engine

DB_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data")
os.makedirs(DB_DIR, exist_ok=True)

MESAIN_DB_URL = f"sqlite:///{os.path.join(DB_DIR, 'mesain.db')}"
AGENT_MEMORY_DB_FILE = os.path.join(DB_DIR, "agent_memory.db")

mesain_engine = create_engine(MESAIN_DB_URL, echo=False)


def create_mesain_tables() -> None:
    """Cria todas as tabelas do mesain.db."""
    SQLModel.metadata.create_all(mesain_engine)


def get_mesain_session() -> Session:
    """Retorna uma sessao do mesain.db para injecao de dependencia."""
    return Session(mesain_engine)
