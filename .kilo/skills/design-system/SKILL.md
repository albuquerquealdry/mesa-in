---
name: design-system
description: Design System Retro-Geométrico Brutalista do Mesa-in. Paleta de cores estrita (#111111, #e8d8c9, #f3701e, #4b607f), padrões geométricos Op-Art, hard shadows e tipografia Suíça. Proibido emojis, obrigatório lucide-react.
---

# Padrões Visuais do Mesa-in (Extraídos das referências)

## 1. Paleta de Cores Estrita (美式复古 / American Retro)
- **Base/Background:** `#111111` ou `zinc-950`.
- **Typografia Primária (Papel):** `#e8d8c9` (Off-white/Bege).
- **Ação/Alerta (Laranja Vibrante):** `#f3701e`.
- **Apoio/Estrutura (Azul Mutado):** `#4b607f`.

## 2. Padrões Geométricos Psicodélicos (Op-Art) em Tailwind
As referências mostram ilusões de ótica com linhas retas e grids. Para aplicar isso em backgrounds vazios (empty states) ou cabeçalhos, utilize estas classes CSS precisas:

**Padrão A: Linhas Paralelas Densas (Efeito Vertigem Sutil)**
Use em detalhes decorativos ou bordas de destaque.
`bg-[repeating-linear-gradient(45deg,#4b607f,#4b607f_2px,transparent_2px,transparent_8px)]`

**Padrão B: Grid Geométrico Brutalista**
Use como fundo (com baixíssima opacidade, ex: 10%) para o Canvas ou Grafo de Conhecimento.
`bg-[linear-gradient(to_right,#4b607f20_1px,transparent_1px),linear-gradient(to_bottom,#4b607f20_1px,transparent_1px)] bg-[size:2rem_2rem]`

## 3. Sombras e Bordas (Hard/Sharp Edges)
As referências não possuem sombras suaves. Tudo é achatado (Flat) e geométrico.
- **Proibido:** `rounded-lg`, `shadow-lg`, `shadow-md` (sombras esfumaçadas).
- **Obrigatório para Cards e Botões:** Bordas retas e "Hard Shadows" (Brutalismo).
- **Exemplo de Classe Tailwind para Cards:** 
  `border-2 border-[#4b607f] bg-[#111111] text-[#e8d8c9] shadow-[4px_4px_0px_#f3701e] hover:shadow-[2px_2px_0px_#f3701e] hover:translate-y-[2px] hover:translate-x-[2px] transition-all`

## 4. Tipografia de Pôster Suíço
Os textos nas referências ("SHAPE", "MODERN", "高级感") são pesados, em caixa alta e ocupam grande parte do espaço.
- Para títulos (H1, H2): Use fontes sans-serif pesadas (`font-black`, `tracking-tighter`, `uppercase`).
- Para leitura (Body): Mantenha alta legibilidade, sem decorações geométricas.