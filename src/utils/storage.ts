import {
  ActivityEntry,
  CaptionTemplate,
  ContentIdea,
  ContentPost,
  PlanTemplate,
  UserPreferences,
} from '../types';
import { addDays, formatDateISO } from './calendar';

export const STORAGE_KEYS = {
  posts: 'ccb_posts_v1',
  ideas: 'ccb_ideas_v1',
  planTemplates: 'ccb_plan_templates_v1',
  captionTemplates: 'ccb_caption_templates_v1',
  activities: 'ccb_activities_v1',
  preferences: 'ccb_preferences_v1',
  initialized: 'ccb_initialized_v1',
} as const;

export const DEFAULT_PREFERENCES: UserPreferences = {
  weekStartsOn: 1,
  defaultPlatform: 'Instagram',
  defaultStatus: 'Draft',
  theme: 'light',
  creatorName: 'Creator Studio',
};

export function createSeedData() {
  const today = formatDateISO(new Date());
  const nowIso = new Date().toISOString();

  const posts: ContentPost[] = [
    {
      id: 'post-seed-1',
      title: 'How I Batch-Film a Week of Reels in 2 Hours',
      description: 'Walkthrough of lighting setup, shot list, and quick batching routine for busy creators.',
      platforms: ['Instagram', 'TikTok'],
      contentType: 'Reel',
      caption: 'You do not need a whole weekend to film next week’s content. Here is my 3-step batching checklist that saves 6+ hours every week. Which step do you want broken down next?',
      hashtags: '#contentcreator #reelsworkflow #batchcreating #socialmediatips #creatorstudio',
      publishDate: addDays(today, 1),
      publishTime: '10:00',
      status: 'Scheduled',
      category: 'Tutorial',
      notes: 'Add on-screen timer overlay for each filming block.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'post-seed-2',
      title: '2027 Content Calendar Framework (Free Walkthrough)',
      description: 'Long-form YouTube guide showing weekly content pillars and quarterly planning.',
      platforms: ['YouTube'],
      contentType: 'Video',
      caption: 'Stop staring at a blank screen before posting. In this video we map out 4 repeatable content pillars so every week has balance across discovery, trust, and conversion.',
      hashtags: '#youtube #contentstrategy #contentcalendar #marketingtips',
      publishDate: addDays(today, 3),
      publishTime: '15:00',
      status: 'Ready',
      category: 'Education',
      notes: 'Upload thumbnail variant B and add chapter timestamps.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'post-seed-3',
      title: '5 Caption Hooks That Double Carousel Saves',
      description: 'Clean swipeable deck contrasting weak vs. high-retention opening slides.',
      platforms: ['LinkedIn', 'Instagram'],
      contentType: 'Carousel',
      caption: 'Your first slide earns the second slide. Swipe through 5 hook structures I reuse across client calendars—save this for your next draft session.',
      hashtags: '#copywriting #linkedincreator #carousels #growthmarketing',
      publishDate: addDays(today, 5),
      publishTime: '09:00',
      status: 'In Progress',
      category: 'Education',
      notes: 'Slide 4 needs updated before/after example.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'post-seed-4',
      title: 'Behind the Scenes: Audio & Desk Reset',
      description: 'Quick candid update while prepping scripts for Q1 launches.',
      platforms: ['X (Twitter)', 'Facebook'],
      contentType: 'Image',
      caption: 'Sunday reset before a big publishing week. Clean desk, three scripts locked, coffee ready. What is the single post you are shipping first this week?',
      hashtags: '#behindthescenes #creatorlife #buildinpublic',
      publishDate: addDays(today, -1),
      publishTime: '11:30',
      status: 'Published',
      category: 'Behind the Scenes',
      notes: 'Strong replies from community asking about mic arm.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'post-seed-5',
      title: 'Weekly Checklist Pin: Pre-Publish QA',
      description: 'Vertical graphic creators can pin before posting shorts or blog articles.',
      platforms: ['Pinterest'],
      contentType: 'Image',
      caption: 'Never hit publish with a broken link or missing alt text again. Keep this 7-point pre-publish QA checklist handy for every platform.',
      hashtags: '#pinterestmarketing #checklist #contentplanning #bloggingtips',
      publishDate: addDays(today, 7),
      publishTime: '13:00',
      status: 'Draft',
      category: 'Product',
      notes: 'Export at 1000x1500px PNG.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'post-seed-6',
      title: 'Quick Tip: Repurposing One Video Into 6 Posts',
      description: 'Fast 45-second breakdown for YouTube Shorts and TikTok.',
      platforms: ['YouTube', 'TikTok'],
      contentType: 'Short',
      caption: 'One 10-minute video = 1 newsletter, 2 shorts, 1 carousel, 1 quote post, and 1 Q&A story. Work smarter with your weekly calendar.',
      hashtags: '#contentrepurposing #youtubeshorts #tiktoktips',
      publishDate: addDays(today, 0),
      publishTime: '16:30',
      status: 'Scheduled',
      category: 'Education',
      notes: 'Pin comment linking to full YouTube guide.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'post-seed-7',
      title: 'Community Poll: Biggest Planning Bottleneck',
      description: 'Interactive story poll to shape next month’s content calendar.',
      platforms: ['Instagram', 'Facebook'],
      contentType: 'Story',
      caption: 'What slows down your publishing schedule most? A) Finding ideas B) Writing captions C) Editing D) Staying consistent',
      hashtags: '#communitypoll #socialmediamanager',
      publishDate: addDays(today, 2),
      publishTime: '12:00',
      status: 'Draft',
      category: 'Community',
      notes: 'Screenshot results for Friday recap post.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const ideas: ContentIdea[] = [
    {
      id: 'idea-seed-1',
      title: 'My Honest Review of Zero-Budget Creator Tools',
      description: 'Break down the free planning, editing, and design tools that cover 90% of a solo creator workflow.',
      category: 'Education',
      notes: 'Include comparison table: free limit, export support, best use case.',
      suggestedPlatforms: ['YouTube', 'LinkedIn'],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'idea-seed-2',
      title: 'Client Case Study: Doubling Posting Consistency',
      description: 'Before-and-after breakdown of moving a small brand from sporadic posts to a 4x/week calendar.',
      category: 'Storytelling',
      notes: 'Focus on the repeatable Monday batching rhythm.',
      suggestedPlatforms: ['LinkedIn', 'X (Twitter)'],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'idea-seed-3',
      title: '30-Second Lighting Comparison: Window vs. Softbox',
      description: 'Side-by-side clip showing how a window reflector compares with a budget studio light.',
      category: 'Tutorial',
      notes: 'Film at noon when light is softest.',
      suggestedPlatforms: ['Instagram', 'TikTok', 'YouTube'],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'idea-seed-4',
      title: 'Template Pack Announcement & Walkthrough',
      description: 'Short product demo highlighting monthly, weekly, and daily planning views.',
      category: 'Promotion',
      notes: 'Draft early-access CTA for email subscribers.',
      suggestedPlatforms: ['Instagram', 'Facebook'],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const planTemplates: PlanTemplate[] = [
    {
      id: 'tpl-ig-weekly',
      name: 'Instagram Weekly Content Plan',
      description: 'Balanced 5-post weekly cadence mixing Reels for reach, Carousels for saves, and Stories for community.',
      platformFocus: 'Instagram',
      durationLabel: '7 days · 5 posts',
      createdAt: nowIso,
      updatedAt: nowIso,
      items: [
        {
          dayOffset: 0,
          title: 'Monday Reel: Core Tip Breakdown',
          description: 'Hook-led short video teaching one actionable insight.',
          platforms: ['Instagram'],
          contentType: 'Reel',
          caption: 'Save this quick Monday framework to level up your week.',
          hashtags: '#instagramtips #reels #contentcreator',
          publishTime: '10:00',
          category: 'Education',
        },
        {
          dayOffset: 2,
          title: 'Wednesday Carousel: Step-by-Step Guide',
          description: '6-slide educational carousel.',
          platforms: ['Instagram'],
          contentType: 'Carousel',
          caption: 'Swipe through the exact checklist I use before every launch.',
          hashtags: '#carousel #tutorial #socialmedia',
          publishTime: '11:00',
          category: 'Tutorial',
        },
        {
          dayOffset: 3,
          title: 'Thursday Story: Community Q&A',
          description: 'Interactive sticker prompt.',
          platforms: ['Instagram'],
          contentType: 'Story',
          caption: 'Drop your biggest question for next week’s video.',
          hashtags: '#community #qanda',
          publishTime: '14:00',
          category: 'Community',
        },
        {
          dayOffset: 4,
          title: 'Friday Reel: Behind the Scenes',
          description: 'Candid process clip or weekly lesson.',
          platforms: ['Instagram'],
          contentType: 'Reel',
          caption: 'A quick peek at how this week came together behind the camera.',
          hashtags: '#behindthescenes #creatorlife',
          publishTime: '12:00',
          category: 'Behind the Scenes',
        },
        {
          dayOffset: 6,
          title: 'Sunday Post: Weekly Recap & CTA',
          description: 'Reflection and preview of next week.',
          platforms: ['Instagram'],
          contentType: 'Image',
          caption: 'Three wins from this week—and one thing we are changing next Monday.',
          hashtags: '#weeklyrecap #consistency',
          publishTime: '16:00',
          category: 'Storytelling',
        },
      ],
    },
    {
      id: 'tpl-yt-weekly',
      name: 'YouTube Weekly Publishing Plan',
      description: 'Structured workflow anchored by one flagship video plus two discovery Shorts and a community post.',
      platformFocus: 'YouTube',
      durationLabel: '7 days · 4 posts',
      createdAt: nowIso,
      updatedAt: nowIso,
      items: [
        {
          dayOffset: 1,
          title: 'Teaser Short: Main Video Hook',
          description: '30-second high-energy clip pointing to the flagship upload.',
          platforms: ['YouTube'],
          contentType: 'Short',
          caption: 'Full breakdown drops this Thursday—subscribe so you do not miss it.',
          hashtags: '#youtubeshorts #teaser',
          publishTime: '13:00',
          category: 'Promotion',
        },
        {
          dayOffset: 3,
          title: 'Flagship YouTube Video',
          description: 'Primary long-form tutorial or deep dive.',
          platforms: ['YouTube'],
          contentType: 'Video',
          caption: 'Timestamps and free checklist linked in the description.',
          hashtags: '#youtube #tutorial #creator',
          publishTime: '15:00',
          category: 'Tutorial',
        },
        {
          dayOffset: 4,
          title: 'Community Poll: Next Topic Vote',
          description: 'Audience poll for upcoming video ideas.',
          platforms: ['YouTube'],
          contentType: 'Text post',
          caption: 'Help me choose next week’s deep dive topic.',
          hashtags: '#youtubecommunity',
          publishTime: '10:00',
          category: 'Community',
        },
        {
          dayOffset: 5,
          title: 'Highlight Short: Top Takeaway',
          description: 'Best 45-second insight repurposed from the main video.',
          platforms: ['YouTube'],
          contentType: 'Short',
          caption: 'The single takeaway viewers replayed most this week.',
          hashtags: '#youtubeshorts #highlights',
          publishTime: '14:00',
          category: 'Education',
        },
      ],
    },
    {
      id: 'tpl-tiktok-daily',
      name: 'TikTok Daily Sprint (5 Days)',
      description: 'Fast-moving daily short-form sequence designed to build momentum and test hooks.',
      platformFocus: 'TikTok',
      durationLabel: '5 days · 5 posts',
      createdAt: nowIso,
      updatedAt: nowIso,
      items: [
        { dayOffset: 0, title: 'Day 1: Bold Contrarian Take', description: 'Myth-busting opener', platforms: ['TikTok'], contentType: 'Short', caption: 'Unpopular opinion about content planning:', hashtags: '#tiktok #contenttips', publishTime: '12:00', category: 'Education' },
        { dayOffset: 1, title: 'Day 2: 3 Tools in 30 Seconds', description: 'Rapid-fire listicle', platforms: ['TikTok'], contentType: 'Short', caption: 'Three tools I actually open every morning.', hashtags: '#tools #productivity', publishTime: '12:00', category: 'Tutorial' },
        { dayOffset: 2, title: 'Day 3: Reply to Top Comment', description: 'Community Q&A video', platforms: ['TikTok'], contentType: 'Short', caption: 'Answering yesterday’s top question.', hashtags: '#qanda #creator', publishTime: '17:00', category: 'Community' },
        { dayOffset: 3, title: 'Day 4: Mini Case Study', description: 'Result-driven story', platforms: ['TikTok'], contentType: 'Short', caption: 'What happened after 30 days of consistent posting.', hashtags: '#casestudy #growth', publishTime: '12:00', category: 'Storytelling' },
        { dayOffset: 4, title: 'Day 5: Weekly Checklist Wrap', description: 'Actionable Friday prompt', platforms: ['TikTok'], contentType: 'Short', caption: 'Save this checklist before Monday hits.', hashtags: '#checklist #workflow', publishTime: '16:00', category: 'Education' },
      ],
    },
    {
      id: 'tpl-fb-marketing',
      name: 'Facebook Marketing Plan',
      description: 'Community-friendly weekly mix focused on education, customer proof, and soft promotional offers.',
      platformFocus: 'Facebook',
      durationLabel: '7 days · 3 posts',
      createdAt: nowIso,
      updatedAt: nowIso,
      items: [
        { dayOffset: 0, title: 'Educational Guide Post', description: 'Helpful problem-solution text & image', platforms: ['Facebook'], contentType: 'Image', caption: 'Simple framework to stay consistent even during busy weeks.', hashtags: '#smallbusiness #marketing', publishTime: '09:30', category: 'Education' },
        { dayOffset: 3, title: 'Customer Story Spotlight', description: 'Proof & testimonial narrative', platforms: ['Facebook'], contentType: 'Carousel', caption: 'How one simple weekly routine cleared 5 hours of guesswork.', hashtags: '#testimonial #community', publishTime: '12:30', category: 'Storytelling' },
        { dayOffset: 5, title: 'Weekly Offer / Lead Magnet', description: 'Clear CTA to resource or service', platforms: ['Facebook'], contentType: 'Image', caption: 'Comment "CALENDAR" if you want our free starter checklist.', hashtags: '#offer #contentplan', publishTime: '11:00', category: 'Promotion' },
      ],
    },
  ];

  const captionTemplates: CaptionTemplate[] = [
    {
      id: 'cap-hook-problem',
      name: 'Problem → Framework → CTA',
      category: 'Education',
      caption:
        'Struggling with [specific bottleneck]?\n\nHere is the simple 3-step routine I use instead:\n1. [Step one]\n2. [Step two]\n3. [Step three]\n\nSave this post for your next planning session, and tell me which step helps most.',
      hashtags: '#contentstrategy #creatorworkflow #socialmediatips',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cap-bts-checkin',
      name: 'Behind the Scenes Check-in',
      category: 'Behind the Scenes',
      caption:
        'Quick peek behind the scenes today while working on [project name].\n\nThe biggest lesson so far: [short takeaway].\n\nWhat are you building or publishing this week?',
      hashtags: '#behindthescenes #buildinpublic #creatorcommunity',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cap-launch-announcement',
      name: 'Launch / Announcement',
      category: 'Promotion',
      caption:
        'It is finally live: [product/video title].\n\nI built this to help [audience] accomplish [outcome] without [common friction].\n\nCheck the link in bio or reply below and I will send the details.',
      hashtags: '#newrelease #launchday #creatoreconomy',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const activities: ActivityEntry[] = [
    {
      id: 'act-1',
      action: 'Scheduled post',
      targetTitle: 'How I Batch-Film a Week of Reels in 2 Hours',
      kind: 'post',
      timestamp: nowIso,
    },
    {
      id: 'act-2',
      action: 'Published post',
      targetTitle: 'Behind the Scenes: Audio & Desk Reset',
      kind: 'post',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    },
    {
      id: 'act-3',
      action: 'Saved idea',
      targetTitle: 'My Honest Review of Zero-Budget Creator Tools',
      kind: 'idea',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    },
  ];

  return {
    posts,
    ideas,
    planTemplates,
    captionTemplates,
    activities,
    preferences: DEFAULT_PREFERENCES,
  };
}

export function loadLocalState() {
  try {
    const initialized = localStorage.getItem(STORAGE_KEYS.initialized);
    if (!initialized) {
      const seed = createSeedData();
      saveLocalState(seed);
      localStorage.setItem(STORAGE_KEYS.initialized, '1');
      return seed;
    }

    const posts = JSON.parse(localStorage.getItem(STORAGE_KEYS.posts) || '[]') as ContentPost[];
    const ideas = JSON.parse(localStorage.getItem(STORAGE_KEYS.ideas) || '[]') as ContentIdea[];
    const planTemplates = JSON.parse(localStorage.getItem(STORAGE_KEYS.planTemplates) || '[]') as PlanTemplate[];
    const captionTemplates = JSON.parse(localStorage.getItem(STORAGE_KEYS.captionTemplates) || '[]') as CaptionTemplate[];
    const activities = JSON.parse(localStorage.getItem(STORAGE_KEYS.activities) || '[]') as ActivityEntry[];
    const preferences = {
      ...DEFAULT_PREFERENCES,
      ...(JSON.parse(localStorage.getItem(STORAGE_KEYS.preferences) || '{}') as Partial<UserPreferences>),
    };

    return { posts, ideas, planTemplates, captionTemplates, activities, preferences };
  } catch {
    return createSeedData();
  }
}

export function saveLocalState(state: {
  posts: ContentPost[];
  ideas: ContentIdea[];
  planTemplates: PlanTemplate[];
  captionTemplates: CaptionTemplate[];
  activities: ActivityEntry[];
  preferences: UserPreferences;
}) {
  try {
    localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(state.posts));
    localStorage.setItem(STORAGE_KEYS.ideas, JSON.stringify(state.ideas));
    localStorage.setItem(STORAGE_KEYS.planTemplates, JSON.stringify(state.planTemplates));
    localStorage.setItem(STORAGE_KEYS.captionTemplates, JSON.stringify(state.captionTemplates));
    localStorage.setItem(STORAGE_KEYS.activities, JSON.stringify(state.activities));
    localStorage.setItem(STORAGE_KEYS.preferences, JSON.stringify(state.preferences));
    localStorage.setItem(STORAGE_KEYS.initialized, '1');
  } catch {
    // ignore storage quota errors gracefully
  }
}
