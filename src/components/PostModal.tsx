import React, { useEffect, useState } from 'react';
import { Check, Copy, Trash2, X } from 'lucide-react';
import {
  ALL_CONTENT_TYPES,
  ALL_PLATFORMS,
  ALL_STATUSES,
  CaptionTemplate,
  ContentPost,
  ContentStatus,
  ContentType,
  DEFAULT_CATEGORIES,
  Platform,
} from '../types';
import { countHashtags, formatDateISO } from '../utils/calendar';

interface PostModalProps {
  open: boolean;
  initialPost?: Partial<ContentPost> | null;
  captionTemplates: CaptionTemplate[];
  defaultPlatform: Platform;
  defaultStatus: ContentStatus;
  onClose: () => void;
  onSave: (post: Omit<ContentPost, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => void;
  onDelete?: (post: ContentPost) => void;
}

export const PostModal: React.FC<PostModalProps> = ({
  open,
  initialPost,
  captionTemplates,
  defaultPlatform,
  defaultStatus,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [platforms, setPlatforms] = useState<Platform[]>([defaultPlatform]);
  const [contentType, setContentType] = useState<ContentType>('Image');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [publishDate, setPublishDate] = useState(formatDateISO(new Date()));
  const [publishTime, setPublishTime] = useState('10:00');
  const [status, setStatus] = useState<ContentStatus>(defaultStatus);
  const [category, setCategory] = useState('Education');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'caption' | 'hashtags' | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(initialPost?.title ?? '');
    setDescription(initialPost?.description ?? '');
    setPlatforms(
      initialPost?.platforms && initialPost.platforms.length > 0
        ? initialPost.platforms
        : [defaultPlatform]
    );
    setContentType(initialPost?.contentType ?? 'Reel');
    setCaption(initialPost?.caption ?? '');
    setHashtags(initialPost?.hashtags ?? '');
    setPublishDate(initialPost?.publishDate ?? formatDateISO(new Date()));
    setPublishTime(initialPost?.publishTime ?? '10:00');
    setStatus(initialPost?.status ?? defaultStatus);
    setCategory(initialPost?.category ?? 'Education');
    setNotes(initialPost?.notes ?? '');
    setError(null);
    setCopiedField(null);
  }, [open, initialPost, defaultPlatform, defaultStatus]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isEditing = Boolean(initialPost?.id);

  const togglePlatform = (p: Platform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const handleCopy = async (field: 'caption' | 'hashtags', value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // clipboard blocked
    }
  };

  const applyCaptionTemplate = (templateId: string) => {
    const tpl = captionTemplates.find((t) => t.id === templateId);
    if (!tpl) return;
    setCaption(tpl.caption);
    if (tpl.hashtags) {
      setHashtags((prev) => (prev.trim() ? `${prev.trim()} ${tpl.hashtags}` : tpl.hashtags));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a post title.');
      return;
    }
    if (platforms.length === 0) {
      setError('Select at least one social media platform.');
      return;
    }
    if (!publishDate) {
      setError('Choose a publishing date.');
      return;
    }

    onSave(
      {
        title: title.trim(),
        description: description.trim(),
        platforms,
        contentType,
        caption,
        hashtags: hashtags.trim(),
        publishDate,
        publishTime: publishTime || '10:00',
        status,
        category: category.trim() || 'Education',
        notes: notes.trim(),
        linkedDocId: initialPost?.linkedDocId,
      },
      initialPost?.id
    );
    onClose();
  };

  const hashtagCount = countHashtags(hashtags);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] px-6 py-4">
          <h2
            id="post-modal-title"
            className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {isEditing ? 'Edit Post' : 'New Post'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post editor"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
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

          <div>
            <label
              htmlFor="post-title"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Post title
            </label>
            <input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g., 3 Hooks That Hold Attention Past 3 Seconds"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#2553E8] focus:outline-none focus:ring-2 focus:ring-[#2553E8]/20"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Platforms (select one or more)
            </span>
            <div className="flex flex-wrap gap-2">
              {ALL_PLATFORMS.map((p) => {
                const selected = platforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    aria-pressed={selected}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-[#2553E8] bg-[#2553E8] text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="post-type"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Content type
              </label>
              <select
                id="post-type"
                value={contentType}
                onChange={(e) => setContentType(e.target.value as ContentType)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2553E8] focus:outline-none"
              >
                {ALL_CONTENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="post-status"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Status
              </label>
              <select
                id="post-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2553E8] focus:outline-none"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="post-category"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Category
              </label>
              <select
                id="post-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2553E8] focus:outline-none"
              >
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="post-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Publishing date
              </label>
              <input
                id="post-date"
                type="date"
                value={publishDate}
                onChange={(e) => setPublishDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:border-[#2553E8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="post-time"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Publishing time
              </label>
              <input
                id="post-time"
                type="time"
                value={publishTime}
                onChange={(e) => setPublishTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:border-[#2553E8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="post-description"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Brief / description
            </label>
            <input
              id="post-description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of the angle or visual asset"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#2553E8] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="post-caption"
                className="text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Caption
              </label>
              <div className="flex items-center gap-2">
                {captionTemplates.length > 0 && (
                  <select
                    aria-label="Insert caption template"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) applyCaptionTemplate(e.target.value);
                      e.target.value = '';
                    }}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2 py-1 text-xs text-slate-600 dark:text-slate-300"
                  >
                    <option value="">Insert template...</option>
                    {captionTemplates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name}
                      </option>
                    ))}
                  </select>
                )}
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {caption.length} chars
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('caption', caption)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {copiedField === 'caption' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedField === 'caption' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
            <textarea
              id="post-caption"
              rows={4}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write your caption here..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#2553E8] focus:outline-none focus:ring-2 focus:ring-[#2553E8]/20"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="post-hashtags"
                className="text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Hashtags
              </label>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {hashtagCount} {hashtagCount === 1 ? 'tag' : 'tags'}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('hashtags', hashtags)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {copiedField === 'hashtags' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedField === 'hashtags' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
            <input
              id="post-hashtags"
              type="text"
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              placeholder="#contentcalendar #creatortips #marketing"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#2553E8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="post-notes"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Production notes
            </label>
            <textarea
              id="post-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="B-roll ideas, links to assets, editing reminders..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#2553E8] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div>
              {isEditing && onDelete && initialPost?.id && (
                <button
                  type="button"
                  onClick={() => onDelete(initialPost as ContentPost)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 whitespace-nowrap"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete post
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#2553E8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1D44C4] transition-colors whitespace-nowrap"
              >
                {isEditing ? 'Save changes' : 'Save post'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
