import React, { useMemo, useState } from 'react';
import { Check, Copy, Hash, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  ALL_CONTENT_TYPES,
  ALL_PLATFORMS,
  ALL_STATUSES,
  ContentPost,
  ContentStatus,
  ContentType,
  DEFAULT_CATEGORIES,
  Platform,
} from '../types';
import {
  filterPosts,
  formatReadableDate,
  formatTime12h,
  getPlatformAccentText,
  getStatusTextColor,
} from '../utils/calendar';

interface PostsViewProps {
  posts: ContentPost[];
  onNewPost: () => void;
  onEditPost: (post: ContentPost) => void;
  onDeletePost: (post: ContentPost) => void;
  onChangeStatus: (postId: string, status: ContentStatus) => void;
}

export const PostsView: React.FC<PostsViewProps> = ({
  posts,
  onNewPost,
  onEditPost,
  onDeletePost,
  onChangeStatus,
}) => {
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<Platform | 'ALL'>('ALL');
  const [status, setStatus] = useState<ContentStatus | 'ALL'>('ALL');
  const [contentType, setContentType] = useState<ContentType | 'ALL'>('ALL');
  const [category, setCategory] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      filterPosts(posts, {
        query,
        platform,
        status,
        contentType,
        category,
        date: dateFilter || undefined,
      }).sort((a, b) =>
        `${b.publishDate} ${b.publishTime}`.localeCompare(`${a.publishDate} ${a.publishTime}`)
      ),
    [posts, query, platform, status, contentType, category, dateFilter]
  );

  const handleCopy = async (key: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1400);
    } catch {
      // clipboard blocked
    }
  };

  const hasActiveFilters =
    query.trim() !== '' ||
    platform !== 'ALL' ||
    status !== 'ALL' ||
    contentType !== 'ALL' ||
    category !== 'ALL' ||
    dateFilter !== '';

  const clearFilters = () => {
    setQuery('');
    setPlatform('ALL');
    setStatus('ALL');
    setContentType('ALL');
    setCategory('ALL');
    setDateFilter('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            All Posts
          </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
          Showing {filtered.length} of {posts.length} posts across your publishing schedule.
        </p>
      </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, caption, or #hashtag..."
              aria-label="Search posts"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] pl-9 pr-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#2553E8] focus:outline-none"
            />
          </div>
          <input
            type="date"
            aria-label="Filter by publishing date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3 py-2 text-sm text-slate-700 dark:text-slate-200 tabular-nums"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter posts by platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value as Platform | 'ALL')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">All platforms</option>
            {ALL_PLATFORMS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            aria-label="Filter posts by status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ContentStatus | 'ALL')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">All statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            aria-label="Filter posts by content type"
            value={contentType}
            onChange={(e) => setContentType(e.target.value as ContentType | 'ALL')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">All types</option>
            {ALL_CONTENT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select
            aria-label="Filter posts by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">All categories</option>
            {DEFAULT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-[#2553E8] dark:text-[#6B93FF] hover:underline whitespace-nowrap px-1"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {posts.length === 0 ? 'No posts yet' : 'No posts match your search'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {posts.length === 0
                ? 'Create your first social media post to build your content queue.'
                : 'Adjust your search keywords or clear active filters.'}
            </p>
            {posts.length === 0 ? (
              <button
                type="button"
                onClick={onNewPost}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#2553E8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D44C4]"
              >
                <Plus className="h-3.5 w-3.5" />
                Create post
              </button>
            ) : (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 text-xs font-medium text-[#2553E8] dark:text-[#6B93FF] hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 pl-5 pr-3">Post</th>
                <th className="py-3 px-3">Platform</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Schedule</th>
                <th className="py-3 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {filtered.map((post) => (
                <tr
                  key={post.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3.5 pl-5 pr-3 max-w-[300px]">
                    <button
                      type="button"
                      onClick={() => onEditPost(post)}
                      className="text-left group"
                    >
                      <div className="font-medium text-slate-900 dark:text-slate-100 group-hover:text-[#2553E8] dark:group-hover:text-[#6B93FF] truncate max-w-[280px]">
                        {post.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate max-w-[280px]">
                        {post.category}
                        {post.caption && ` · ${post.caption.length} chars`}
                      </div>
                    </button>
                  </td>
                  <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                    <span className={`font-medium ${getPlatformAccentText(post.platforms[0])}`}>
                      {post.platforms.join(', ')}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {post.contentType}
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <select
                      aria-label={`Status for ${post.title}`}
                      value={post.status}
                      onChange={(e) => onChangeStatus(post.id, e.target.value as ContentStatus)}
                      className={`rounded-md border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1 text-xs font-medium ${getStatusTextColor(post.status)}`}
                    >
                      {ALL_STATUSES.map((s) => (
                        <option key={s} value={s} className="text-slate-900 bg-white">
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-3 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    <div>{formatReadableDate(post.publishDate)}</div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">
                      {formatTime12h(post.publishTime)}
                    </div>
                  </td>
                  <td className="py-3.5 pl-3 pr-5 whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(`${post.id}-cap`, post.caption)}
                        title="Copy caption"
                        aria-label={`Copy caption for ${post.title}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        {copiedKey === `${post.id}-cap` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(`${post.id}-tag`, post.hashtags)}
                        title="Copy hashtags"
                        aria-label={`Copy hashtags for ${post.title}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        {copiedKey === `${post.id}-tag` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Hash className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditPost(post)}
                        aria-label={`Edit post ${post.title}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePost(post)}
                        aria-label={`Delete post ${post.title}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
