/** Servico de comunicacao com a API Mesa-in.

Centraliza chamadas HTTP ao backend FastAPI.
Tratamento de erros com mensagens claras.
*/

const API_BASE_URL = "http://localhost:8000/api/v1";

export interface ScaffoldBlock {
  type: "heading" | "bullet" | "empty-block";
  content: string;
  placeholder: string;
}

export interface ScaffoldResponse {
  blocks: ScaffoldBlock[];
}

export type BlockType =
  | "foundation"
  | "reference"
  | "reflection-prompt"
  | "external-resource"
  | "practical-exercise"
  | "custom-text"
  | "infographic"
  | "heading"
  | "bullet"
  | "empty-block";

export interface NotebookBlockResponse {
  id: string;
  type: BlockType | string;
  content: string;
  placeholder: string;
  user_response?: string;
  url?: string;
  trigger_moment?: string;
  reading_priority?: string;
  resource_type?: string;
  justification?: string;
  sort_order: number;
}

export type PageStatus = "pending" | "in-progress" | "completed";

export interface NotebookPageResponse {
  id: string;
  title: string;
  status: PageStatus | string;
  sort_order: number;
  blocks: NotebookBlockResponse[];
}

export interface NotebookListResponse {
  id: string;
  title: string;
  objective: string;
  created_at: string;
  updated_at: string;
  pages_count: number;
  blocks_count: number;
}

export interface NotebookDetailResponse {
  id: string;
  title: string;
  objective: string;
  created_at: string;
  updated_at: string;
  completion_percentage: number;
  pages: NotebookPageResponse[];
}

export interface PageStatusUpdateResponse {
  id: string;
  notebook_id: string;
  title: string;
  status: PageStatus | string;
  completion_percentage: number;
  updated_at: string;
}

export interface PageDeleteResponse {
  page_id: string;
  notebook_id: string;
  blocks_deleted_sqlite: number;
  blocks_deleted_weaviate: number;
  completion_percentage: number;
}

export interface PageCreateResponse {
  id: string;
  notebook_id: string;
  title: string;
  status: PageStatus | string;
  sort_order: number;
  blocks: NotebookBlockResponse[];
  completion_percentage: number;
}

export interface GraphNode {
  id: string;
  type: "notebook" | "page" | string;
  label: string;
  completion_percentage: number;
  status: string;
  notebook_id: string;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  kind: "hierarchy" | "semantic" | string;
  weight: number;
}

export interface GraphResponse {
  nodes: GraphNode[];
  edges: GraphEdge[];
  total_notebooks: number;
  total_pages: number;
}

export interface AgenticScaffoldResponse {
  notebook_id: string;
  title: string;
  objective: string;
  pages: NotebookPageResponse[];
}

export interface BlockUpdateResponse {
  id: string;
  page_id: string;
  block_type: string;
  user_response: string;
  updated_at: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  try {
    const response = await fetch(url, options);

    if (!response.ok) {
      throw new ApiError(
        response.status === 500
          ? "Erro interno no servidor"
          : response.status === 404
            ? "Recurso nao encontrado"
            : `Erro na requisicao: ${response.status}`,
        response.status
      );
    }

    return await response.json();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      "Nao foi possivel conectar ao servidor. Verifique se o backend esta rodando."
    );
  }
}

export async function generateNotebookScaffold(
  topic: string
): Promise<ScaffoldResponse> {
  return apiFetch<ScaffoldResponse>(`${API_BASE_URL}/scaffold/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic }),
  });
}

export async function createAgenticScaffold(
  topic: string,
  objective: string
): Promise<AgenticScaffoldResponse> {
  return apiFetch<AgenticScaffoldResponse>(`${API_BASE_URL}/notebooks/agentic-scaffold`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic, objective }),
  });
}

export async function listNotebooks(): Promise<NotebookListResponse[]> {
  return apiFetch<NotebookListResponse[]>(`${API_BASE_URL}/notebooks/`);
}

export async function getNotebook(id: string): Promise<NotebookDetailResponse> {
  return apiFetch<NotebookDetailResponse>(`${API_BASE_URL}/notebooks/${id}`);
}

export async function updateBlock(
  blockId: string,
  userResponse: string
): Promise<BlockUpdateResponse> {
  return apiFetch<BlockUpdateResponse>(`${API_BASE_URL}/blocks/${blockId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_response: userResponse }),
  });
}

export async function updatePageStatus(
  pageId: string,
  status: PageStatus
): Promise<PageStatusUpdateResponse> {
  return apiFetch<PageStatusUpdateResponse>(
    `${API_BASE_URL}/pages/${pageId}/status`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }
  );
}

export async function deletePage(pageId: string): Promise<PageDeleteResponse> {
  return apiFetch<PageDeleteResponse>(`${API_BASE_URL}/pages/${pageId}`, {
    method: "DELETE",
  });
}

export async function createAgenticPage(
  notebookId: string,
  focus: string
): Promise<PageCreateResponse> {
  return apiFetch<PageCreateResponse>(
    `${API_BASE_URL}/notebooks/${notebookId}/pages/agentic`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ focus }),
    }
  );
}

