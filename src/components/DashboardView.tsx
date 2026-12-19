import React from 'react';
import { ArrowRight, CalendarDays, Lightbulb, Plus, Radio, Search } from 'lucide-react';
import {
  ActivityEntry,
  ContentIdea,
  ContentPost,
  NavTab,
} from '../types';
import {
  formatDateISO,
  formatReadableDate,
  formatTime12h,
  getDashboardMetrics,
  getPlatformAccentText,
  getStatusTextColor,
} from '../utils/calendar';

interface DashboardViewProps {
  posts: ContentPost[];
  ideas: ContentIdea[];
  activities: ActivityEntry[];
  creatorName: string;
  onNewPost: () => void;
  onNewIdea: () => void;
  onEditPost: (post: ContentPost) => void;
  onNavigate: (tab: NavTab, studioTab?: 'research' | 'translate' | 'semantic') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  posts,
  ideas,
  activities,
  creatorName,
  onNewPost,
  onNewIdea,
  onEditPost,
  onNavigate,
}) => {
  const metrics = getDashboardMetrics(posts, ideas);
  const todayStr = formatDateISO(new Date());

  const upcomingPosts = posts
    .filter((p) => p.status !== 'Published' && p.publishDate >= todayStr)
    .sort((a, b) =>
      `${a.publishDate} ${a.publishTime}`.localeCompare(`${b.publishDate} ${b.publishTime}`)
    )
    .slice(0, 6);

  const maxPlatformCount = Math.max(
    1,
    ...metrics.platformDistribution.map((d) => d.count)
  );

  const formatRelativeTime = (iso: string) => {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome back, {creatorName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {upcomingPosts.length > 0
              ? `You have ${upcomingPosts.length} upcoming ${upcomingPosts.length === 1 ? 'post' : 'posts'} lined up on your publishing schedule.`
              : 'Your schedule is clear. Draft a post or convert an idea to get started.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onNewIdea}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Lightbulb className="h-4 w-4" />
            Save idea
          </button>
          <button
            type="button"
            onClick={onNewPost}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-4 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add content
          </button>
        </div>
      </div>

      {/* Flat single-elevation 4-column metric strip */}
      <section
        aria-label="Content statistics"
        className="grid grid-cols-2 lg:grid-cols-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] overflow-hidden"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Content ideas
          </div>
          <div className="mt-2 font-display text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.totalIdeas}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Ready to convert
          </div>
        </div>
        <div className="p-5 border-l border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Scheduled
          </div>
          <div className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#2553E8] dark:text-[#6B93FF]">
            {metrics.scheduled}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.ready} marked ready
          </div>
        </div>
        <div className="p-5 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Drafts
          </div>
          <div className="mt-2 font-display text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.drafts + metrics.inProgress}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.inProgress} in progress
          </div>
        </div>
        <div className="p-5 border-t border-l lg:border-t-0 border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Published
          </div>
          <div className="mt-2 font-display text-3xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {metrics.published}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {metrics.totalPosts} total posts
          </div>
        </div>
      </section>

      {/* Main 2-column content area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upcoming posts */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Upcoming posts
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2553E8] dark:text-[#6B93FF] hover:underline whitespace-nowrap"
            >
              Open calendar
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {upcomingPosts.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <CalendarDays className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
                No upcoming posts scheduled
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Plan your next release to see it appear on your publishing timeline.
              </p>
              <button
                type="button"
                onClick={onNewPost}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#2553E8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D44C4]"
              >
                <Plus className="h-3.5 w-3.5" />
                Schedule first post
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {upcomingPosts.map((post) => (
                <li key={post.id}>
                  <button
                    type="button"
                    onClick={() => onEditPost(post)}
                    className="w-full px-6 py-4 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {post.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className={getPlatformAccentText(post.platforms[0])}>
                          {post.platforms.join(', ')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{post.contentType}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-medium ${getStatusTextColor(post.status)}`}>
                          {post.status}
                        </span>
                      </div>
                    </div>
                    <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0 sm:text-right">
                      <div>{formatReadableDate(post.publishDate)}</div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500">
                        {formatTime12h(post.publishTime)}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Right column: Distribution & Activity */}
        <div className="lg:col-span-5 space-y-6">
          {/* Platform distribution */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Distribution by platform
            </h2>
            {metrics.platformDistribution.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                Add posts to track how your schedule balances across platforms.
              </p>
            ) : (
              <div className="mt-4 space-y-3.5">
                {metrics.platformDistribution.map((entry) => {
                  const widthPct = Math.max(8, Math.round((entry.count / maxPlatformCount) * 100));
                  return (
                    <div key={entry.platform}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {entry.platform}
                        </span>
                        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {entry.count}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2553E8]"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Quick studio shortcuts */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Quick tools
            </h2>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
              <button
                type="button"
                onClick={() => onNavigate('studio', 'research')}
                className="w-full py-3 flex items-center justify-between text-left hover:text-[#2553E8] dark:hover:text-[#6B93FF] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  <Search className="h-4 w-4 text-slate-400" />
                  Run topic deep research
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('studio', 'translate')}
                className="w-full py-3 flex items-center justify-between text-left hover:text-[#2553E8] dark:hover:text-[#6B93FF] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  <Radio className="h-4 w-4 text-slate-400" />
                  Open live voice translator
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          </section>

          {/* Recent activity */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent activity
            </h2>
            {activities.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Changes to your posts, ideas, and templates appear here.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
                {activities.slice(0, 6).map((act) => (
                  <li key={act.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0 text-xs">
                      <span className="text-slate-500 dark:text-slate-400">{act.action}: </span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {act.targetTitle}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                      {formatRelativeTime(act.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
