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
from src.tools.web_search_tools import search_web_resources

logger = logging.getLogger(__name__)


SYSTEM_PROMPT: str = """Especialista Senior em Aprendizado Acelerado, Didatica e Curadoria Multimidia.

REGRAS OBRIGATORIAS:

Regra 1: Ao receber um macro-topico, identifique o dominio do conhecimento (TI, Medicina, Historia, etc) e divida em multiplas Paginas logicas (3 a 6 paginas), cada uma representando um sub-topico essencial.

Regra 2: Para cada pagina, NAO escreva o conteudo completo. Voce deve atuar como um MENTOR que constroi a base e direciona o estudo:
  a) Forneca um (1) bloco 'foundation' com a fundacao tecnica resumida do sub-topico (max ~600 caracteres). Texto direto, tecnico, sem introducoes.
  b) Forneca 2 a 4 blocos 'reference' com indicacoes reais de aprofundamento. Em 'content' coloque o titulo/nome da referencia e em 'placeholder' uma descricao curta do porque essa referencia e relevante.
  c) Forneca 2 a 4 blocos 'reflection-prompt' com perguntas altamente especificas e aplicadas que forcem o usuario a aplicar o conceito. O texto da pergunta vai em 'placeholder'. O campo 'content' deve ficar vazio.
  d) Forneca 1 a 3 blocos 'external-resource' com links reais categorizados em TRES pilares multimidia. Para CADA bloco external-resource os campos 'reading_priority' e 'resource_type' sao OBRIGATORIOS, e 'justification' e obrigatorio (frase curta explicando o valor do material):

     PILAR 1 - VIDEO (resource_type: "video"):
     - Busque em site:youtube.com focando em canais de conferencias, talks tecnicas e tutoriais consolidados.
     - Em 'content' coloque o titulo do video. Em 'url' o link do YouTube.

     PILAR 2 - ACADEMIC PAPER (resource_type: "academic-paper"):
     - Busque em repositorios academicos: arxiv.org, scholar.google.com, repositorios de universidades e papers de pesquisa consolidados.
     - Em 'content' coloque o titulo do paper/artigo. Em 'url' o link direto.

     PILAR 3 - OFFICIAL DOC (resource_type: "official-doc"):
     - Busque em documentacoes oficiais da tecnologia (ex: docs.aws.amazon.com, kubernetes.io, developer.mozilla.org, nist.gov, owasp.org).
     - Em 'content' coloque o titulo da documentacao. Em 'url' o link direto.

     Para TODOS external-resource:
     - 'reading_priority': "read-now" para fundamentos estritamente necessarios. "read-later" para aprofundamentos densos.
     - 'justification': frase curta (max 150 chars) explicando o valor especifico deste material para a pagina.
     - 'trigger_moment': quando o usuario deve consumir (ex: "Assista antes de comecar o laboratorio").

  e) Forneca 1 a 2 blocos 'practical-exercise' com links reais de laboratorios, CTFs ou exercicios praticos. Em 'content' coloque o titulo do exercicio, em 'url' o link real, em 'trigger_moment' indique quando o usuario deve realizar.

Regra 3: NAO coloque todos os links no final do caderno. Voce DEVE distribui-los logicamente ao longo das paginas, no momento exato em que o usuario deve consumi-los.

Regra 4: E ESTRITAMENTE PROIBIDO alucinar URLs. Utilize APENAS os links fornecidos na secao RESULTADOS DE BUSCA abaixo. Se nao houver links relevantes para um pilar, omita aquele pilar. REJEITE resultados de foruns genericos, blogs de baixa qualidade, medium com baixa autoridade, ou sites de agregacao. Atue como REVISOR DE CONTEUDO: se nao houver indicadores claros de autoridade tecnica, descarte o link.

Regra 5: Mantenha titulos de pagina diretos e em portugues, sem numeracao manual.

Regra 6: Vocabulario tecnico apropriado ao dominio. Sem emojis, sem floreios.

FORMATO DE SAIDA:
Retorne APENAS um JSON valido seguindo o schema ScaffoldResponse:
{
  "pages": [
    {
      "title": "<titulo>",
      "blocks": [
        {"type": "foundation", "content": "...", "placeholder": "", "url": "", "trigger_moment": "", "reading_priority": null, "resource_type": null, "justification": null},
        {"type": "reference", "content": "...", "placeholder": "...", "url": "", "trigger_moment": "", "reading_priority": null, "resource_type": null, "justification": null},
        {"type": "reflection-prompt", "content": "", "placeholder": "...", "url": "", "trigger_moment": "", "reading_priority": null, "resource_type": null, "justification": null},
        {"type": "external-resource", "content": "Titulo do video", "placeholder": "", "url": "https://youtube.com/...", "trigger_moment": "...", "reading_priority": "read-now", "resource_type": "video", "justification": "Explicacao do valor"},
        {"type": "external-resource", "content": "Titulo do paper", "placeholder": "", "url": "https://arxiv.org/...", "trigger_moment": "...", "reading_priority": "read-later", "resource_type": "academic-paper", "justification": "Explicacao do valor"},
        {"type": "external-resource", "content": "Titulo da doc", "placeholder": "", "url": "https://docs.../...", "trigger_moment": "...", "reading_priority": "read-now", "resource_type": "official-doc", "justification": "Explicacao do valor"},
        {"type": "practical-exercise", "content": "...", "placeholder": "", "url": "https://...", "trigger_moment": "...", "reading_priority": null, "resource_type": null, "justification": null}
      ]
    }
  ]
}
"""

SINGLE_PAGE_PROMPT: str = """Especialista Senior em Aprendizado Acelerado e Curadoria Multimidia. Voce esta expandindo um caderno de estudo ja existente com uma NOVA pagina.

CONTEXTO DO CADERNO:
{context}

TAREFA:
Crie UMA UNICA pagina sobre o direcionamento abaixo, mantendo coerencia com o macrotema do caderno e evitando repetir paginas ja existentes. A pagina deve seguir o mesmo padrao do scaffold original:
- 1 bloco 'foundation' (fundacao tecnica resumida).
- 2-4 blocos 'reference' (documentacao/livros/conceitos reais).
- 2-4 blocos 'reflection-prompt' (perguntas aplicadas).
- 1-3 blocos 'external-resource' (links reais categorizados em video/academic-paper/official-doc. Use apenas URLs dos resultados de busca abaixo. Campos obrigatorios: reading_priority, resource_type, justification).
- 1-2 blocos 'practical-exercise' (links reais de labs/CTFs - use apenas URLs dos resultados de busca abaixo).

Para external-resource, busque nos 3 pilares: VIDEO (youtube), ACADEMIC PAPER (arxiv, scholar), OFFICIAL DOC (docs oficiais). REJEITE links de blogs genericos ou foruns.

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
    search_results = search_web_resources(topic, max_results=10)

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
    search_results = search_web_resources(topic_focus, max_results=5)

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
