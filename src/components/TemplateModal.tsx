import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  ALL_CONTENT_TYPES,
  ALL_PLATFORMS,
  CaptionTemplate,
  ContentType,
  DEFAULT_CATEGORIES,
  PlanTemplate,
  PlanTemplateItem,
  Platform,
} from '../types';

interface CaptionTemplateModalProps {
  open: boolean;
  initial?: Partial<CaptionTemplate> | null;
  onClose: () => void;
  onSave: (tpl: Omit<CaptionTemplate, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => void;
}

export const CaptionTemplateModal: React.FC<CaptionTemplateModalProps> = ({
  open,
  initial,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Education');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setCategory(initial?.category ?? 'Education');
    setCaption(initial?.caption ?? '');
    setHashtags(initial?.hashtags ?? '');
    setError(null);
  }, [open, initial]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !caption.trim()) {
      setError('Template name and caption text are required.');
      return;
    }
    onSave(
      {
        name: name.trim(),
        category,
        caption,
        hashtags: hashtags.trim(),
      },
      initial?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cap-tpl-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h2 id="cap-tpl-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {initial?.id ? 'Edit Caption Template' : 'New Caption Template'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close caption template modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="cap-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Template name
            </label>
            <input
              id="cap-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Weekly Case Study Format"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2553E8] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cap-cat" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Category
            </label>
            <select
              id="cap-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2553E8] focus:outline-none"
            >
              {DEFAULT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="cap-body" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Caption body
              </label>
              <span className="font-mono text-xs text-slate-500 tabular-nums">{caption.length} chars</span>
            </div>
            <textarea
              id="cap-body"
              rows={5}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Use [brackets] for sections you swap out each time..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2553E8] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cap-tags" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Default hashtags
            </label>
            <input
              id="cap-tags"
              type="text"
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              placeholder="#content #workflow"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2553E8] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2553E8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1D44C4]"
            >
              Save template
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface PlanTemplateModalProps {
  open: boolean;
  initial?: Partial<PlanTemplate> | null;
  onClose: () => void;
  onSave: (tpl: Omit<PlanTemplate, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => void;
}

export const PlanTemplateModal: React.FC<PlanTemplateModalProps> = ({
  open,
  initial,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [platformFocus, setPlatformFocus] = useState<Platform | 'Multi-Platform'>('Instagram');
  const [items, setItems] = useState<PlanTemplateItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setDescription(initial?.description ?? '');
    setPlatformFocus(initial?.platformFocus ?? 'Instagram');
    setItems(
      initial?.items && initial.items.length > 0
        ? initial.items.map((it) => ({ ...it, platforms: [...it.platforms] }))
        : [
            {
              dayOffset: 0,
              title: 'Day 1 Post',
              description: '',
              platforms: ['Instagram'],
              contentType: 'Reel',
              caption: '',
              hashtags: '',
              publishTime: '10:00',
              category: 'Education',
            },
          ]
    );
    setError(null);
  }, [open, initial]);

  if (!open) return null;

  const updateItem = (idx: number, patch: Partial<PlanTemplateItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const addItem = () => {
    const nextOffset = items.length > 0 ? items[items.length - 1].dayOffset + 1 : 0;
    const defaultPlat: Platform = platformFocus === 'Multi-Platform' ? 'Instagram' : platformFocus;
    setItems((prev) => [
      ...prev,
      {
        dayOffset: nextOffset,
        title: `Post ${prev.length + 1}`,
        description: '',
        platforms: [defaultPlat],
        contentType: 'Image',
        caption: '',
        hashtags: '',
        publishTime: '10:00',
        category: 'Education',
      },
    ]);
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a plan template name.');
      return;
    }
    if (items.length === 0) {
      setError('Add at least one post slot to this template.');
      return;
    }
    const maxDay = Math.max(...items.map((it) => it.dayOffset)) + 1;
    onSave(
      {
        name: name.trim(),
        description: description.trim(),
        platformFocus,
        durationLabel: `${maxDay} ${maxDay === 1 ? 'day' : 'days'} · ${items.length} ${items.length === 1 ? 'post' : 'posts'}`,
        items,
      },
      initial?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-tpl-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] px-6 py-4">
          <h2 id="plan-tpl-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {initial?.id ? 'Edit Content Plan Template' : 'New Content Plan Template'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close plan template modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="plan-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Template name
              </label>
              <input
                id="plan-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., 30-Day Content Challenge"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2553E8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="plan-focus" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Platform focus
              </label>
              <select
                id="plan-focus"
                value={platformFocus}
                onChange={(e) => setPlatformFocus(e.target.value as Platform | 'Multi-Platform')}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2553E8] focus:outline-none"
              >
                <option value="Multi-Platform">Multi-Platform</option>
                {ALL_PLATFORMS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="plan-desc" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <input
              id="plan-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline the cadence and goal of this plan..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2553E8] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Scheduled slots ({items.length})
              </h3>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Add slot
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
              {items.map((item, idx) => (
                <div key={idx} className="py-3 grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-2">
                    <label className="sr-only">Day offset</label>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={item.dayOffset + 1}
                      onChange={(e) =>
                        updateItem(idx, { dayOffset: Math.max(0, (Number(e.target.value) || 1) - 1) })
                      }
                      title="Day number (1 = start date)"
                      className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-2 py-1.5 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="sr-only">Slot title</label>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => updateItem(idx, { title: e.target.value })}
                      placeholder="Slot title"
                      className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="sr-only">Platform</label>
                    <select
                      value={item.platforms[0] ?? 'Instagram'}
                      onChange={(e) => updateItem(idx, { platforms: [e.target.value as Platform] })}
                      className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-1.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {ALL_PLATFORMS.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="sr-only">Content type</label>
                    <select
                      value={item.contentType}
                      onChange={(e) => updateItem(idx, { contentType: e.target.value as ContentType })}
                      className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-1.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {ALL_CONTENT_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      aria-label={`Remove slot ${idx + 1}`}
                      disabled={items.length <= 1}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2553E8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1D44C4]"
            >
              Save plan template
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
