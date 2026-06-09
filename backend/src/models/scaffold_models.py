"""Schemas Pydantic para estruturacao de conteudo.

Interface entre Frontend, API e LLM para geracao de scaffolds
hierarquicos (Notebook > Pages > Blocks) agnosticos de dominio.
"""

from typing import List, Literal, Optional
from pydantic import BaseModel, Field, HttpUrl


class ScaffoldRequest(BaseModel):
    """Requisicao para geracao de scaffold de estudo.

    OWASP LLM01: Input limitado para prevencao de DoS/Prompt Injection.
    """
    topic: str = Field(
        ...,
        max_length=300,
        description="Topico principal para estruturacao do estudo"
    )


BlockType = Literal[
    "foundation",
    "reference",
    "reflection-prompt",
    "external-resource",
    "practical-exercise",
]


class ScaffoldBlock(BaseModel):
    """Bloco individual de uma pagina.

    Tipos:
    - foundation: Resumo tecnico fornecido pela IA.
    - reference: Indicacao de documentacao/livro/conceito para aprofundamento.
    - reflection-prompt: Pergunta direcionada ao usuario para ele responder.
    - external-resource: Link de documentacao ou artigo encontrado via web search.
    - practical-exercise: Link de laboratorio/CTF/repositorio de pratica.
    """
    type: BlockType = Field(
        ...,
        description="Tipo do bloco"
    )
    content: str = Field(
        default="",
        max_length=2000,
        description="Conteudo principal do bloco (texto da fundacao ou citacao)"
    )
    placeholder: str = Field(
        default="",
        max_length=500,
        description="Pergunta para reflection-prompt ou descricao curta para reference"
    )
    url: Optional[str] = Field(
        default="",
        max_length=2000,
        description="URL validada para blocos external-resource e practical-exercise"
    )
    trigger_moment: Optional[str] = Field(
        default="",
        max_length=300,
        description="Momento recomendado para consumir o recurso (ex: apos leitura do bloco acima)"
    )
    reading_priority: Optional[str] = Field(
        default=None,
        description="Prioridade de leitura para external-resource: read-now ou read-later"
    )
    resource_type: Optional[str] = Field(
        default=None,
        description="Tipo de recurso para external-resource: video, academic-paper, official-doc"
    )
    justification: Optional[str] = Field(
        default=None,
        max_length=300,
        description="Justificativa curta do porque este material foi selecionado"
    )


class ScaffoldPage(BaseModel):
    """Pagina (sub-topico) do scaffold.

    Cada pagina possui titulo proprio e uma lista ordenada de blocos.
    """
    title: str = Field(
        ...,
        max_length=300,
        description="Titulo do sub-topico"
    )
    blocks: List[ScaffoldBlock] = Field(
        default_factory=list,
        description="Blocos sequenciais da pagina"
    )


class ScaffoldResponse(BaseModel):
    """Resposta estruturada do agente organizador.

    OWASP LLM02: Output forcado via response_model para prevencao
    de Insecure Output Handling.
    """
    pages: List[ScaffoldPage] = Field(
        ...,
        description="Lista de paginas hierarquicas do caderno"
    )
