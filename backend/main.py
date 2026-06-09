"""Entry point da API FastAPI.

Configuracao segura seguindo OWASP API Security Top 10:
- CORS restrito
- Sem exposicao de docs em producao
- Logging estruturado
"""

import logging
import sys
from contextlib import asynccontextmanager

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.api.routers import scaffold
from src.api.routers import notebooks
from src.api.routers import chat
from src.api.routers import blocks
from src.api.routers import pages
from src.api.routers import graph
from src.api.routers import calendar
from src.api.routers import infographic
from src.api.routers import routine
from src.core.database import create_mesain_tables
import src.models.db_models  # noqa: F401 - registra tabelas no SQLModel.metadata

# Configuracao de logging JSON estruturado
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[logging.StreamHandler(sys.stdout)]
)

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Gerenciamento de lifecycle da aplicacao."""
    logger.info("Iniciando API Mesa-in")
    create_mesain_tables()
    logger.info("Tabelas do mesain.db criadas/verificadas")
    yield
    logger.info("Encerrando API Mesa-in")


# Configuracao do FastAPI
# OWASP API8: Sem docs expostos (docs_url=None, redoc_url=None)
app = FastAPI(
    title="Mesa-in API",
    description="API para organizacao de estudos com agentes LLM",
    version="0.1.0",
    docs_url=None,  # Desabilitado por seguranca
    redoc_url=None,  # Desabilitado por seguranca
    lifespan=lifespan
)

# OWASP API8: CORS restrito a origens conhecidas
# Em producao, configure apenas os dominios do Next.js
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Frontend Next.js
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registro de routers
app.include_router(scaffold.router, prefix="/api/v1")
app.include_router(notebooks.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")
app.include_router(blocks.router, prefix="/api/v1")
app.include_router(pages.router, prefix="/api/v1")
app.include_router(graph.router, prefix="/api/v1")
app.include_router(calendar.router, prefix="/api/v1")
app.include_router(infographic.router, prefix="/api/v1")
app.include_router(routine.router, prefix="/api/v1")


@app.get("/health", tags=["health"])
async def health_check() -> dict:
    """Endpoint de health check."""
    return {"status": "healthy", "version": "0.1.0"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,  # Desabilitado em producao
        log_level="info"
    )
