import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  ALL_PLATFORMS,
  ALL_STATUSES,
  CalendarViewMode,
  ContentPost,
  ContentStatus,
  Platform,
} from '../types';
import {
  addDays,
  filterPosts,
  formatDateISO,
  formatReadableDate,
  formatTime12h,
  getMonthGrid,
  getStatusDotColor,
  getStatusTextColor,
  getWeekGrid,
  getWeekdayLabels,
  parseDateISO,
} from '../utils/calendar';

interface CalendarViewProps {
  posts: ContentPost[];
  weekStartsOn: 0 | 1;
  onAddPostForDate: (dateStr: string) => void;
  onEditPost: (post: ContentPost) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  posts,
  weekStartsOn,
  onAddPostForDate,
  onEditPost,
}) => {
  const todayStr = formatDateISO(new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [anchorDate, setAnchorDate] = useState<string>(todayStr);
  const [platformFilter, setPlatformFilter] = useState<Platform | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<ContentStatus | 'ALL'>('ALL');

  const filteredPosts = useMemo(
    () => filterPosts(posts, { platform: platformFilter, status: statusFilter }),
    [posts, platformFilter, statusFilter]
  );

  const postsByDate = useMemo(() => {
    const map = new Map<string, ContentPost[]>();
    for (const p of filteredPosts) {
      const list = map.get(p.publishDate) ?? [];
      list.push(p);
      map.set(p.publishDate, list);
    }
    for (const [k, list] of map.entries()) {
      map.set(
        k,
        list.sort((a, b) => a.publishTime.localeCompare(b.publishTime))
      );
    }
    return map;
  }, [filteredPosts]);

  const anchorObj = parseDateISO(anchorDate);
  const weekdayLabels = getWeekdayLabels(weekStartsOn);

  const monthCells = useMemo(
    () => getMonthGrid(anchorObj.getFullYear(), anchorObj.getMonth(), weekStartsOn, todayStr),
    [anchorObj.getFullYear(), anchorObj.getMonth(), weekStartsOn, todayStr]
  );

  const weekCells = useMemo(
    () => getWeekGrid(anchorDate, weekStartsOn, todayStr),
    [anchorDate, weekStartsOn, todayStr]
  );

  const handlePrev = () => {
    if (viewMode === 'month') {
      const d = new Date(anchorObj.getFullYear(), anchorObj.getMonth() - 1, 1);
      setAnchorDate(formatDateISO(d));
    } else if (viewMode === 'week') {
      setAnchorDate(addDays(anchorDate, -7));
    } else {
      setAnchorDate(addDays(anchorDate, -1));
    }
  };

  const handleNext = () => {
    if (viewMode === 'month') {
      const d = new Date(anchorObj.getFullYear(), anchorObj.getMonth() + 1, 1);
      setAnchorDate(formatDateISO(d));
    } else if (viewMode === 'week') {
      setAnchorDate(addDays(anchorDate, 7));
    } else {
      setAnchorDate(addDays(anchorDate, 1));
    }
  };

  const headingLabel = useMemo(() => {
    if (viewMode === 'month') {
      return anchorObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    if (viewMode === 'week') {
      const first = weekCells[0];
      const last = weekCells[6];
      const fmt = (d: Date) =>
        d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return `${fmt(first.date)} – ${fmt(last.date)}, ${last.date.getFullYear()}`;
    }
    return anchorObj.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [viewMode, anchorObj, weekCells]);

  const dayPosts = postsByDate.get(anchorDate) ?? [];

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous period"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorDate(todayStr)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Today
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next period"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {headingLabel}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented view switcher */}
          <div
            role="tablist"
            aria-label="Calendar view mode"
            className="inline-flex items-center rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1"
          >
            {(['month', 'week', 'day'] as CalendarViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  viewMode === mode
                    ? 'bg-white dark:bg-[#121826] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter calendar by platform"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as Platform | 'ALL')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">All platforms</option>
            {ALL_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter calendar by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ContentStatus | 'ALL')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">All statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onAddPostForDate(anchorDate)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Add to date
          </button>
        </div>
      </div>

      {/* Month View */}
      {viewMode === 'month' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] overflow-x-auto">
          <div className="min-w-[700px]">
            <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800">
              {weekdayLabels.map((label) => (
                <div
                  key={label}
                  className="px-3 py-2.5 text-xs font-medium text-slate-500 dark:text-slate-400"
                >
                  {label}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
              {monthCells.map((cell) => {
                const items = postsByDate.get(cell.dateStr) ?? [];
                return (
                  <div
                    key={cell.dateStr}
                    className={`min-h-[116px] p-2 flex flex-col gap-1.5 group transition-colors ${
                      cell.isCurrentMonth
                        ? 'bg-white dark:bg-[#121826]'
                        : 'bg-slate-50/60 dark:bg-[#0E131E]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setAnchorDate(cell.dateStr);
                          setViewMode('day');
                        }}
                        aria-label={`View ${formatReadableDate(cell.dateStr)}`}
                        className={`inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1 font-mono text-xs tabular-nums transition-colors ${
                          cell.isToday
                            ? 'bg-[#2553E8] text-white font-semibold'
                            : cell.isCurrentMonth
                              ? 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                              : 'text-slate-400 dark:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {cell.dayOfMonth}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddPostForDate(cell.dateStr)}
                        aria-label={`Add post on ${formatReadableDate(cell.dateStr)}`}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-opacity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      {items.slice(0, 3).map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() => onEditPost(post)}
                          className="w-full rounded-md bg-slate-50 dark:bg-[#192133] hover:bg-[#EEF2FF] dark:hover:bg-[#1D2A4A] px-2 py-1 text-left transition-colors"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`h-1.5 w-1.5 rounded-full shrink-0 ${getStatusDotColor(post.status)}`}
                              aria-hidden="true"
                            />
                            <span className="text-[11px] font-medium text-slate-800 dark:text-slate-100 truncate">
                              {post.title}
                            </span>
                          </div>
                          <div className="pl-3 text-[10px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                            {formatTime12h(post.publishTime)} · {post.platforms[0]}
                          </div>
                        </button>
                      ))}
                      {items.length > 3 && (
                        <button
                          type="button"
                          onClick={() => {
                            setAnchorDate(cell.dateStr);
                            setViewMode('day');
                          }}
                          className="pl-2 text-[11px] font-medium text-[#2553E8] dark:text-[#6B93FF] hover:underline"
                        >
                          +{items.length - 3} more
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Week View */}
      {viewMode === 'week' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] overflow-x-auto">
          <div className="min-w-[780px] grid grid-cols-7 divide-x divide-slate-200 dark:divide-slate-800">
            {weekCells.map((cell) => {
              const items = postsByDate.get(cell.dateStr) ?? [];
              return (
                <div key={cell.dateStr} className="min-h-[380px] flex flex-col">
                  <div className="px-3 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {cell.date.toLocaleDateString('en-US', { weekday: 'short' })}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAnchorDate(cell.dateStr);
                          setViewMode('day');
                        }}
                        className={`mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-md font-mono text-sm font-semibold tabular-nums ${
                          cell.isToday
                            ? 'bg-[#2553E8] text-white'
                            : 'text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {cell.dayOfMonth}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddPostForDate(cell.dateStr)}
                      aria-label={`Add post on ${formatReadableDate(cell.dateStr)}`}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="p-2.5 space-y-2 flex-1">
                    {items.map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => onEditPost(post)}
                        className="w-full rounded-lg bg-slate-50 dark:bg-[#192133] hover:bg-[#EEF2FF] dark:hover:bg-[#1D2A4A] p-2.5 text-left transition-colors"
                      >
                        <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatTime12h(post.publishTime)}
                        </div>
                        <div className="mt-1 text-xs font-medium text-slate-900 dark:text-slate-100 leading-snug">
                          {post.title}
                        </div>
                        <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {post.platforms.join(', ')}
                          <span aria-hidden="true"> · </span>
                          <span className={getStatusTextColor(post.status)}>{post.status}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Day View */}
      {viewMode === 'day' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <div className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
              {dayPosts.length} {dayPosts.length === 1 ? 'post' : 'posts'} scheduled for{' '}
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {formatReadableDate(anchorDate)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onAddPostForDate(anchorDate)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2553E8] dark:text-[#6B93FF] hover:underline"
            >
              <Plus className="h-3.5 w-3.5" />
              Add post to this day
            </button>
          </div>

          {dayPosts.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Nothing planned for {formatReadableDate(anchorDate)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Add a post or switch to month view to browse nearby dates.
              </p>
              <button
                type="button"
                onClick={() => onAddPostForDate(anchorDate)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#2553E8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D44C4]"
              >
                <Plus className="h-3.5 w-3.5" />
                Schedule post
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {dayPosts.map((post) => (
                <li key={post.id}>
                  <button
                    type="button"
                    onClick={() => onEditPost(post)}
                    className="w-full px-6 py-5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors flex flex-col sm:flex-row sm:items-start gap-4"
                  >
                    <div className="font-mono text-sm font-medium text-slate-500 dark:text-slate-400 tabular-nums w-24 shrink-0">
                      {formatTime12h(post.publishTime)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-base font-medium text-slate-900 dark:text-slate-100">
                        {post.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{post.platforms.join(', ')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.contentType}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-medium ${getStatusTextColor(post.status)}`}>
                          {post.status}
                        </span>
                      </div>
                      {post.caption && (
                        <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                          {post.caption}
                        </p>
                      )}
                      {post.hashtags && (
                        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                          {post.hashtags}
                        </p>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
