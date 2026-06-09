"""Testes para o schema multimidia do agente organizador.

Valida a geracao de blocos external-resource com resource_type categorizado
(video, academic-paper, official-doc) e os campos obrigatorios.
"""

import pytest
from pydantic import ValidationError

from src.models.scaffold_models import (
    ScaffoldBlock,
    ScaffoldPage,
    ScaffoldResponse,
    BlockType,
)


class TestMultimediaSchema:
    """Valida o schema Pydantic para recursos multimidia."""

    def test_external_resource_video_valid(self):
        """Bloco external-resource tipo video deve ser valido."""
        block = ScaffoldBlock(
            type="external-resource",
            content="Kubernetes Security Best Practices Talk",
            url="https://youtube.com/watch?v=example",
            trigger_moment="Assista antes do laboratorio",
            reading_priority="read-now",
            resource_type="video",
            justification="Talk da KubeCon que cobre os fundamentos do RBAC",
        )
        assert block.resource_type == "video"
        assert block.justification is not None
        assert len(block.justification) > 0

    def test_external_resource_academic_paper_valid(self):
        """Bloco external-resource tipo academic-paper deve ser valido."""
        block = ScaffoldBlock(
            type="external-resource",
            content="Attention Is All You Need",
            url="https://arxiv.org/abs/1706.03762",
            trigger_moment="Leia para aprofundar",
            reading_priority="read-later",
            resource_type="academic-paper",
            justification="Paper original sobre Transformers, base teorica essencial",
        )
        assert block.resource_type == "academic-paper"
        assert block.reading_priority == "read-later"

    def test_external_resource_official_doc_valid(self):
        """Bloco external-resource tipo official-doc deve ser valido."""
        block = ScaffoldBlock(
            type="external-resource",
            content="AWS IAM Documentation",
            url="https://docs.aws.amazon.com/iam/",
            trigger_moment="Consulte durante a pratica",
            reading_priority="read-now",
            resource_type="official-doc",
            justification="Documentacao oficial de referencia para IAM",
        )
        assert block.resource_type == "official-doc"

    def test_external_resource_without_resource_type_defaults_none(self):
        """Blocos non-external-resource devem ter resource_type None."""
        block = ScaffoldBlock(
            type="foundation",
            content="Fundamentos de redes TCP/IP",
        )
        assert block.resource_type is None

    def test_justification_max_length(self):
        """Justification deve respeitar max_length de 300."""
        with pytest.raises(ValidationError):
            ScaffoldBlock(
                type="external-resource",
                content="Test",
                url="https://example.com",
                resource_type="video",
                justification="x" * 301,
            )

    def test_scaffold_page_with_mixed_resource_types(self):
        """Pagina com os 3 tipos de recursos multimidia deve ser valida."""
        page = ScaffoldPage(
            title="Microservicos Event-Driven",
            blocks=[
                ScaffoldBlock(
                    type="external-resource",
                    content="Video: Event-Driven Architecture",
                    url="https://youtube.com/watch?v=test1",
                    reading_priority="read-now",
                    resource_type="video",
                    justification="Introducao visual ao padrao",
                ),
                ScaffoldBlock(
                    type="external-resource",
                    content="Paper: Building Microservices",
                    url="https://arxiv.org/abs/test2",
                    reading_priority="read-later",
                    resource_type="academic-paper",
                    justification="Pesquisa academica sobre padroes",
                ),
                ScaffoldBlock(
                    type="external-resource",
                    content="Kafka Documentation",
                    url="https://kafka.apache.org/documentation/",
                    reading_priority="read-now",
                    resource_type="official-doc",
                    justification="Doc oficial para implementacao pratica",
                ),
            ],
        )
        assert len(page.blocks) == 3
        types = {b.resource_type for b in page.blocks}
        assert types == {"video", "academic-paper", "official-doc"}

    def test_scaffold_response_multimedia_completeness(self):
        """ScaffoldResponse completo com todos tipos de bloco e multimidia."""
        response = ScaffoldResponse(
            pages=[
                ScaffoldPage(
                    title="Criptografia Quantica",
                    blocks=[
                        ScaffoldBlock(type="foundation", content="Fundamentos..."),
                        ScaffoldBlock(type="reference", content="Livro X", placeholder="Por que estudar"),
                        ScaffoldBlock(type="reflection-prompt", placeholder="Como funciona QKD?"),
                        ScaffoldBlock(
                            type="external-resource",
                            content="Video QKD",
                            url="https://youtube.com/watch?v=qkd",
                            reading_priority="read-now",
                            resource_type="video",
                            justification="Visualizacao do protocolo BB84",
                        ),
                        ScaffoldBlock(
                            type="external-resource",
                            content="Paper BB84",
                            url="https://arxiv.org/abs/bb84",
                            reading_priority="read-later",
                            resource_type="academic-paper",
                            justification="Paper original de Bennett e Brassard",
                        ),
                        ScaffoldBlock(
                            type="external-resource",
                            content="NIST PQC",
                            url="https://csrc.nist.gov/projects/post-quantum-cryptography",
                            reading_priority="read-now",
                            resource_type="official-doc",
                            justification="Padroes oficiais de criptografia pos-quantica",
                        ),
                        ScaffoldBlock(
                            type="practical-exercise",
                            content="Lab QKD",
                            url="https://example-lab.com",
                            trigger_moment="Apos leitura",
                        ),
                    ],
                ),
            ],
        )
        ext_resources = [
            b for p in response.pages for b in p.blocks
            if b.type == "external-resource"
        ]
        assert len(ext_resources) == 3
        for r in ext_resources:
            assert r.url and r.url.startswith("https://")
            assert r.reading_priority in ("read-now", "read-later")
            assert r.resource_type in ("video", "academic-paper", "official-doc")
            assert r.justification and len(r.justification) > 0
