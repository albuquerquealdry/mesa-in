# Sprint 14: Renderizacao Markdown no Chat (Estilo Brutalista)

## Contexto do Bug
As respostas do agente de chat usam sintaxe Markdown (`**negrito**`, listas com `*`, blocos de codigo com triplos backticks) mas estao sendo renderizadas como texto cru no painel. Isso prejudica a leitura. Precisamos renderizar Markdown mantendo a estetica Brutalista (paleta restrita, sem cantos arredondados, fontes pesadas).

## Tarefas a Executar

### 1. Dependencia
- Adicionar `react-markdown` e `remark-gfm` ao `package.json` do frontend.
- Comando: `npm install react-markdown remark-gfm`

### 2. Componente `BrutalistMarkdown` (`frontend/components/BrutalistMarkdown.tsx`)
- Wrapper sobre `react-markdown` com `components` customizados respeitando o Design System:
  - **Headings (h1-h6):** `font-black uppercase tracking-tighter text-[#e8d8c9]`, com border-l-4 laranja para h1/h2
  - **strong/em:** `text-[#f3701e] font-bold` para negrito, italico mantem cor mas adiciona ascento sutil
  - **ul/ol:** Bullets quadrados laranja (zero arredondamento), spacing controlado
  - **code (inline):** `bg-[#4b607f]/20 text-[#f3701e] font-mono px-1 border border-[#4b607f]`
  - **pre/code (block):** Container com `bg-[#111111] border-2 border-[#4b607f] shadow-[3px_3px_0px_#f3701e] p-3 font-mono text-xs text-[#e8d8c9] overflow-auto`
  - **a:** `text-[#f3701e] underline decoration-2 underline-offset-2 hover:text-[#e8d8c9]`
  - **blockquote:** `border-l-4 border-[#f3701e] pl-3 text-[#e8d8c9]/70 italic`
  - **hr:** `border-t-2 border-[#4b607f] my-3`
  - **table/th/td:** Bordas duras laranja/azul, sem arredondamento
- Plugin: `remarkGfm` ativo para tabelas, riscado e checkboxes.

### 3. Atualizacao do `AgentChat.tsx`
- Substituir o `<div className="whitespace-pre-wrap">{msg.content}</div>` por:
  - Para `type === "assistant"`: `<BrutalistMarkdown content={msg.content} />`
  - Para `type === "user" | "system" | "error"`: manter texto puro
- Garantir que dentro da bolha azul/escura do agente, os componentes do Markdown herdem cores legiveis.

### 4. Sanitizacao Defensiva
- O Markdown vem do LLM (input nao confiavel para a UI). Embora `react-markdown` ja seja seguro contra XSS por padrao (sem `rehype-raw`), garantir que NAO usamos plugins que injetam HTML cru.
- Bloquear `<script>` e `<iframe>` mesmo que apareca no texto.

### 5. Estilo Responsivo Dentro do Chat
- Limitar `max-w-[90%]` da bolha continua valido.
- Garantir que blocos de codigo longos rolam horizontalmente (`overflow-x-auto`) sem quebrar o layout.
- Imagens (caso o LLM gere) devem respeitar `max-w-full h-auto border-2 border-[#4b607f]`.

## Critérios de Aceite
- Resposta com `**negrito**` aparece em laranja `#f3701e` em negrito real.
- Listas Markdown viram bullets quadrados laranja.
- Blocos de codigo aparecem com fundo escuro, monospace e borda dura.
- Nenhum emoji adicionado pelo componente.
- Sem warnings de seguranca XSS no console.
- Layout do chat mantem o padrao Brutalista (zero border-radius).

## Validacao Manual
1. No chat, peca: "Liste 3 comandos de enumeracao no Linux com exemplo de codigo"
2. A resposta deve ter:
   - Heading destacado
   - Lista numerada/bullet
   - Blocos de codigo em monospace com fundo escuro
   - Negritos em laranja
3. Inspecionar HTML gerado para confirmar que nao ha `<style>` ou tags perigosas inseridas.
