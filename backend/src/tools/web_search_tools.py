"""Ferramentas centralizadas para busca web e pesquisa de conteúdo.

Todas as funções são fortemente tipadas com Type Hints e possuem docstrings
exaustivas no formato Google/Sphinx para instruir o LLM através do Agno.
"""

import logging
from typing import List, Dict, Any

from pydantic import BaseModel, Field, field_validator

logger = logging.getLogger(__name__)


class WebSearchResult(BaseModel):
    """Modelo Pydantic para resultado de busca web."""
    title: str = Field(..., description="Título do resultado")
    url: str = Field(..., description="URL completa do resultado")
    snippet: str = Field(..., description="Resumo curto do conteúdo")
    
    @field_validator('url')
    @classmethod
    def validate_url(cls, v: str) -> str:
        """Valida que a URL é válida."""
        if not v.startswith(('http://', 'https://')):
            raise ValueError(f"URL deve começar com http:// ou https://, recebido: {v}")
        return v


def search_web_resources(topic: str, max_results: int = 10) -> str:
    """Realiza busca web categorizada e retorna resultados formatados.
    
    Esta ferramenta executa buscas direcionadas em múltiplos pilares
    (videos, papers acadêmicos, documentações oficiais) para alimentar
    a curadoria de conteúdo multimídia.
    
    Args:
        topic: Termo de busca. Pode ser uma palavra-chave simples ou
               uma frase descritiva do tema.
        max_results: Número máximo de resultados por categoria (padrão: 10).
        
    Returns:
        str: String formatada com título, URL e snippet de cada resultado,
             agrupada por categoria. Categorias incluídas:
             - "VIDEOS (YouTube)": Vídeos educacionais do YouTube
             - "ACADEMIC PAPERS": Artigos acadêmicos (ArXiv, Scholar)
             - "OFFICIAL DOCS": Documentações oficiais
             - "GENERAL": Resultados gerais
             
             Se a busca falhar, retorna string vazia.
             
    Exemplo de uso:
        >>> result = search_web_resources("machine learning", max_results=5)
        >>> print(result)
        
        --- VIDEOS (YouTube) ---
        1. Introduction to Machine Learning
           URL: https://youtube.com/watch?v=xxx
           Learn the basics of ML...
           
        --- ACADEMIC PAPERS ---
        1. Attention Is All You Need
           URL: https://arxiv.org/abs/1706.03762
           The transformer architecture...
    """
    try:
        from ddgs import DDGS

        queries = {
            "VIDEOS (YouTube)": f"{topic} site:youtube.com",
            "ACADEMIC PAPERS": f"{topic} research paper OR arxiv OR scholar",
            "OFFICIAL DOCS": f"{topic} documentation OR official guide",
            "GENERAL": f"{topic}",
        }

        all_lines: list = []
        for category, query in queries.items():
            try:
                results = DDGS().text(query, max_results=max_results)
                if not results:
                    continue
                all_lines.append(f"\n--- {category} ---")
                for i, r in enumerate(results[:max_results], 1):
                    title = r.get("title", "")
                    href = r.get("href", "")
                    body = r.get("body", "")
                    all_lines.append(f"{i}. {title}\n   URL: {href}\n   {body}")
            except Exception as e:
                logger.warning("Erro na busca %s: %s", category, str(e))
                continue

        logger.info(
            "Web search categorizada concluida",
            extra={"topic": topic, "categories": len(queries)},
        )
        return "\n\n".join(all_lines)
        
    except ImportError:
        logger.warning("DuckDuckGo Search (ddgs) não disponível")
        return ""
    except Exception as e:
        logger.warning(
            "Web search falhou, scaffold sera gerado sem links externos",
            extra={"topic": topic, "error_type": type(e).__name__},
        )
        return ""


def validate_url(url: str) -> str:
    """Valida e normaliza uma URL.
    
    Esta ferramenta verifica se uma URL é válida e tenta normaliza-la
    adicionando https:// se necessário.
    
    Args:
        url: URL a ser validada. Pode estar com ou sem protocolo.
        
    Returns:
        str: URL normalizada com protocolo https://, ou mensagem de erro
             caso a URL seja inválida.
             
    Exemplo de uso:
        >>> validate_url("example.com/path")
        'https://example.com/path'
        
        >>> validate_url("ftp://invalid.com")
        'Erro: Protocolo não suportado. Use http:// ou https://'
    """
    url = url.strip()
    
    # Adicionar protocolo se ausente
    if not url.startswith(('http://', 'https://', 'ftp://')):
        url = f"https://{url}"
    
    # Validar protocolo
    if not url.startswith(('http://', 'https://')):
        return "Erro: Protocolo nao suportado. Use http:// ou https://"
    
    # Validação básica de formato
    from urllib.parse import urlparse
    try:
        parsed = urlparse(url)
        if not parsed.netloc or '.' not in parsed.netloc:
            return f"Erro: URL invalida: {url}"
        return url
    except Exception as e:
        return f"Erro ao processar URL: {str(e)}"