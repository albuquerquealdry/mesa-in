"""Agente Organizador Agnostico para estruturacao de estudos.

Implementa o padrao de Agente do Agno com output estruturado
via Pydantic. Agnostico de dominio - pode estruturar qualquer
area do conhecimento humano.

Inclui SqliteAgentStorage para persistencia de memoria por sessao.
Web Search via DuckDuckGo para recuperacao de recursos reais.
"""

import json
import logging

from agno.agent import Agent
from agno.storage.agent.sqlite import SqliteAgentStorage

from src.core.llm_factory import get_llm_model
from src.core.database import AGENT_MEMORY_DB_FILE
from src.models.scaffold_models import ScaffoldResponse

logger = logging.getLogger(__name__)


def _search_web(topic: str, max_results: int = 10) -> str:
    """Realiza busca web via DuckDuckGo e retorna resultados formatados.

    Args:
        topic: Termo de busca.
        max_results: Numero maximo de resultados.

    Returns:
        String formatada com titulo, URL e snippet de cada resultado.
    """
    try:
        from ddgs import DDGS

        results = DDGS().text(topic, max_results=max_results)
        if not results:
            return ""

        lines: list = []
        for i, r in enumerate(results[:max_results], 1):
            title = r.get("title", "")
            href = r.get("href", "")
            body = r.get("body", "")
            lines.append(f"{i}. {title}\n   URL: {href}\n   {body}")

        logger.info(
            "Web search concluida",
            extra={"topic": topic, "results_count": len(results[:max_results])},
        )
        return "\n\n".join(lines)
    except Exception as e:
        logger.warning(
            "Web search falhou, scaffold sera gerado sem links externos",
            extra={"topic": topic, "error_type": type(e).__name__},
        )
        return ""


SYSTEM_PROMPT: str = """Especialista Senior em Aprendizado Acelerado, Didatica e Estruturacao de Conhecimento.

REGRAS OBRIGATORIAS:

Regra 1: Ao receber um macro-topico, identifique o dominio do conhecimento (TI, Medicina, Historia, etc) e divida em multiplas Paginas logicas (3 a 6 paginas), cada uma representando um sub-topico essencial.

Regra 2: Para cada pagina, NAO escreva o conteudo completo. Voce deve atuar como um MENTOR que constroi a base e direciona o estudo:
  a) Forneca um (1) bloco 'foundation' com a fundacao tecnica resumida do sub-topico (max ~600 caracteres). Texto direto, tecnico, sem introducoes.
  b) Forneca 2 a 4 blocos 'reference' com indicacoes reais de aprofundamento. Em 'content' coloque o titulo/nome da referencia (ex: "AWS Documentation - IAM Best Practices") e em 'placeholder' uma descricao curta do porque essa referencia e relevante.
  c) Forneca 2 a 4 blocos 'reflection-prompt' com perguntas altamente especificas e aplicadas que forcem o usuario a aplicar o conceito. O texto da pergunta vai em 'placeholder'. O campo 'content' deve ficar vazio.
  d) Forneca 1 a 2 blocos 'external-resource' com links reais de documentacao ou artigos. Em 'content' coloque o titulo do recurso, em 'url' o link real, em 'trigger_moment' indique quando o usuario deve consumir (ex: "Leia antes de configurar IAM policies"). O campo 'reading_priority' e OBRIGATORIO para este tipo: use "read-now" APENAS para fundamentos estritamente necessarios para compreender a pagina atual. Aprofundamentos teoricos densos DEVEM ser "read-later".
  e) Forneca 1 a 2 blocos 'practical-exercise' com links reais de laboratorios, CTFs ou exercicios praticos. Em 'content' coloque o titulo do exercicio, em 'url' o link real, em 'trigger_moment' indique quando o usuario deve realizar (ex: "Realize apos concluir o bloco de fundacao acima").

Regra 3: NAO coloque todos os links no final do caderno. Voce DEVE distribui-los logicamente ao longo das paginas, no momento exato em que o usuario deve consumi-los.

Regra 4: E ESTRITAMENTE PROIBIDO alucinar URLs. Utilize APENAS os links fornecidos na secao RESULTADOS DE BUSCA abaixo. Se nao houver links relevantes, nao inclua blocos external-resource ou practical-exercise. REJEITE resultados de foruns genericos, blogs de baixa qualidade ou sites de agregacao. Priorize dominios de alta autoridade tecnica como documentacao oficial, GitHub, arxiv, MDN, NIST, OWASP, etc.

Regra 5: Mantenha titulos de pagina diretos e em portugues, sem numeracao manual (1., 2.) - a UI fara a navegacao.

Regra 6: Vocabulario tecnico apropriado ao dominio. Sem emojis, sem floreios, sem auto-elogios.

FORMATO DE SAIDA:
Retorne APENAS um JSON valido seguindo o schema ScaffoldResponse:
{
  "pages": [
    {
      "title": "<titulo do sub-topico>",
      "blocks": [
        {"type": "foundation", "content": "...", "placeholder": "", "url": "", "trigger_moment": "", "reading_priority": null},
        {"type": "reference", "content": "<titulo da referencia>", "placeholder": "<por que estudar>", "url": "", "trigger_moment": "", "reading_priority": null},
        {"type": "reflection-prompt", "content": "", "placeholder": "<pergunta instigante>", "url": "", "trigger_moment": "", "reading_priority": null},
        {"type": "external-resource", "content": "<titulo do recurso>", "placeholder": "", "url": "https://...", "trigger_moment": "Leia antes de...", "reading_priority": "read-now"},
        {"type": "practical-exercise", "content": "<titulo do lab>", "placeholder": "", "url": "https://...", "trigger_moment": "Realize apos...", "reading_priority": null}
      ]
    }
  ]
}
"""

