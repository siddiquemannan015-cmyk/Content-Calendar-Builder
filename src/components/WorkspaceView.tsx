import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckSquare,
  ExternalLink,
  FilePlus2,
  FileText,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Square,
  Trash2,
} from 'lucide-react';
import { ContentPost } from '../types';
import {
  appendTextToGoogleDoc,
  createGoogleDocWithContent,
  createGoogleTask,
  createTaskList,
  deleteGoogleTask,
  DriveDocSummary,
  getGoogleDoc,
  GoogleTaskItem,
  GoogleTaskList,
  listAppGoogleDocs,
  listTaskLists,
  listTasksInList,
  updateGoogleTaskStatus,
  WorkspaceApiError,
} from '../utils/workspaceApi';
import {
  initWorkspaceAuth,
  signInWithGoogleWorkspace,
  signOutWorkspace,
} from '../utils/workspaceAuth';
import { ConfirmModal } from './ConfirmModal';

interface WorkspaceViewProps {
  posts: ContentPost[];
}

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({ posts }) => {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [wsTab, setWsTab] = useState<'docs' | 'tasks'>('docs');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Docs state
  const [docs, setDocs] = useState<DriveDocSummary[]>([]);
  const [activeDoc, setActiveDoc] = useState<{
    documentId: string;
    title: string;
    bodyText: string;
    endIndex: number;
  } | null>(null);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [selectedPostForDoc, setSelectedPostForDoc] = useState('');
  const [appendText, setAppendText] = useState('');
  const [openById, setOpenById] = useState('');

  // Tasks state
  const [taskLists, setTaskLists] = useState<GoogleTaskList[]>([]);
  const [activeListId, setActiveListId] = useState<string>('');
  const [tasks, setTasks] = useState<GoogleTaskItem[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');
  const [newListName, setNewListName] = useState('');

  // Confirmation modal for destructive / mutating Workspace actions
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: 'danger' | 'primary';
    action: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    const unsub = initWorkspaceAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsub;
  }, []);

  const handleApiError = (err: unknown) => {
    if (err instanceof WorkspaceApiError && err.status === 401) {
      setToken(null);
      setNeedsAuth(true);
      setAuthNotice('Your Google session expired. Sign in again to continue.');
      return;
    }
    setApiError(err instanceof Error ? err.message : 'Google Workspace request failed.');
  };

  const loadDocs = async (accessToken: string) => {
    setLoading(true);
    setApiError(null);
    try {
      const files = await listAppGoogleDocs(accessToken);
      setDocs(files);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  };

  const loadTaskListsAndTasks = async (accessToken: string, preferredListId?: string) => {
    setLoading(true);
    setApiError(null);
    try {
      const lists = await listTaskLists(accessToken);
      setTaskLists(lists);
      const nextId = preferredListId || activeListId || lists[0]?.id || '';
      setActiveListId(nextId);
      if (nextId) {
        const listItems = await listTasksInList(accessToken, nextId);
        setTasks(listItems);
      } else {
        setTasks([]);
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token || needsAuth) return;
    if (wsTab === 'docs') {
      void loadDocs(token);
    } else {
      void loadTaskListsAndTasks(token);
    }
  }, [token, needsAuth, wsTab]);

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const res = await signInWithGoogleWorkspace();
      setUser(res.user);
      setToken(res.accessToken);
      setNeedsAuth(false);
    } catch {
      setAuthNotice('Sign-in was cancelled or blocked. Allow pop-ups and try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutWorkspace();
    setDocs([]);
    setActiveDoc(null);
    setTaskLists([]);
    setTasks([]);
    setActiveListId('');
  };

  const handleOpenDoc = async (docId: string) => {
    if (!token || !docId.trim()) return;
    setLoading(true);
    setApiError(null);
    try {
      const doc = await getGoogleDoc(token, docId.trim());
      setActiveDoc(doc);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const post = posts.find((p) => p.id === selectedPostForDoc);
    const title = (newDocTitle.trim() || (post ? `Brief: ${post.title}` : '')).trim();
    if (!title) {
      setApiError('Enter a document title or choose a post to generate a brief.');
      return;
    }

    const body = post
      ? [
          post.title,
          `Platforms: ${post.platforms.join(', ')}`,
          `Format: ${post.contentType} | Category: ${post.category}`,
          `Scheduled: ${post.publishDate} at ${post.publishTime} | Status: ${post.status}`,
          '',
          'Brief:',
          post.description || '(Add brief details)',
          '',
          'Caption Draft:',
          post.caption || '(Write caption here)',
          '',
          'Hashtags:',
          post.hashtags || '',
          '',
          'Production Notes:',
          post.notes || '',
        ].join('\n')
      : `${title}\n\n`;

    setLoading(true);
    setApiError(null);
    try {
      const created = await createGoogleDocWithContent(token, title, body);
      setNewDocTitle('');
      setSelectedPostForDoc('');
      await loadDocs(token);
      await handleOpenDoc(created.documentId);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  };

  const requestAppendDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeDoc || !appendText.trim()) return;
    const text = appendText.trim();
    setConfirmState({
      title: `Update "${activeDoc.title}"?`,
      description: `This will append your new text block to the end of your Google Doc "${activeDoc.title}".`,
      confirmLabel: 'Append to Doc',
      tone: 'primary',
      action: async () => {
        setLoading(true);
        try {
          await appendTextToGoogleDoc(token, activeDoc.documentId, activeDoc.endIndex, text);
          setAppendText('');
          await handleOpenDoc(activeDoc.documentId);
        } catch (err) {
          handleApiError(err);
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newListName.trim()) return;
    setLoading(true);
    setApiError(null);
    try {
      const created = await createTaskList(token, newListName.trim());
      setNewListName('');
      await loadTaskListsAndTasks(token, created.id);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeListId || !newTaskTitle.trim()) return;
    setLoading(true);
    setApiError(null);
    try {
      await createGoogleTask(token, activeListId, {
        title: newTaskTitle.trim(),
        dueDateISO: newTaskDue || undefined,
      });
      setNewTaskTitle('');
      setNewTaskDue('');
      const items = await listTasksInList(token, activeListId);
      setTasks(items);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  };

  const requestToggleTask = (task: GoogleTaskItem) => {
    if (!token || !activeListId) return;
    const nextStatus = task.status === 'completed' ? 'needsAction' : 'completed';
    setConfirmState({
      title: nextStatus === 'completed' ? 'Mark task completed?' : 'Reopen task?',
      description: `Update "${task.title}" in Google Tasks to ${nextStatus === 'completed' ? 'completed' : 'needs action'}?`,
      confirmLabel: 'Update task',
      tone: 'primary',
      action: async () => {
        setLoading(true);
        try {
          await updateGoogleTaskStatus(token, activeListId, task.id, nextStatus);
          const items = await listTasksInList(token, activeListId);
          setTasks(items);
        } catch (err) {
          handleApiError(err);
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const requestDeleteTask = (task: GoogleTaskItem) => {
    if (!token || !activeListId) return;
    setConfirmState({
      title: 'Delete Google Task?',
      description: `Permanently delete "${task.title}" from Google Tasks? This action cannot be undone.`,
      confirmLabel: 'Delete task',
      tone: 'danger',
      action: async () => {
        setLoading(true);
        try {
          await deleteGoogleTask(token, activeListId, task.id);
          const items = await listTasksInList(token, activeListId);
          setTasks(items);
        } catch (err) {
          handleApiError(err);
        } finally {
          setLoading(false);
        }
      },
    });
  };

  if (isCheckingAuth) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Checking Google Workspace session...
      </div>
    );
  }

  if (needsAuth) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Google Docs & Tasks
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Optional Workspace connection to draft long-form content briefs and track production checklists.
          </p>
        </div>

        <div className="max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-8 sm:p-10 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#2553E8] dark:bg-[#172245] dark:text-[#8FB0FF]">
            <FileText className="h-6 w-6" />
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
              Connect Google Workspace
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Sign in with Google to read, create, and update content briefs in <strong>Google Docs</strong> (plus app-created documents) and manage publishing checklists in <strong>Google Tasks</strong>. No Workspace data is loaded until you sign in.
            </p>
          </div>

          {authNotice && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
              {authNotice}
            </div>
          )}

          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={isLoggingIn}
              className="gsi-material-button"
            >
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{ display: 'block' }}
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Google Docs & Tasks
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Signed in as {user?.email || user?.displayName || 'Google user'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (!token) return;
              if (wsTab === 'docs') void loadDocs(token);
              else void loadTaskListsAndTasks(token);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div
        role="tablist"
        aria-label="Workspace tool"
        className="inline-flex items-center rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={wsTab === 'docs'}
          onClick={() => setWsTab('docs')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium whitespace-nowrap ${
            wsTab === 'docs'
              ? 'bg-white dark:bg-[#121826] text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Google Docs
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={wsTab === 'tasks'}
          onClick={() => setWsTab('tasks')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium whitespace-nowrap ${
            wsTab === 'tasks'
              ? 'bg-white dark:bg-[#121826] text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Google Tasks
        </button>
      </div>

      {apiError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {apiError}
        </div>
      )}

      {/* Docs Panel */}
      {wsTab === 'docs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5">
            {/* Create doc */}
            <form
              onSubmit={handleCreateDoc}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-5 space-y-3"
            >
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Create content brief doc
              </h2>
              <input
                type="text"
                value={newDocTitle}
                onChange={(e) => setNewDocTitle(e.target.value)}
                placeholder="Document title (optional if picking a post)"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <select
                aria-label="Prefill brief from scheduled post"
                value={selectedPostForDoc}
                onChange={(e) => setSelectedPostForDoc(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="">Blank document (or prefill from post...)</option>
                {posts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2553E8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D44C4] disabled:opacity-60"
              >
                <FilePlus2 className="h-4 w-4" />
                Create Google Doc
              </button>
            </form>

            {/* Open existing doc list */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                App documents
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={openById}
                  onChange={(e) => setOpenById(e.target.value)}
                  placeholder="Open doc by ID..."
                  className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => handleOpenDoc(openById)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  Open
                </button>
              </div>
              {loading && docs.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">Loading documents...</p>
              ) : docs.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No documents created with this app yet. Create your first content brief above.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {docs.map((doc) => (
                    <li key={doc.id} className="py-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenDoc(doc.id)}
                        className="text-left min-w-0 flex-1 text-sm font-medium text-slate-800 dark:text-slate-200 hover:text-[#2553E8] truncate"
                      >
                        {doc.name}
                      </button>
                      {doc.webViewLink && (
                        <a
                          href={doc.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${doc.name} in Google Docs`}
                          className="p-1 text-slate-400 hover:text-slate-700"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Active doc viewer/appender */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6">
            {!activeDoc ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Select a Google Doc on the left or create a new content brief to view and append notes.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {activeDoc.title}
                    </h3>
                    <span className="font-mono text-[11px] text-slate-400">
                      {activeDoc.documentId}
                    </span>
                  </div>
                  <a
                    href={`https://docs.google.com/document/d/${activeDoc.documentId}/edit`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2553E8] hover:underline whitespace-nowrap"
                  >
                    Open in Docs
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#0B0F17] rounded-lg p-4 max-h-[320px] overflow-y-auto">
                  {activeDoc.bodyText || '(Empty document)'}
                </pre>
                <form onSubmit={requestAppendDoc} className="space-y-2.5 pt-2">
                  <label
                    htmlFor="doc-append"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Append text (confirmation required before updating Doc)
                  </label>
                  <textarea
                    id="doc-append"
                    rows={3}
                    value={appendText}
                    onChange={(e) => setAppendText(e.target.value)}
                    placeholder="Add script revision, outline bullet points, or final hashtags..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    disabled={!appendText.trim() || loading}
                    className="rounded-lg bg-[#2553E8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D44C4] disabled:opacity-50"
                  >
                    Review & append to Doc
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tasks Panel */}
      {wsTab === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Task lists
            </h2>
            {taskLists.length === 0 ? (
              <p className="text-xs text-slate-500">No task lists found.</p>
            ) : (
              <ul className="space-y-1">
                {taskLists.map((list) => (
                  <li key={list.id}>
                    <button
                      type="button"
                      onClick={async () => {
                        setActiveListId(list.id);
                        if (!token) return;
                        setLoading(true);
                        try {
                          const items = await listTasksInList(token, list.id);
                          setTasks(items);
                        } catch (err) {
                          handleApiError(err);
                        } finally {
                          setLoading(false);
                        }
                      }}
                      className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                        activeListId === list.id
                          ? 'bg-[#EEF2FF] text-[#2553E8] dark:bg-[#172245] dark:text-[#8FB0FF]'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {list.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleCreateList} className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-2">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="New task list..."
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={!newListName.trim() || loading}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-50"
              >
                Add
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6 space-y-4">
            <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add publishing task (e.g., Export Reel thumbnail)..."
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="date"
                aria-label="Task due date"
                value={newTaskDue}
                onChange={(e) => setNewTaskDue(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={!activeListId || !newTaskTitle.trim() || loading}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2553E8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D44C4] disabled:opacity-50 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Add task
              </button>
            </form>

            {tasks.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                No tasks in this list yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {tasks.map((task) => {
                  const done = task.status === 'completed';
                  return (
                    <li key={task.id} className="py-3 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => requestToggleTask(task)}
                        className="flex items-start gap-3 text-left min-w-0 flex-1"
                      >
                        {done ? (
                          <CheckSquare className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="h-4.5 w-4.5 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium ${
                              done
                                ? 'line-through text-slate-400'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {task.title}
                          </div>
                          {task.due && (
                            <div className="font-mono text-[11px] text-slate-500 tabular-nums mt-0.5">
                              Due {task.due.slice(0, 10)}
                            </div>
                          )}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => requestDeleteTask(task)}
                        aria-label={`Delete task ${task.title}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        tone={confirmState?.tone || 'primary'}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          const run = confirmState?.action;
          setConfirmState(null);
          if (run) void run();
        }}
      />
    </div>
  );
};
