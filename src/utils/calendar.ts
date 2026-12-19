import {
  ALL_CONTENT_TYPES,
  ALL_PLATFORMS,
  ALL_STATUSES,
  AppDataBundle,
  ContentIdea,
  ContentPost,
  ContentStatus,
  ContentType,
  Platform,
} from '../types';

export interface CalendarDayCell {
  dateStr: string; // YYYY-MM-DD
  date: Date;
  dayOfMonth: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateISO(dateStr: string): Date {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return new Date();
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function addDays(dateStr: string, offset: number): string {
  const d = parseDateISO(dateStr);
  d.setDate(d.getDate() + offset);
  return formatDateISO(d);
}

export function getMonthGrid(
  year: number,
  monthIndex: number,
  weekStartsOn: 0 | 1,
  todayStr: string = formatDateISO(new Date())
): CalendarDayCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startDayOfWeek = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const leadDays = (startDayOfWeek - weekStartsOn + 7) % 7;
  const startDate = new Date(year, monthIndex, 1 - leadDays);

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(startDate);
    cellDate.setDate(startDate.getDate() + i);
    const dateStr = formatDateISO(cellDate);
    cells.push({
      dateStr,
      date: cellDate,
      dayOfMonth: cellDate.getDate(),
      isCurrentMonth: cellDate.getMonth() === monthIndex,
      isToday: dateStr === todayStr,
    });
  }
  return cells;
}

export function getWeekGrid(
  anchorDateStr: string,
  weekStartsOn: 0 | 1,
  todayStr: string = formatDateISO(new Date())
): CalendarDayCell[] {
  const anchor = parseDateISO(anchorDateStr);
  const dayOfWeek = anchor.getDay();
  const leadDays = (dayOfWeek - weekStartsOn + 7) % 7;
  const start = new Date(anchor);
  start.setDate(anchor.getDate() - leadDays);

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < 7; i++) {
    const cellDate = new Date(start);
    cellDate.setDate(start.getDate() + i);
    const dateStr = formatDateISO(cellDate);
    cells.push({
      dateStr,
      date: cellDate,
      dayOfMonth: cellDate.getDate(),
      isCurrentMonth: cellDate.getMonth() === anchor.getMonth(),
      isToday: dateStr === todayStr,
    });
  }
  return cells;
}

export function getWeekdayLabels(weekStartsOn: 0 | 1): string[] {
  const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  if (weekStartsOn === 1) {
    return [...labels.slice(1), labels[0]];
  }
  return labels;
}