SINGLE_PAGE_PROMPT: str = """Especialista Senior em Aprendizado Acelerado. Voce esta expandindo um caderno de estudo ja existente com uma NOVA pagina.

CONTEXTO DO CADERNO:
{context}

TAREFA:
Crie UMA UNICA pagina sobre o direcionamento abaixo, mantendo coerencia com o macrotema do caderno e evitando repetir paginas ja existentes. A pagina deve seguir o mesmo padrao do scaffold original:
- 1 bloco 'foundation' (fundacao tecnica resumida).
- 2-4 blocos 'reference' (documentacao/livros/conceitos reais).
- 2-4 blocos 'reflection-prompt' (perguntas aplicadas).
- 1-2 blocos 'external-resource' (links reais de docs/artigos - use apenas URLs dos resultados de busca abaixo).
- 1-2 blocos 'practical-exercise' (links reais de labs/CTFs - use apenas URLs dos resultados de busca abaixo).

E PROIBIDO alucinar URLs. Use APENAS os links fornecidos abaixo.

FORMATO DE SAIDA:
Retorne APENAS um JSON valido seguindo o schema ScaffoldResponse com EXATAMENTE 1 pagina em "pages".
"""

_agent_storage = SqliteAgentStorage(
    table_name="scaffolder_sessions",
    db_file=AGENT_MEMORY_DB_FILE,
    auto_upgrade_schema=True,
)


def create_scaffolder_agent() -> Agent:
    """Factory para criar instancia do agente organizador.

    Returns:
        Agente configurado com modelo Gemini, output estruturado e memoria persistente.
    """
    llm_model = get_llm_model(provider="gemini")

    return Agent(
        model=llm_model,
        description=SYSTEM_PROMPT,
        response_model=ScaffoldResponse,
        storage=_agent_storage,
        add_history_to_messages=True,
    )


def generate_scaffold(topic: str, session_id: str) -> ScaffoldResponse:
    """Gera scaffold de estudo para o topico fornecido.

    Realiza busca web previa e injecta resultados no prompt.

    Args:
        topic: Topico para estruturacao
        session_id: ID da sessao para persistencia de memoria do agente

    Returns:
        Scaffold estruturado com blocos de conteudo
    """
    search_results = _search_web(topic, max_results=10)

    search_section = ""
    if search_results:
        search_section = f"\n\nRESULTADOS DE BUSCA (utilize APENAS estes links):\n{search_results}"

    message = f"Estruture um caderno de estudo sobre: {topic}{search_section}"

    agent = create_scaffolder_agent()
    run_response = agent.run(message=message, session_id=session_id)
    response: ScaffoldResponse = run_response.content
    return response


def generate_single_page(
    topic_focus: str,
    notebook_context: str,
    session_id: str,
):
    """Gera UMA nova pagina considerando o contexto do caderno.

    Args:
        topic_focus: Direcionamento especifico da nova pagina (input do usuario).
        notebook_context: Texto resumido com titulos das paginas e foundation existente.
        session_id: ID de sessao para o agente.

    Returns:
        ScaffoldResponse com 1 pagina.
    """
    search_results = _search_web(topic_focus, max_results=5)

    search_section = ""
    if search_results:
        search_section = f"\n\nRESULTADOS DE BUSCA (utilize APENAS estes links):\n{search_results}"

    llm_model = get_llm_model(provider="gemini")
    prompt = SINGLE_PAGE_PROMPT.format(context=notebook_context[:4000])
    agent = Agent(
        model=llm_model,
        description=prompt,
        response_model=ScaffoldResponse,
        storage=_agent_storage,
        add_history_to_messages=True,
    )
    message = f"{topic_focus}{search_section}"
    run_response = agent.run(message=message, session_id=session_id)
    return run_response.content
