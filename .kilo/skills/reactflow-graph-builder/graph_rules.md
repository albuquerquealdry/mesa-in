# Padrões para o ReactFlow no Easy Board
- **Estilo dos Nós (Nodes):** Os nós não devem ser brancos. Eles devem seguir a paleta escura (ex: fundo `zinc-900`, texto claro e bordas coloridas dependendo da categoria do estudo - ex: Cloud, OffSec, DevSecOps).
- **Interatividade:** Todo nó deve ser clicável e estar preparado para disparar um evento (ex: abrir um modal lateral com detalhes da nota).
- **Layout:** Utilize nós customizados (`customNodes`) para permitir a inclusão de ícones do `lucide-react` dentro de cada bolinha do grafo.
- **Arestas (Edges):** As linhas de conexão devem ser suaves (tipo `smoothstep`) e animadas caso representem uma rota de aprendizado ativa.