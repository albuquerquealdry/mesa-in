---
description: Executar tarefa do backlog (todo -> wip -> done)
agent: code
subtask: true
---
# Objetivo: Executar uma tarefa do backlog e gerenciar seu ciclo de vida (todo -> wip -> done).

1. **Leitura do Backlog:** Leia a pasta `/Sprints/todo/` e liste os arquivos disponíveis para o usuario escolher, ou aceite o nome do arquivo diretamente no prompt.
2. **Inicio do Trabalho (WIP):** Assim que a tarefa for selecionada, use o terminal para mover o arquivo de `/Sprints/todo/` para `/Sprints/wip/`.
3. **Execucao:** Leia o conteudo do arquivo que agora esta em `wip`. Ele contera os requisitos da UI/UX. Desenvolva o codigo (Next.js, Tailwind, shadcn/ui) estritamente como solicitado na sprint.
4. **Finalizacao (Done):** Apos finalizar o codigo e garantir que nao ha erros de compilacao ou sintaxe, use o terminal para mover o arquivo de `/Sprints/wip/` para `/Sprints/done/`.
5. **Reporte:** Avise no chat que a sprint foi concluida e esta pronta para o usuario testar visualmente no navegador.
