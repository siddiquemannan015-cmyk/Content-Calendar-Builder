import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  FileText,
  LayoutDashboard,
  LayoutTemplate,
  Lightbulb,
  ListChecks,
  Menu,
  Moon,
  Plus,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  ActivityEntry,
  AppDataBundle,
  CaptionTemplate,
  ContentIdea,
  ContentPost,
  ContentStatus,
  NavTab,
  PlanTemplate,
  UserPreferences,
} from './types';
import { addDays, formatDateISO } from './utils/calendar';
import { DEFAULT_PREFERENCES, loadLocalState, saveLocalState } from './utils/storage';
import { DashboardView } from './components/DashboardView';
import { CalendarView } from './components/CalendarView';
import { IdeasView } from './components/IdeasView';
import { PostsView } from './components/PostsView';
import { TemplatesView } from './components/TemplatesView';
import { StudioView } from './components/StudioView';
import { WorkspaceView } from './components/WorkspaceView';
import { SettingsView } from './components/SettingsView';
import { PostModal } from './components/PostModal';
import { IdeaModal } from './components/IdeaModal';
import { CaptionTemplateModal, PlanTemplateModal } from './components/TemplateModal';
import { ConfirmModal } from './components/ConfirmModal';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'calendar', label: 'Content Calendar', icon: CalendarDays },
  { id: 'ideas', label: 'Content Ideas', icon: Lightbulb },
  { id: 'posts', label: 'All Posts', icon: ListChecks },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'studio', label: 'Creator Studio', icon: Sparkles },
  { id: 'workspace', label: 'Docs & Tasks', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [initial] = useState(() => loadLocalState());
  const [posts, setPosts] = useState<ContentPost[]>(initial.posts);
  const [ideas, setIdeas] = useState<ContentIdea[]>(initial.ideas);
  const [planTemplates, setPlanTemplates] = useState<PlanTemplate[]>(initial.planTemplates);
  const [captionTemplates, setCaptionTemplates] = useState<CaptionTemplate[]>(initial.captionTemplates);
  const [activities, setActivities] = useState<ActivityEntry[]>(initial.activities);
  const [preferences, setPreferences] = useState<UserPreferences>(initial.preferences);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [studioTab, setStudioTab] = useState<'research' | 'translate' | 'semantic'>('research');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Modal states
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Partial<ContentPost> | null>(null);
  const [convertingIdeaId, setConvertingIdeaId] = useState<string | null>(null);

  const [ideaModalOpen, setIdeaModalOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState<Partial<ContentIdea> | null>(null);

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Partial<PlanTemplate> | null>(null);

  const [captionModalOpen, setCaptionModalOpen] = useState(false);
  const [editingCaption, setEditingCaption] = useState<Partial<CaptionTemplate> | null>(null);

  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [preferences.theme]);

  // Auto-save to localStorage
  useEffect(() => {
    saveLocalState({
      posts,
      ideas,
      planTemplates,
      captionTemplates,
      activities,
      preferences,
    });
  }, [posts, ideas, planTemplates, captionTemplates, activities, preferences]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const logActivity = (action: string, targetTitle: string, kind: ActivityEntry['kind']) => {
    setActivities((prev) => [
      {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        action,
        targetTitle,
        kind,
        timestamp: new Date().toISOString(),
      },
      ...prev.slice(0, 29),
    ]);
  };

  // --- Post handlers ---
  const openNewPost = (presetDate?: string) => {
    setConvertingIdeaId(null);
    setEditingPost({
      publishDate: presetDate || formatDateISO(new Date()),
      platforms: [preferences.defaultPlatform],
      status: preferences.defaultStatus,
    });
    setPostModalOpen(true);
  };

  const openEditPost = (post: ContentPost) => {
    setConvertingIdeaId(null);
    setEditingPost(post);
    setPostModalOpen(true);
  };

  const handleSavePost = (
    payload: Omit<ContentPost, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    if (existingId) {
      setPosts((prev) =>
        prev.map((p) => (p.id === existingId ? { ...p, ...payload, updatedAt: now } : p))
      );
      logActivity('Updated post', payload.title, 'post');
      showToast('Post updated');
    } else {
      const created: ContentPost = {
        ...payload,
        id: `post-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      setPosts((prev) => [created, ...prev]);
      logActivity('Created post', created.title, 'post');
      if (convertingIdeaId) {
        setIdeas((prev) => prev.filter((i) => i.id !== convertingIdeaId));
        setConvertingIdeaId(null);
        showToast('Idea converted to post');
      } else {
        showToast('Post added to calendar');
      }
    }
  };

  const requestDeletePost = (post: ContentPost) => {
    setConfirmDialog({
      title: `Delete "${post.title}"?`,
      description: 'This removes the post from your calendar and post queue. This cannot be undone.',
      confirmLabel: 'Delete post',
      onConfirm: () => {
        setPosts((prev) => prev.filter((p) => p.id !== post.id));
        setPostModalOpen(false);
        logActivity('Deleted post', post.title, 'post');
        showToast('Post deleted');
      },
    });
  };

  const handleChangePostStatus = (postId: string, status: ContentStatus) => {
    const target = posts.find((p) => p.id === postId);
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, status, updatedAt: new Date().toISOString() } : p))
    );
    if (target) {
      logActivity(`Marked ${status}`, target.title, 'post');
      showToast(`Status set to ${status}`);
    }
  };

  // --- Idea handlers ---
  const handleSaveIdea = (
    payload: Omit<ContentIdea, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    if (existingId) {
      setIdeas((prev) =>
        prev.map((i) => (i.id === existingId ? { ...i, ...payload, updatedAt: now } : i))
      );
      logActivity('Updated idea', payload.title, 'idea');
      showToast('Idea updated');
    } else {
      const created: ContentIdea = {
        ...payload,
        id: `idea-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      setIdeas((prev) => [created, ...prev]);
      logActivity('Saved idea', created.title, 'idea');
      showToast('Idea saved');
    }
  };

  const requestDeleteIdea = (idea: ContentIdea) => {
    setConfirmDialog({
      title: `Delete idea "${idea.title}"?`,
      description: 'This permanently removes the idea from your backlog.',
      confirmLabel: 'Delete idea',
      onConfirm: () => {
        setIdeas((prev) => prev.filter((i) => i.id !== idea.id));
        logActivity('Deleted idea', idea.title, 'idea');
        showToast('Idea deleted');
      },
    });
  };

  const handleConvertIdeaToPost = (idea: ContentIdea) => {
    setConvertingIdeaId(idea.id);
    setEditingPost({
      title: idea.title,
      description: idea.description,
      category: idea.category,
      notes: idea.notes,
      platforms:
        idea.suggestedPlatforms.length > 0
          ? idea.suggestedPlatforms
          : [preferences.defaultPlatform],
      contentType: 'Reel',
      publishDate: formatDateISO(new Date()),
      publishTime: '10:00',
      status: 'Draft',
    });
    setPostModalOpen(true);
  };

  // --- Template handlers ---
  const handleSavePlanTemplate = (
    payload: Omit<PlanTemplate, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    if (existingId) {
      setPlanTemplates((prev) =>
        prev.map((t) => (t.id === existingId ? { ...t, ...payload, updatedAt: now } : t))
      );
      logActivity('Updated template', payload.name, 'template');
      showToast('Plan template updated');
    } else {
      setPlanTemplates((prev) => [
        { ...payload, id: `tpl-${Date.now()}`, createdAt: now, updatedAt: now },
        ...prev,
      ]);
      logActivity('Created template', payload.name, 'template');
      showToast('Plan template saved');
    }
  };

  const handleDuplicatePlanTemplate = (tpl: PlanTemplate) => {
    const now = new Date().toISOString();
    const copy: PlanTemplate = {
      ...tpl,
      id: `tpl-${Date.now()}`,
      name: `${tpl.name} (Copy)`,
      items: tpl.items.map((it) => ({ ...it, platforms: [...it.platforms] })),
      createdAt: now,
      updatedAt: now,
    };
    setPlanTemplates((prev) => [copy, ...prev]);
    logActivity('Duplicated template', tpl.name, 'template');
    showToast('Template duplicated');
  };

  const requestDeletePlanTemplate = (tpl: PlanTemplate) => {
    setConfirmDialog({
      title: `Delete "${tpl.name}"?`,
      description: 'Deleting this template will not remove posts already added to your calendar.',
      confirmLabel: 'Delete template',
      onConfirm: () => {
        setPlanTemplates((prev) => prev.filter((t) => t.id !== tpl.id));
        showToast('Plan template deleted');
      },
    });
  };

  const handleApplyPlanTemplate = (tpl: PlanTemplate, startDateStr: string) => {
    const now = new Date().toISOString();
    const newPosts: ContentPost[] = tpl.items.map((slot, idx) => ({
      id: `post-tpl-${Date.now()}-${idx}`,
      title: slot.title,
      description: slot.description,
      platforms: slot.platforms.length > 0 ? [...slot.platforms] : [preferences.defaultPlatform],
      contentType: slot.contentType,
      caption: slot.caption,
      hashtags: slot.hashtags,
      publishDate: addDays(startDateStr, slot.dayOffset),
      publishTime: slot.publishTime || '10:00',
      status: 'Draft',
      category: slot.category || 'Education',
      notes: `Added from template: ${tpl.name}`,
      createdAt: now,
      updatedAt: now,
    }));
    setPosts((prev) => [...newPosts, ...prev]);
    logActivity('Applied template', tpl.name, 'template');
    showToast(`Added ${newPosts.length} posts to calendar`);
    setActiveTab('calendar');
  };

  const handleSaveCaptionTemplate = (
    payload: Omit<CaptionTemplate, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    if (existingId) {
      setCaptionTemplates((prev) =>
        prev.map((t) => (t.id === existingId ? { ...t, ...payload, updatedAt: now } : t))
      );
      showToast('Caption template updated');
    } else {
      setCaptionTemplates((prev) => [
        { ...payload, id: `cap-${Date.now()}`, createdAt: now, updatedAt: now },
        ...prev,
      ]);
      showToast('Caption template saved');
    }
  };

  const requestDeleteCaptionTemplate = (tpl: CaptionTemplate) => {
    setConfirmDialog({
      title: `Delete "${tpl.name}"?`,
      description: 'Remove this reusable caption template from your library?',
      confirmLabel: 'Delete template',
      onConfirm: () => {
        setCaptionTemplates((prev) => prev.filter((t) => t.id !== tpl.id));
        showToast('Caption template deleted');
      },
    });
  };

  // --- Data import / clear ---
  const handleImportBundle = (imported: Partial<AppDataBundle>) => {
    if (imported.posts) setPosts(imported.posts);
    if (imported.ideas) setIdeas(imported.ideas);
    if (imported.planTemplates) setPlanTemplates(imported.planTemplates);
    if (imported.captionTemplates) setCaptionTemplates(imported.captionTemplates);
    if (imported.preferences) {
      setPreferences((prev) => ({ ...prev, ...imported.preferences }));
    }
    logActivity('Imported backup', `${imported.posts?.length ?? 0} posts`, 'data');
    showToast('Backup imported');
  };

  const requestClearAll = () => {
    setConfirmDialog({
      title: 'Clear all local data?',
      description:
        'This permanently deletes all posts, ideas, custom templates, and activity history from this browser. Export a JSON backup first if you want to keep a copy.',
      confirmLabel: 'Clear everything',
      onConfirm: () => {
        setPosts([]);
        setIdeas([]);
        setPlanTemplates([]);
        setCaptionTemplates([]);
        setActivities([]);
        setPreferences(DEFAULT_PREFERENCES);
        showToast('All local data cleared');
      },
    });
  };

  const activeNavLabel = NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Dashboard';

  const bundle: AppDataBundle = {
    version: 1,
    exportedAt: new Date().toISOString(),
    posts,
    ideas,
    planTemplates,
    captionTemplates,
    activities,
    preferences,
  };

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] dark:bg-[#0B0F17] text-[#111827] dark:text-[#F1F5F9]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1420] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap"
          >
            Content Calendar
          </button>
        </div>
        <nav aria-label="Primary navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#EEF2FF] text-[#2553E8] dark:bg-[#172245] dark:text-[#8FB0FF]'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-slate-950/50 backdrop-blur-[1px]"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-64 max-w-[80vw] h-full bg-white dark:bg-[#0F1420] border-r border-slate-200 dark:border-slate-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Content Calendar
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-[#EEF2FF] text-[#2553E8] dark:bg-[#172245] dark:text-[#8FB0FF]'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F1420]/95 backdrop-blur px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
              <span className="hidden sm:inline">
                Workspace <span aria-hidden="true">/</span>{' '}
              </span>
              <span className="text-slate-900 dark:text-slate-100">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setPreferences((prev) => ({
                  ...prev,
                  theme: prev.theme === 'dark' ? 'light' : 'dark',
                }))
              }
              aria-label={`Switch to ${preferences.theme === 'dark' ? 'light' : 'dark'} mode`}
              className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {preferences.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => openNewPost()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2553E8] px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#1D44C4] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              New post
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-[1360px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              posts={posts}
              ideas={ideas}
              activities={activities}
              creatorName={preferences.creatorName || 'Creator'}
              onNewPost={() => openNewPost()}
              onNewIdea={() => {
                setEditingIdea(null);
                setIdeaModalOpen(true);
              }}
              onEditPost={openEditPost}
              onNavigate={(tab, sub) => {
                if (sub) setStudioTab(sub);
                setActiveTab(tab);
              }}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              posts={posts}
              weekStartsOn={preferences.weekStartsOn}
              onAddPostForDate={(dateStr) => openNewPost(dateStr)}
              onEditPost={openEditPost}
            />
          )}

          {activeTab === 'ideas' && (
            <IdeasView
              ideas={ideas}
              onAddIdea={() => {
                setEditingIdea(null);
                setIdeaModalOpen(true);
              }}
              onEditIdea={(idea) => {
                setEditingIdea(idea);
                setIdeaModalOpen(true);
              }}
              onDeleteIdea={requestDeleteIdea}
              onConvertToPost={handleConvertIdeaToPost}
            />
          )}

          {activeTab === 'posts' && (
            <PostsView
              posts={posts}
              onNewPost={() => openNewPost()}
              onEditPost={openEditPost}
              onDeletePost={requestDeletePost}
              onChangeStatus={handleChangePostStatus}
            />
          )}

          {activeTab === 'templates' && (
            <TemplatesView
              planTemplates={planTemplates}
              captionTemplates={captionTemplates}
              onNewPlanTemplate={() => {
                setEditingPlan(null);
                setPlanModalOpen(true);
              }}
              onEditPlanTemplate={(tpl) => {
                setEditingPlan(tpl);
                setPlanModalOpen(true);
              }}
              onDuplicatePlanTemplate={handleDuplicatePlanTemplate}
              onDeletePlanTemplate={requestDeletePlanTemplate}
              onApplyPlanTemplate={handleApplyPlanTemplate}
              onNewCaptionTemplate={() => {
                setEditingCaption(null);
                setCaptionModalOpen(true);
              }}
              onEditCaptionTemplate={(tpl) => {
                setEditingCaption(tpl);
                setCaptionModalOpen(true);
              }}
              onDeleteCaptionTemplate={requestDeleteCaptionTemplate}
            />
          )}

          {activeTab === 'studio' && (
            <StudioView
              posts={posts}
              ideas={ideas}
              initialTab={studioTab}
              onSaveIdeaFromResearch={(title, description, notes) => {
                handleSaveIdea({
                  title,
                  description,
                  category: 'Industry News',
                  notes,
                  suggestedPlatforms: [preferences.defaultPlatform],
                });
              }}
              onEditPost={openEditPost}
              onEditIdea={(idea) => {
                setEditingIdea(idea);
                setIdeaModalOpen(true);
              }}
            />
          )}

          {activeTab === 'workspace' && <WorkspaceView posts={posts} />}

          {activeTab === 'settings' && (
            <SettingsView
              preferences={preferences}
              bundle={bundle}
              onUpdatePreferences={(patch) =>
                setPreferences((prev) => ({ ...prev, ...patch }))
              }
              onImportBundle={handleImportBundle}
              onRequestClearAll={requestClearAll}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <PostModal
        open={postModalOpen}
        initialPost={editingPost}
        captionTemplates={captionTemplates}
        defaultPlatform={preferences.defaultPlatform}
        defaultStatus={preferences.defaultStatus}
        onClose={() => {
          setPostModalOpen(false);
          setConvertingIdeaId(null);
        }}
        onSave={handleSavePost}
        onDelete={requestDeletePost}
      />

      <IdeaModal
        open={ideaModalOpen}
        initialIdea={editingIdea}
        onClose={() => setIdeaModalOpen(false)}
        onSave={handleSaveIdea}
      />

      <PlanTemplateModal
        open={planModalOpen}
        initial={editingPlan}
        onClose={() => setPlanModalOpen(false)}
        onSave={handleSavePlanTemplate}
      />

      <CaptionTemplateModal
        open={captionModalOpen}
        initial={editingCaption}
        onClose={() => setCaptionModalOpen(false)}
        onSave={handleSaveCaptionTemplate}
      />

      <ConfirmModal
        open={Boolean(confirmDialog)}
        title={confirmDialog?.title || ''}
        description={confirmDialog?.description || ''}
        confirmLabel={confirmDialog?.confirmLabel || 'Confirm'}
        onCancel={() => setConfirmDialog(null)}
        onConfirm={() => {
          const run = confirmDialog?.onConfirm;
          setConfirmDialog(null);
          if (run) run();
        }}
      />

      {/* Toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-xs font-medium text-white dark:text-slate-900 shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