export function formatReadableDate(dateStr: string): string {
  const d = parseDateISO(dateStr);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime12h(timeStr: string): string {
  if (!timeStr || !timeStr.includes(':')) return timeStr || '';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export interface PostFilters {
  query?: string;
  platform?: Platform | 'ALL';
  status?: ContentStatus | 'ALL';
  contentType?: ContentType | 'ALL';
  category?: string | 'ALL';
  date?: string; // exact YYYY-MM-DD or empty
}

export function filterPosts(posts: ContentPost[], filters: PostFilters): ContentPost[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  return posts.filter((post) => {
    if (filters.platform && filters.platform !== 'ALL' && !post.platforms.includes(filters.platform)) {
      return false;
    }
    if (filters.status && filters.status !== 'ALL' && post.status !== filters.status) {
      return false;
    }
    if (filters.contentType && filters.contentType !== 'ALL' && post.contentType !== filters.contentType) {
      return false;
    }
    if (filters.category && filters.category !== 'ALL' && post.category !== filters.category) {
      return false;
    }
    if (filters.date && post.publishDate !== filters.date) {
      return false;
    }
    if (q) {
      const hay = `${post.title} ${post.description} ${post.caption} ${post.hashtags} ${post.category} ${post.notes}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function filterIdeas(
  ideas: ContentIdea[],
  query: string,
  category: string | 'ALL'
): ContentIdea[] {
  const q = query.trim().toLowerCase();
  return ideas.filter((idea) => {
    if (category && category !== 'ALL' && idea.category !== category) {
      return false;
    }
    if (q) {
      const hay = `${idea.title} ${idea.description} ${idea.category} ${idea.notes}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function getDashboardMetrics(posts: ContentPost[], ideas: ContentIdea[]) {
  let scheduled = 0;
  let drafts = 0;
  let inProgress = 0;
  let ready = 0;
  let published = 0;

  const platformCounts: Record<Platform, number> = {
    YouTube: 0,
    Instagram: 0,
    TikTok: 0,
    Facebook: 0,
    LinkedIn: 0,
    Pinterest: 0,
    'X (Twitter)': 0,
    Other: 0,
  };

  for (const p of posts) {
    if (p.status === 'Scheduled') scheduled += 1;
    else if (p.status === 'Draft') drafts += 1;
    else if (p.status === 'In Progress') inProgress += 1;
    else if (p.status === 'Ready') ready += 1;
    else if (p.status === 'Published') published += 1;

    for (const plat of p.platforms) {
      if (plat in platformCounts) {
        platformCounts[plat] += 1;
      }
    }
  }

  return {
    totalIdeas: ideas.length,
    totalPosts: posts.length,
    scheduled,
    drafts,
    inProgress,
    ready,
    published,
    platformDistribution: ALL_PLATFORMS.map((platform) => ({
      platform,
      count: platformCounts[platform],
    }))
      .filter((entry) => entry.count > 0)
      .sort((a, b) => b.count - a.count),
  };
}

export function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generatePostsCsv(posts: ContentPost[]): string {
  const header = [
    'ID',
    'Title',
    'Platforms',
    'Content Type',
    'Status',
    'Category',
    'Publish Date',
    'Publish Time',
    'Description',
    'Caption',
    'Hashtags',
    'Notes',
  ];
  const rows = posts.map((p) =>
    [
      p.id,
      p.title,
      p.platforms.join('; '),
      p.contentType,
      p.status,
      p.category,
      p.publishDate,
      p.publishTime,
      p.description,
      p.caption,
      p.hashtags,
      p.notes,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}

export function validateImportBundle(raw: unknown): {
  valid: boolean;
  error?: string;
  bundle?: Partial<AppDataBundle>;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'Imported file must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.posts) && !Array.isArray(obj.ideas)) {
    return { valid: false, error: 'JSON must contain at least a "posts" or "ideas" array.' };
  }

  const sanitizedPosts: ContentPost[] = [];
  if (Array.isArray(obj.posts)) {
    for (let i = 0; i < obj.posts.length; i++) {
      const item = obj.posts[i];
      if (!item || typeof item !== 'object') {
        return { valid: false, error: `Invalid post record at index ${i}.` };
      }
      const p = item as Record<string, unknown>;
      if (typeof p.title !== 'string' || !p.title.trim()) {
        return { valid: false, error: `Post at index ${i} is missing a valid title.` };
      }
      const platforms = Array.isArray(p.platforms)
        ? (p.platforms.filter((pl): pl is Platform => ALL_PLATFORMS.includes(pl as Platform)))
        : [];
      sanitizedPosts.push({
        id: typeof p.id === 'string' && p.id ? p.id : `post-imp-${Date.now()}-${i}`,
        title: p.title.trim(),
        description: typeof p.description === 'string' ? p.description : '',
        platforms: platforms.length > 0 ? platforms : ['Instagram'],
        contentType: ALL_CONTENT_TYPES.includes(p.contentType as ContentType)
          ? (p.contentType as ContentType)
          : 'Image',
        caption: typeof p.caption === 'string' ? p.caption : '',
        hashtags: typeof p.hashtags === 'string' ? p.hashtags : '',
        publishDate:
          typeof p.publishDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.publishDate)
            ? p.publishDate
            : formatDateISO(new Date()),
        publishTime:
          typeof p.publishTime === 'string' && /^\d{2}:\d{2}$/.test(p.publishTime)
            ? p.publishTime
            : '10:00',
        status: ALL_STATUSES.includes(p.status as ContentStatus)
          ? (p.status as ContentStatus)
          : 'Draft',
        category: typeof p.category === 'string' ? p.category : 'Education',
        notes: typeof p.notes === 'string' ? p.notes : '',
        linkedDocId: typeof p.linkedDocId === 'string' ? p.linkedDocId : undefined,
        createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
        updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
      });
    }
  }

  const sanitizedIdeas: ContentIdea[] = [];
  if (Array.isArray(obj.ideas)) {
    for (let i = 0; i < obj.ideas.length; i++) {
      const item = obj.ideas[i];
      if (!item || typeof item !== 'object') {
        return { valid: false, error: `Invalid idea record at index ${i}.` };
      }
      const d = item as Record<string, unknown>;
      if (typeof d.title !== 'string' || !d.title.trim()) {
        return { valid: false, error: `Idea at index ${i} is missing a valid title.` };
      }
      const suggestedPlatforms = Array.isArray(d.suggestedPlatforms)
        ? d.suggestedPlatforms.filter((pl): pl is Platform => ALL_PLATFORMS.includes(pl as Platform))
        : [];
      sanitizedIdeas.push({
        id: typeof d.id === 'string' && d.id ? d.id : `idea-imp-${Date.now()}-${i}`,
        title: d.title.trim(),
        description: typeof d.description === 'string' ? d.description : '',
        category: typeof d.category === 'string' ? d.category : 'Education',
        notes: typeof d.notes === 'string' ? d.notes : '',
        suggestedPlatforms,
        createdAt: typeof d.createdAt === 'string' ? d.createdAt : new Date().toISOString(),
        updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : new Date().toISOString(),
      });
    }
  }

  return {
    valid: true,
    bundle: {
      posts: sanitizedPosts,
      ideas: sanitizedIdeas,
      planTemplates: Array.isArray(obj.planTemplates) ? (obj.planTemplates as AppDataBundle['planTemplates']) : undefined,
      captionTemplates: Array.isArray(obj.captionTemplates) ? (obj.captionTemplates as AppDataBundle['captionTemplates']) : undefined,
      preferences: obj.preferences && typeof obj.preferences === 'object' ? (obj.preferences as AppDataBundle['preferences']) : undefined,
    },
  };
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export function countHashtags(raw: string): number {
  const matches = raw.match(/#[\p{L}\p{N}_]+/gu);
  return matches ? matches.length : 0;
}

export function getStatusDotColor(status: ContentStatus): string {
  switch (status) {
    case 'Idea':
      return 'bg-slate-400';
    case 'Draft':
      return 'bg-amber-600';
    case 'In Progress':
      return 'bg-sky-600';
    case 'Ready':
      return 'bg-indigo-600';
    case 'Scheduled':
      return 'bg-[#2553E8]';
    case 'Published':
      return 'bg-emerald-600';
  }
}

export function getStatusTextColor(status: ContentStatus): string {
  switch (status) {
    case 'Idea':
      return 'text-slate-600 dark:text-slate-400';
    case 'Draft':
      return 'text-amber-700 dark:text-amber-400';
    case 'In Progress':
      return 'text-sky-700 dark:text-sky-400';
    case 'Ready':
      return 'text-indigo-700 dark:text-indigo-400';
    case 'Scheduled':
      return 'text-[#2553E8] dark:text-[#6B93FF]';
    case 'Published':
      return 'text-emerald-700 dark:text-emerald-400';
  }
}

export function getPlatformAccentText(platform: Platform): string {
  switch (platform) {
    case 'YouTube':
      return 'text-red-700 dark:text-red-400';
    case 'Instagram':
      return 'text-pink-700 dark:text-pink-400';
    case 'TikTok':
      return 'text-slate-800 dark:text-slate-200';
    case 'Facebook':
      return 'text-blue-700 dark:text-blue-400';
    case 'LinkedIn':
      return 'text-sky-800 dark:text-sky-400';
    case 'Pinterest':
      return 'text-rose-700 dark:text-rose-400';
    case 'X (Twitter)':
      return 'text-zinc-800 dark:text-zinc-200';
    default:
      return 'text-slate-600 dark:text-slate-400';
  }
}
