import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  cosineSimilarity,
  countHashtags,
  escapeCsvCell,
  filterIdeas,
  filterPosts,
  formatTime12h,
  generatePostsCsv,
  getDashboardMetrics,
  getMonthGrid,
  getWeekGrid,
  getWeekdayLabels,
  validateImportBundle,
} from './calendar';
import type { ContentIdea, ContentPost } from '../types';

const samplePosts: ContentPost[] = [
  {
    id: 'p1',
    title: 'Launch Teaser Reel',
    description: 'Short teaser for our upcoming template pack',
    platforms: ['Instagram', 'TikTok'],
    contentType: 'Reel',
    caption: 'Big drop arriving Friday. Stay tuned!',
    hashtags: '#creatortools #contentcalendar',
    publishDate: '2026-12-20',
    publishTime: '09:30',
    status: 'Scheduled',
    category: 'Promotion',
    notes: 'Use upbeat track',
    createdAt: '2026-12-18T10:00:00Z',
    updatedAt: '2026-12-18T10:00:00Z',
  },
  {
    id: 'p2',
    title: 'Editing Workflow Breakdown',
    description: 'Long-form tutorial',
    platforms: ['YouTube'],
    contentType: 'Video',
    caption: 'How I edit 5 shorts in under an hour.',
    hashtags: '#youtube #videoediting #workflow',
    publishDate: '2026-12-22',
    publishTime: '14:00',
    status: 'Draft',
    category: 'Tutorial',
    notes: '',
    createdAt: '2026-12-18T11:00:00Z',
    updatedAt: '2026-12-18T11:00:00Z',
  },
  {
    id: 'p3',
    title: 'December Recap Carousel',
    description: 'Highlights from the month',
    platforms: ['LinkedIn', 'Instagram'],
    contentType: 'Carousel',
    caption: 'What worked for our studio this month.',
    hashtags: '#recap #marketing',
    publishDate: '2026-12-28',
    publishTime: '11:00',
    status: 'Published',
    category: 'Storytelling',
    notes: '',
    createdAt: '2026-12-18T12:00:00Z',
    updatedAt: '2026-12-18T12:00:00Z',
  },
];

const sampleIdeas: ContentIdea[] = [
  {
    id: 'i1',
    title: 'Desk setup tour',
    description: 'Minimal filming corner walkthrough',
    category: 'Behind the Scenes',
    notes: 'Shoot near window',
    suggestedPlatforms: ['YouTube', 'Instagram'],
    createdAt: '2026-12-17T10:00:00Z',
    updatedAt: '2026-12-17T10:00:00Z',
  },
  {
    id: 'i2',
    title: 'Hook library carousel',
    description: '10 opening hooks that boost retention',
    category: 'Education',
    notes: '',
    suggestedPlatforms: ['LinkedIn'],
    createdAt: '2026-12-17T11:00:00Z',
    updatedAt: '2026-12-17T11:00:00Z',
  },
];

test('getMonthGrid returns 42 cells starting on requested weekday', () => {
  const sundayGrid = getMonthGrid(2026, 11, 0, '2026-12-19');
  assert.equal(sundayGrid.length, 42);
  assert.equal(sundayGrid[0].date.getDay(), 0);
  const todayCell = sundayGrid.find((c) => c.dateStr === '2026-12-19');
  assert.ok(todayCell?.isToday);

  const mondayGrid = getMonthGrid(2026, 11, 1, '2026-12-19');
  assert.equal(mondayGrid.length, 42);
  assert.equal(mondayGrid[0].date.getDay(), 1);
  assert.equal(getWeekdayLabels(1)[0], 'Mon');
  assert.equal(getWeekdayLabels(0)[0], 'Sun');
});

test('getWeekGrid returns 7 consecutive days including anchor', () => {
  const week = getWeekGrid('2026-12-19', 1, '2026-12-19');
  assert.equal(week.length, 7);
  assert.equal(week[0].date.getDay(), 1);
  assert.ok(week.some((d) => d.dateStr === '2026-12-19'));
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('filterPosts matches platform, status, category, and hashtag search', () => {
  assert.equal(filterPosts(samplePosts, { platform: 'Instagram' }).length, 2);
  assert.equal(filterPosts(samplePosts, { status: 'Draft' }).length, 1);
  assert.equal(filterPosts(samplePosts, { contentType: 'Carousel' }).length, 1);
  assert.equal(filterPosts(samplePosts, { query: '#workflow' }).length, 1);
  assert.equal(filterPosts(samplePosts, { query: 'Friday' }).length, 1);
  assert.equal(filterPosts(samplePosts, { date: '2026-12-22' })[0].id, 'p2');
});

test('filterIdeas matches query and category', () => {
  assert.equal(filterIdeas(sampleIdeas, 'window', 'ALL').length, 1);
  assert.equal(filterIdeas(sampleIdeas, '', 'Education')[0].id, 'i2');
});

test('getDashboardMetrics aggregates statuses and platform distribution', () => {
  const metrics = getDashboardMetrics(samplePosts, sampleIdeas);
  assert.equal(metrics.totalIdeas, 2);
  assert.equal(metrics.scheduled, 1);
  assert.equal(metrics.drafts, 1);
  assert.equal(metrics.published, 1);
  assert.equal(metrics.platformDistribution[0].platform, 'Instagram');
  assert.equal(metrics.platformDistribution[0].count, 2);
});

test('CSV generation escapes quotes, commas, and newlines', () => {
  assert.equal(escapeCsvCell('a,b'), '"a,b"');
  assert.equal(escapeCsvCell('say "hi"'), '"say ""hi"""');
  const csv = generatePostsCsv(samplePosts);
  assert.ok(csv.startsWith('ID,Title,Platforms,Content Type,Status'));
  assert.ok(csv.includes('Instagram; TikTok'));
});

test('validateImportBundle validates valid and malformed payloads', () => {
  assert.equal(validateImportBundle(null).valid, false);
  assert.equal(validateImportBundle({}).valid, false);
  assert.equal(validateImportBundle({ posts: [{ description: 'no title' }] }).valid, false);

  const ok = validateImportBundle({
    posts: [{ title: 'Imported post', platforms: ['YouTube', 'InvalidPlatform'], status: 'Scheduled' }],
    ideas: [{ title: 'Imported idea', category: 'Education' }],
  });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.bundle?.posts?.[0].platforms, ['YouTube']);
  assert.equal(ok.bundle?.ideas?.[0].title, 'Imported idea');
});

test('cosineSimilarity and helpers work accurately', () => {
  assert.equal(Math.round(cosineSimilarity([1, 0], [1, 0]) * 100), 100);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(countHashtags('Hello #creator #content_2026!'), 2);
  assert.equal(formatTime12h('14:05'), '2:05 PM');
  assert.equal(formatTime12h('00:30'), '12:30 AM');
});
