export type Platform =
  | 'YouTube'
  | 'Instagram'
  | 'TikTok'
  | 'Facebook'
  | 'LinkedIn'
  | 'Pinterest'
  | 'X (Twitter)'
  | 'Other';

export type ContentType =
  | 'Image'
  | 'Video'
  | 'Reel'
  | 'Short'
  | 'Carousel'
  | 'Story'
  | 'Text post'
  | 'Blog post';

export type ContentStatus =
  | 'Idea'
  | 'Draft'
  | 'In Progress'
  | 'Ready'
  | 'Scheduled'
  | 'Published';

export type NavTab =
  | 'dashboard'
  | 'calendar'
  | 'ideas'
  | 'posts'
  | 'templates'
  | 'studio'
  | 'workspace'
  | 'settings';

export type CalendarViewMode = 'month' | 'week' | 'day';

export interface ContentPost {
  id: string;
  title: string;
  description: string;
  platforms: Platform[];
  contentType: ContentType;
  caption: string;
  hashtags: string;
  publishDate: string; // YYYY-MM-DD
  publishTime: string; // HH:mm
  status: ContentStatus;
  category: string;
  notes: string;
  linkedDocId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContentIdea {
  id: string;
  title: string;
  description: string;
  category: string;
  notes: string;
  suggestedPlatforms: Platform[];
  createdAt: string;
  updatedAt: string;
}

export interface PlanTemplateItem {
  dayOffset: number; // 0 = start date
  title: string;
  description: string;
  platforms: Platform[];
  contentType: ContentType;
  caption: string;
  hashtags: string;
  publishTime: string;
  category: string;
}

export interface PlanTemplate {
  id: string;
  name: string;
  description: string;
  platformFocus: Platform | 'Multi-Platform';
  durationLabel: string;
  items: PlanTemplateItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CaptionTemplate {
  id: string;
  name: string;
  category: string;
  caption: string;
  hashtags: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityEntry {
  id: string;
  action: string;
  targetTitle: string;
  kind: 'post' | 'idea' | 'template' | 'data' | 'research';
  timestamp: string;
}

export interface UserPreferences {
  weekStartsOn: 0 | 1; // 0 = Sunday, 1 = Monday
  defaultPlatform: Platform;
  defaultStatus: ContentStatus;
  theme: 'light' | 'dark';
  creatorName: string;
}

export interface AppDataBundle {
  version: 1;
  exportedAt: string;
  posts: ContentPost[];
  ideas: ContentIdea[];
  planTemplates: PlanTemplate[];
  captionTemplates: CaptionTemplate[];
  activities: ActivityEntry[];
  preferences: UserPreferences;
}

export const ALL_PLATFORMS: Platform[] = [
  'YouTube',
  'Instagram',
  'TikTok',
  'Facebook',
  'LinkedIn',
  'Pinterest',
  'X (Twitter)',
  'Other',
];

export const ALL_CONTENT_TYPES: ContentType[] = [
  'Image',
  'Video',
  'Reel',
  'Short',
  'Carousel',
  'Story',
  'Text post',
  'Blog post',
];

export const ALL_STATUSES: ContentStatus[] = [
  'Idea',
  'Draft',
  'In Progress',
  'Ready',
  'Scheduled',
  'Published',
];

export const DEFAULT_CATEGORIES: string[] = [
  'Education',
  'Product',
  'Behind the Scenes',
  'Community',
  'Promotion',
  'Industry News',
  'Storytelling',
  'Tutorial',
];
