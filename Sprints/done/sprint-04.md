Atue como um Engenheiro de UI/UX focado em Design Brutalista e Tipografia Suíça. Preciso que você faça um refactoring visual completo em tudo o que foi desenvolvido até agora para o projeto Mesa-in (Sidebar, Dashboard e Canvas de Estudo).

Passos obrigatórios:
1. LEIA ATENTAMENTE o arquivo `.kilo/skills/design-system/SKILL.md` e observe as imagens na pasta `.kilo/references/` para entender a estética Retro-Geométrica (Op-Art) que estamos adotando.
2. Acesse os arquivos já criados: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/notebooks/[id]/page.tsx` e os componentes da UI (`components/ui/*`).
3. Refatore as classes do Tailwind CSS seguindo ESTRITAMENTE a nova paleta:
   - Fundo principal: `#111111`
   - Texto principal: `#e8d8c9`
   - Destaques de ação: `#f3701e`
   - Bordas e suportes: `#4b607f`
4. Remova TODOS os `rounded-md`, `rounded-lg` e `rounded-xl`. A interface deve ter cantos secos (sharp edges / sem border-radius).
5. Remova as sombras suaves (`shadow-sm`, `shadow-md`) e implemente o "Hard Shadow" em botões e cards (ex: `shadow-[4px_4px_0px_#f3701e]` ou `#4b607f`), garantindo o efeito brutalista.
6. Aplique o background de Grid Geométrico ou Linhas Paralelas (descrito no patterns.md) de forma MUITO sutil no fundo do layout principal ou nos empty-states.
7. Faça uma varredura final garantindo que NENHUM emoji exista no código e que toda a iconografia utilize APENAS `lucide-react`.

Não crie novas funcionalidades, o objetivo desta execução é puramente aplicar o novo Design System no código existente. Ao finalizar, confirme que a aplicação está pronta para ser visualizada no navegador.