import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Lightbulb, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ContentIdea, DEFAULT_CATEGORIES } from '../types';
import { filterIdeas, formatReadableDate } from '../utils/calendar';

interface IdeasViewProps {
  ideas: ContentIdea[];
  onAddIdea: () => void;
  onEditIdea: (idea: ContentIdea) => void;
  onDeleteIdea: (idea: ContentIdea) => void;
  onConvertToPost: (idea: ContentIdea) => void;
}

export const IdeasView: React.FC<IdeasViewProps> = ({
  ideas,
  onAddIdea,
  onEditIdea,
  onDeleteIdea,
  onConvertToPost,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    for (const idea of ideas) {
      if (idea.category) set.add(idea.category);
    }
    return Array.from(set);
  }, [ideas]);

  const filtered = useMemo(
    () => filterIdeas(ideas, query, categoryFilter),
    [ideas, query, categoryFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Content Ideas
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Capture concepts early, organize by category, and convert ready ideas into scheduled posts.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddIdea}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2553E8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D44C4] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add idea
        </button>
      </div>

      {/* Search & filter bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ideas by title, description, or notes..."
            aria-label="Search content ideas"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] pl-9 pr-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#2553E8] focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter ideas by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3 py-2 text-sm text-slate-700 dark:text-slate-200 sm:w-52"
        >
          <option value="ALL">All categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Grid of ideas */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] px-6 py-16 text-center">
          <Lightbulb className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
            {ideas.length === 0 ? 'No content ideas saved yet' : 'No ideas match your filters'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {ideas.length === 0
              ? 'Save rough hooks and themes before committing them to a publishing date.'
              : 'Try clearing your search query or choosing a different category.'}
          </p>
          {ideas.length === 0 && (
            <button
              type="button"
              onClick={onAddIdea}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#2553E8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D44C4]"
            >
              <Plus className="h-3.5 w-3.5" />
              Save first idea
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((idea) => (
            <article
              key={idea.id}
              className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-5"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {idea.category}
                  {idea.suggestedPlatforms.length > 0 && (
                    <>
                      <span aria-hidden="true"> · </span>
                      {idea.suggestedPlatforms.join(', ')}
                    </>
                  )}
                </span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                  {formatReadableDate(idea.createdAt.slice(0, 10))}
                </span>
              </div>

              <h2 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {idea.title}
              </h2>

              {idea.description && (
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed flex-1">
                  {idea.description}
                </p>
              )}

              {idea.notes && (
                <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2.5">
                  Note: {idea.notes}
                </p>
              )}

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onConvertToPost(idea)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2553E8] dark:text-[#6B93FF] hover:underline whitespace-nowrap"
                >
                  Convert to post
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditIdea(idea)}
                    aria-label={`Edit idea ${idea.title}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteIdea(idea)}
                    aria-label={`Delete idea ${idea.title}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
