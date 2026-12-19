export interface DriveDocSummary {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
}

export interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  updated?: string;
}

export class WorkspaceApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'WorkspaceApiError';
    this.status = status;
  }
}

async function wsFetch<T>(url: string, token: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // non-json error body
  }

  if (!res.ok) {
    const errMsg =
      (data as { error?: { message?: string } })?.error?.message ||
      `Google API request failed (${res.status}).`;
    throw new WorkspaceApiError(errMsg, res.status);
  }
  return data as T;
}

// --- Google Docs & Drive.file ---

export async function listAppGoogleDocs(token: string): Promise<DriveDocSummary[]> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.document' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
  const data = await wsFetch<{ files?: DriveDocSummary[] }>(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&orderBy=modifiedTime desc&pageSize=30`,
    token
  );
  return data.files ?? [];
}

export async function getGoogleDoc(
  token: string,
  documentId: string
): Promise<{ documentId: string; title: string; bodyText: string; endIndex: number }> {
  const doc = await wsFetch<{
    documentId: string;
    title: string;
    body?: {
      content?: Array<{
        endIndex?: number;
        paragraph?: {
          elements?: Array<{ textRun?: { content?: string } }>;
        };
      }>;
    };
  }>(`https://docs.googleapis.com/v1/documents/${encodeURIComponent(documentId)}`, token);

  let bodyText = '';
  let endIndex = 1;
  for (const el of doc.body?.content ?? []) {
    if (typeof el.endIndex === 'number' && el.endIndex > endIndex) {
      endIndex = el.endIndex;
    }
    if (el.paragraph?.elements) {
      for (const pe of el.paragraph.elements) {
        if (pe.textRun?.content) {
          bodyText += pe.textRun.content;
        }
      }
    }
  }
  return {
    documentId: doc.documentId,
    title: doc.title,
    bodyText,
    endIndex,
  };
}

export async function createGoogleDocWithContent(
  token: string,
  title: string,
  initialText: string
): Promise<{ documentId: string; title: string }> {
  const created = await wsFetch<{ documentId: string; title: string }>(
    'https://docs.googleapis.com/v1/documents',
    token,
    {
      method: 'POST',
      body: JSON.stringify({ title }),
    }
  );

  if (initialText.trim()) {
    await wsFetch(
      `https://docs.googleapis.com/v1/documents/${encodeURIComponent(created.documentId)}:batchUpdate`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: [
            {
              insertText: {
                location: { index: 1 },
                text: initialText,
              },
            },
          ],
        }),
      }
    );
  }
  return created;
}

export async function appendTextToGoogleDoc(
  token: string,
  documentId: string,
  currentEndIndex: number,
  textToAppend: string
): Promise<void> {
  const insertIndex = Math.max(1, currentEndIndex - 1);
  await wsFetch(
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(documentId)}:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              location: { index: insertIndex },
              text: `\n${textToAppend}\n`,
            },
          },
        ],
      }),
    }
  );
}

// --- Google Tasks ---

export async function listTaskLists(token: string): Promise<GoogleTaskList[]> {
  const data = await wsFetch<{ items?: GoogleTaskList[] }>(
    'https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=25',
    token
  );
  return data.items ?? [];
}

export async function createTaskList(token: string, title: string): Promise<GoogleTaskList> {
  return wsFetch<GoogleTaskList>('https://tasks.googleapis.com/tasks/v1/users/@me/lists', token, {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

export async function listTasksInList(
  token: string,
  taskListId: string
): Promise<GoogleTaskItem[]> {
  const data = await wsFetch<{ items?: GoogleTaskItem[] }>(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks?showCompleted=true&showHidden=false&maxResults=100`,
    token
  );
  return data.items ?? [];
}

export async function createGoogleTask(
  token: string,
  taskListId: string,
  payload: { title: string; notes?: string; dueDateISO?: string }
): Promise<GoogleTaskItem> {
  const body: Record<string, string> = { title: payload.title };
  if (payload.notes) body.notes = payload.notes;
  if (payload.dueDateISO) body.due = `${payload.dueDateISO}T00:00:00.000Z`;
  return wsFetch<GoogleTaskItem>(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks`,
    token,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
}

export async function updateGoogleTaskStatus(
  token: string,
  taskListId: string,
  taskId: string,
  status: 'needsAction' | 'completed'
): Promise<GoogleTaskItem> {
  return wsFetch<GoogleTaskItem>(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    token,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
}

export async function deleteGoogleTask(
  token: string,
  taskListId: string,
  taskId: string
): Promise<void> {
  await wsFetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    token,
    { method: 'DELETE' }
  );
}