export async function getKnowledgeGraph(): Promise<GraphResponse> {
  return apiFetch<GraphResponse>(`${API_BASE_URL}/graph/`);
}

export interface ChatResponse {
  reply: string;
}

export async function sendChatMessage(
  sessionId: string,
  message: string,
  notebookId?: string
): Promise<ChatResponse> {
  return apiFetch<ChatResponse>(`${API_BASE_URL}/chat/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      session_id: sessionId,
      message,
      notebook_id: notebookId,
    }),
  });
}

export interface CalendarEventResponse {
  id: string;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  event_type: "study" | "work" | "routine";
  status: "scheduled" | "completed" | "missed";
  color: string;
  pattern: "solid" | "dashed" | "dotted";
  is_recurring: boolean;
  recurrence_type: "none" | "daily" | "weekly" | "biweekly" | "monthly";
  recurrence_end_date: string | null;
  related_notebook_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CalendarEventCreate {
  title: string;
  description?: string;
  start_time: string;
  end_time: string;
  event_type: "study" | "work" | "routine";
  color?: string;
  pattern?: "solid" | "dashed" | "dotted";
  is_recurring?: boolean;
  recurrence_type?: "none" | "daily" | "weekly" | "biweekly" | "monthly";
  recurrence_end_date?: string | null;
  related_notebook_id?: string | null;
}

export interface CalendarEventUpdate {
  title?: string;
  description?: string;
  start_time?: string;
  end_time?: string;
  event_type?: "study" | "work" | "routine";
  status?: "scheduled" | "completed" | "missed";
  color?: string;
  pattern?: "solid" | "dashed" | "dotted";
  is_recurring?: boolean;
  recurrence_type?: "none" | "daily" | "weekly" | "biweekly" | "monthly";
  recurrence_end_date?: string | null;
  related_notebook_id?: string | null;
}

export async function getWeeklyEvents(
  start: string,
  end: string
): Promise<CalendarEventResponse[]> {
  return apiFetch<CalendarEventResponse[]>(
    `${API_BASE_URL}/calendar/weekly?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`
  );
}

export async function createCalendarEvent(
  data: CalendarEventCreate
): Promise<CalendarEventResponse> {
  return apiFetch<CalendarEventResponse>(`${API_BASE_URL}/calendar/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateCalendarEvent(
  id: string,
  data: CalendarEventUpdate
): Promise<CalendarEventResponse> {
  return apiFetch<CalendarEventResponse>(`${API_BASE_URL}/calendar/events/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteCalendarEvent(id: string): Promise<{ deleted: string }> {
  return apiFetch<{ deleted: string }>(`${API_BASE_URL}/calendar/events/${id}`, {
    method: "DELETE",
  });
}

export interface InfographicResponse {
  block_id: string;
  nodes_count: number;
  edges_count: number;
}

export async function generateInfographic(
  pageId: string,
  topic: string,
  insertAfterSortOrder: number = -1,
  deepen: boolean = false
): Promise<InfographicResponse> {
  return apiFetch<InfographicResponse>(`${API_BASE_URL}/infographic/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ page_id: pageId, topic, insert_after_sort_order: insertAfterSortOrder, deepen }),
  });
}

export interface ExpandNodeResponse {
  new_nodes: Array<{ id: string; label: string; node_type: string }>;
  new_edges: Array<{ id: string; source: string; target: string }>;
}

export async function expandInfographicNode(
  blockId: string,
  nodeLabel: string,
  context: string = ""
): Promise<ExpandNodeResponse> {
  return apiFetch<ExpandNodeResponse>(`${API_BASE_URL}/infographic/expand`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ block_id: blockId, node_label: nodeLabel, context }),
  });
}

export async function updateInfographicContent(
  blockId: string,
  data: { nodes: unknown[]; edges: unknown[] }
): Promise<{ updated: string }> {
  return apiFetch<{ updated: string }>(`${API_BASE_URL}/infographic/${blockId}/content`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteBlock(blockId: string): Promise<{ deleted: string }> {
  return apiFetch<{ deleted: string }>(`${API_BASE_URL}/blocks/${blockId}`, {
    method: "DELETE",
  });
}

export interface BlockCreateResponse {
  id: string;
  page_id: string;
  block_type: string;
  content: string;
  sort_order: number;
}

export async function createCustomTextBlock(
  pageId: string,
  content: string,
  insertAfterSortOrder: number = -1
): Promise<BlockCreateResponse> {
  return apiFetch<BlockCreateResponse>(`${API_BASE_URL}/blocks/custom-text`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ page_id: pageId, content, insert_after_sort_order: insertAfterSortOrder }),
  });
}

export async function reorderBlocks(
  pageId: string,
  blockIds: string[]
): Promise<{ reordered: number }> {
  return apiFetch<{ reordered: number }>(`${API_BASE_URL}/blocks/pages/${pageId}/reorder`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ block_ids: blockIds }),
  });
}

export async function updateBlockContent(
  blockId: string,
  data: { content?: string; user_response?: string }
): Promise<BlockUpdateResponse> {
  return apiFetch<BlockUpdateResponse>(`${API_BASE_URL}/blocks/${blockId}/content`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}
