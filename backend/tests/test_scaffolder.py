"""Testes de integracao para o Agente Organizador Agnostico.

Valida que o agente pode estruturar estudos em qualquer dominio
do conhecimento (TI, Medicina, Historia, etc).
"""

import pytest
from typing import List

from src.models.scaffold_models import ScaffoldResponse, ScaffoldBlock
from src.agents.scaffolder import generate_scaffold


class TestScaffolderAgnostic:
    """Testes para validar agnosticidade do agente organizador."""

    @pytest.mark.asyncio
    async def test_scaffold_fisica_quantica(self) -> None:
        """Testa geracao de scaffold para Fisica Quantica.

        Verifica que o agente consegue estruturar conteudo
        de dominio cientifico complexo.
        """
        topic: str = "Fisica Quantica Basica"

        result: ScaffoldResponse = generate_scaffold(topic)

        # Validacao do contrato de resposta
        assert isinstance(result, ScaffoldResponse)
        assert isinstance(result.blocks, list)
        assert len(result.blocks) > 0

        # Validacao de estrutura dos blocos
        for block in result.blocks:
            assert isinstance(block, ScaffoldBlock)
            assert block.type in ["heading", "bullet", "empty-block"]
            assert len(block.content) > 0
            assert len(block.content) <= 500

            # Validacao de empty-blocks com placeholders significativos
            if block.type == "empty-block":
                assert len(block.placeholder) > 0
                assert len(block.placeholder) <= 300

        print(f"\n[TEST] Scaffold para '{topic}':")
        print(f"  Blocos gerados: {len(result.blocks)}")
        for i, block in enumerate(result.blocks[:3], 1):
            print(f"  {i}. [{block.type}] {block.content[:50]}...")

    @pytest.mark.asyncio
    async def test_scaffold_redes_tcp_ip(self) -> None:
        """Testa geracao de scaffold para Redes TCP/IP.

        Verifica que o agente consegue estruturar conteudo
tecnico de TI.
        """
        topic: str = "Configuracao de Redes TCP/IP"

        result: ScaffoldResponse = generate_scaffold(topic)

        # Validacao do contrato de resposta
        assert isinstance(result, ScaffoldResponse)
        assert isinstance(result.blocks, list)
        assert len(result.blocks) > 0

        # Validacao de estrutura dos blocos
        for block in result.blocks:
            assert isinstance(block, ScaffoldBlock)
            assert block.type in ["heading", "bullet", "empty-block"]
            assert len(block.content) > 0

        print(f"\n[TEST] Scaffold para '{topic}':")
        print(f"  Blocos gerados: {len(result.blocks)}")
        for i, block in enumerate(result.blocks[:3], 1):
            print(f"  {i}. [{block.type}] {block.content[:50]}...")

    @pytest.mark.asyncio
    async def test_scaffold_historia_antiga(self) -> None:
        """Testa geracao de scaffold para Historia Antiga.

        Verifica que o agente consegue estruturar conteudo
        de humanidades.
        """
        topic: str = "Imperio Romano - Periodo Imperial"

        result: ScaffoldResponse = generate_scaffold(topic)

        assert isinstance(result, ScaffoldResponse)
        assert len(result.blocks) > 0

        print(f"\n[TEST] Scaffold para '{topic}':")
        print(f"  Blocos gerados: {len(result.blocks)}")

    def test_scaffold_response_contract(self) -> None:
        """Testa conformidade do contrato ScaffoldResponse."""
        # Teste com mock data
        mock_blocks: List[ScaffoldBlock] = [
            ScaffoldBlock(
                type="heading",
                content="Topico Principal",
                placeholder=""
            ),
            ScaffoldBlock(
                type="bullet",
                content="Conceito importante",
                placeholder=""
            ),
            ScaffoldBlock(
                type="empty-block",
                content="Lacuna de aprendizado",
                placeholder="Pesquise e complete este conceito"
            )
        ]

        response = ScaffoldResponse(blocks=mock_blocks)

        assert len(response.blocks) == 3
        assert response.blocks[0].type == "heading"
        assert response.blocks[1].type == "bullet"
        assert response.blocks[2].type == "empty-block"
        assert response.blocks[2].placeholder != ""
