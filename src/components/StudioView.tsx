import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Search,
  Send,
  Square,
} from 'lucide-react';
import { ContentIdea, ContentPost } from '../types';
import { float32ToPcm16Base64, GaplessPcmPlayer } from '../utils/audioPcm';

interface StudioViewProps {
  posts: ContentPost[];
  ideas: ContentIdea[];
  initialTab?: StudioTab;
  onSaveIdeaFromResearch: (title: string, description: string, notes: string) => void;
  onEditPost: (post: ContentPost) => void;
  onEditIdea: (idea: ContentIdea) => void;
}

type StudioTab = 'research' | 'translate' | 'semantic';

interface ResearchState {
  id: string;
  status: string;
  fullText: string;
  thoughts: string[];
  searchQueries: string[];
  citations: Array<{ url: string; title?: string }>;
  error?: string;
}

interface SemanticMatch {
  id: string;
  title: string;
  kind: 'post' | 'idea';
  snippet: string;
  score: number;
}

const TARGET_LANGUAGES = [
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'it', label: 'Italian' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'zh', label: 'Chinese (Mandarin)' },
  { code: 'ar', label: 'Arabic' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ur', label: 'Urdu' },
  { code: 'tr', label: 'Turkish' },
  { code: 'nl', label: 'Dutch' },
  { code: 'id', label: 'Indonesian' },
  { code: 'ru', label: 'Russian' },
  { code: 'en', label: 'English' },
];

const VOICE_OPTIONS = [
  { value: '', label: 'Mirror speaker voice' },
  { value: 'Kore', label: 'Kore (Preset)' },
  { value: 'Zephyr', label: 'Zephyr (Preset)' },
  { value: 'Puck', label: 'Puck (Preset)' },
  { value: 'Charon', label: 'Charon (Preset)' },
  { value: 'Fenrir', label: 'Fenrir (Preset)' },
];

export const StudioView: React.FC<StudioViewProps> = ({
  posts,
  ideas,
  initialTab = 'research',
  onSaveIdeaFromResearch,
  onEditPost,
  onEditIdea,
}) => {
  const [tab, setTab] = useState<StudioTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // --- Deep Research state ---
  const [researchPrompt, setResearchPrompt] = useState('');
  const [collaborativeMode, setCollaborativeMode] = useState(false);
  const [researchBusy, setResearchBusy] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [research, setResearch] = useState<ResearchState | null>(null);
  const [planFeedback, setPlanFeedback] = useState('');
  const [savedResearchNotice, setSavedResearchNotice] = useState(false);
  const pollTimerRef = useRef<number | null>(null);

  // --- Live Translation state ---
  const [targetLang, setTargetLang] = useState('es');
  const [voiceName, setVoiceName] = useState('');
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [liveError, setLiveError] = useState<string | null>(null);
  const [inputLines, setInputLines] = useState<string[]>([]);
  const [outputLines, setOutputLines] = useState<string[]>([]);
  const [micLevel, setMicLevel] = useState(0);
  const [copiedTrans, setCopiedTrans] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const playerRef = useRef<GaplessPcmPlayer | null>(null);

  // --- Semantic Search state ---
  const [semanticQuery, setSemanticQuery] = useState('');
  const [semanticBusy, setSemanticBusy] = useState(false);
  const [semanticError, setSemanticError] = useState<string | null>(null);
  const [semanticResults, setSemanticResults] = useState<SemanticMatch[] | null>(null);

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const stopLiveSession = () => {
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (inputCtxRef.current && inputCtxRef.current.state !== 'closed') {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    playerRef.current?.clear();
    setMicLevel(0);
    setLiveStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
  };

  useEffect(() => {
    return () => {
      stopPolling();
      stopLiveSession();
      playerRef.current?.dispose();
    };
  }, []);

  const pollResearch = async (interactionId: string) => {
    try {
      const res = await fetch(`/api/research/${encodeURIComponent(interactionId)}`);
      const data = await res.json();
      if (!res.ok) {
        setResearchError(data?.error || 'Failed to check research status.');
        setResearchBusy(false);
        return;
      }
      setResearch(data as ResearchState);

      if (data.status === 'completed') {
        setResearchBusy(false);
        return;
      }
      if (data.status === 'failed' || data.status === 'cancelled') {
        setResearchError(data.error || `Research ended with status: ${data.status}`);
        setResearchBusy(false);
        return;
      }

      pollTimerRef.current = window.setTimeout(() => {
        void pollResearch(interactionId);
      }, 4000);
    } catch {
      setResearchError('Network error while polling research progress.');
      setResearchBusy(false);
    }
  };

  const handleStartResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!researchPrompt.trim()) {
      setResearchError('Enter a topic or question to research.');
      return;
    }
    stopPolling();
    setResearchError(null);
    setSavedResearchNotice(false);
    setResearch(null);
    setResearchBusy(true);

    try {
      const res = await fetch('/api/research/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: researchPrompt.trim(),
          collaborativePlanning: collaborativeMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResearchError(data?.error || 'Could not start Deep Research.');
        setResearchBusy(false);
        return;
      }
      setResearch({
        id: data.id,
        status: data.status || 'in_progress',
        fullText: '',
        thoughts: [],
        searchQueries: [],
        citations: [],
      });
      void pollResearch(data.id);
    } catch {
      setResearchError('Could not reach the server to start research.');
      setResearchBusy(false);
    }
  };

  const handleContinueResearch = async (approvePlan: boolean) => {
    if (!research?.id) return;
    const nextPrompt = approvePlan
      ? 'Plan looks good. Proceed with the full research report and cite your sources.'
      : planFeedback.trim();
    if (!nextPrompt) return;

    stopPolling();
    setResearchError(null);
    setResearchBusy(true);
    setPlanFeedback('');

    try {
      const res = await fetch('/api/research/continue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          previousInteractionId: research.id,
          prompt: nextPrompt,
          collaborativePlanning: !approvePlan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResearchError(data?.error || 'Could not continue research thread.');
        setResearchBusy(false);
        return;
      }
      setResearch({
        id: data.id,
        status: data.status || 'in_progress',
        fullText: '',
        thoughts: [],
        searchQueries: [],
        citations: [],
      });
      void pollResearch(data.id);
    } catch {
      setResearchError('Network error while continuing research.');
      setResearchBusy(false);
    }
  };

  const handleStartLiveTranslate = async () => {
    stopLiveSession();
    setLiveError(null);
    setLiveStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      if (!playerRef.current) {
        playerRef.current = new GaplessPcmPlayer();
      }
      playerRef.current.ensureContext();

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const qs = new URLSearchParams({ targetLang });
      if (voiceName) qs.set('voice', voiceName);
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-translate?${qs.toString()}`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type: string;
            text?: string;
            data?: string;
            error?: string;
          };
          if (msg.type === 'ready') {
            setLiveStatus('live');
          } else if (msg.type === 'inputTranscript' && msg.text) {
            setInputLines((prev) => [...prev.slice(-19), msg.text!]);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            setOutputLines((prev) => [...prev.slice(-19), msg.text!]);
          } else if (msg.type === 'audio' && msg.data) {
            playerRef.current?.enqueueBase64Pcm(msg.data);
          } else if (msg.type === 'interrupted') {
            playerRef.current?.clear();
          } else if (msg.type === 'error') {
            setLiveError(msg.error || 'Live translation error.');
            setLiveStatus('error');
            stopLiveSession();
          }
        } catch {
          // ignore malformed payload
        }
      };

      ws.onerror = () => {
        setLiveError('WebSocket connection error while connecting to Live Translation.');
        setLiveStatus('error');
        stopLiveSession();
      };

      ws.onclose = () => {
        setLiveStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
      };

      // Capture 16kHz PCM microphone input
      const inputCtx = new AudioContext({ sampleRate: 16000 });
      inputCtxRef.current = inputCtx;
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      source.connect(processor);
      processor.connect(inputCtx.destination);

      processor.onaudioprocess = (e) => {
        const channel = e.inputBuffer.getChannelData(0);
        let sum = 0;
        for (let i = 0; i < channel.length; i += 8) {
          sum += Math.abs(channel[i]);
        }
        const avg = Math.min(1, (sum / (channel.length / 8)) * 5);
        setMicLevel(avg);

        const socket = wsRef.current;
        if (socket && socket.readyState === WebSocket.OPEN) {
          const audioBase64 = float32ToPcm16Base64(channel);
          socket.send(JSON.stringify({ audio: audioBase64 }));
        }
      };
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Microphone access was denied or unavailable.';
      setLiveError(msg);
      setLiveStatus('error');
      stopLiveSession();
    }
  };

  const handleCopyTranslatedText = async () => {
    const joined = outputLines.join(' ').trim();
    if (!joined) return;
    try {
      await navigator.clipboard.writeText(joined);
      setCopiedTrans(true);
      setTimeout(() => setCopiedTrans(false), 1500);
    } catch {
      // clipboard blocked
    }
  };

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!semanticQuery.trim()) {
      setSemanticError('Enter a concept, theme, or hook to match against your content.');
      return;
    }
    setSemanticError(null);
    setSemanticBusy(true);

    const documents = [
      ...posts.map((p) => ({
        id: p.id,
        title: p.title,
        kind: 'post',
        text: `${p.description} ${p.caption} ${p.hashtags} ${p.category} ${p.notes}`.trim(),
      })),
      ...ideas.map((i) => ({
        id: i.id,
        title: i.title,
        kind: 'idea',
        text: `${i.description} ${i.category} ${i.notes}`.trim(),
      })),
    ];

    try {
      const res = await fetch('/api/gemini/semantic-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: semanticQuery.trim(),
          documents,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSemanticError(data?.error || 'Smart search failed.');
        setSemanticBusy(false);
        return;
      }
      setSemanticResults((data.results ?? []) as SemanticMatch[]);
    } catch {
      setSemanticError('Could not connect to the semantic search endpoint.');
    } finally {
      setSemanticBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Creator Studio
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Optional tools for deep topic research, live voice translation, and semantic library search.
        </p>
      </div>

      {/* Mode tabs */}
      <div
        role="tablist"
        aria-label="Studio tools"
        className="inline-flex flex-wrap items-center rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1"
      >
        {(
          [
            { id: 'research', label: 'Deep research' },
            { id: 'translate', label: 'Live translation' },
            { id: 'semantic', label: 'Smart search' },
          ] as Array<{ id: StudioTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-white dark:bg-[#121826] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* 1. Deep Research */}
      {tab === 'research' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Topic & trend research
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Run multi-step web research to gather cited findings and content angles, then save results straight to Content Ideas.
            </p>
          </div>

          <form onSubmit={handleStartResearch} className="space-y-3">
            <label htmlFor="research-input" className="sr-only">
              Research topic
            </label>
            <textarea
              id="research-input"
              rows={3}
              value={researchPrompt}
              onChange={(e) => setResearchPrompt(e.target.value)}
              placeholder="e.g., What short-form video formats and opening hooks are outperforming on Instagram Reels and YouTube Shorts this quarter?"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#0B0F17] px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#2553E8] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={collaborativeMode}
                  onChange={(e) => setCollaborativeMode(e.target.checked)}
                  className="rounded border-slate-300 text-[#2553E8] focus:ring-[#2553E8]"
                />
                Review research plan before executing
              </label>

              <div className="flex items-center gap-2">
                {researchBusy && (
                  <button
                    type="button"
                    onClick={() => {
                      stopPolling();
                      setResearchBusy(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Square className="h-3.5 w-3.5" />
                    Stop polling
                  </button>
                )}
                <button
                  type="submit"
                  disabled={researchBusy}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2553E8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1D44C4] disabled:opacity-60 whitespace-nowrap"
                >
                  {researchBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  {researchBusy ? 'Researching...' : 'Start research'}
                </button>
              </div>
            </div>
          </form>

          {researchError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {researchError}
            </div>
          )}

          {research && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-2">
                  {researchBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2553E8]" />}
                  Status: <strong className="text-slate-800 dark:text-slate-200 capitalize">{research.status.replace('_', ' ')}</strong>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{research.id.slice(0, 12)}</span>
                </span>
                {research.fullText && (
                  <button
                    type="button"
                    onClick={() => {
                      const title = researchPrompt.trim().slice(0, 72) || 'Research Findings';
                      const citationBlock = research.citations
                        .map((c) => `- ${c.title || c.url}: ${c.url}`)
                        .join('\n');
                      onSaveIdeaFromResearch(
                        title,
                        research.fullText.slice(0, 500),
                        citationBlock ? `Sources:\n${citationBlock}` : 'Saved from Deep Research'
                      );
                      setSavedResearchNotice(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#EEF2FF] dark:bg-[#172245] px-3 py-1.5 text-xs font-medium text-[#2553E8] dark:text-[#8FB0FF] hover:bg-[#E0E7FF]"
                  >
                    {savedResearchNotice ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Lightbulb className="h-3.5 w-3.5" />
                    )}
                    {savedResearchNotice ? 'Saved to Ideas' : 'Save as idea'}
                  </button>
                )}
              </div>

              {(research.thoughts.length > 0 || research.searchQueries.length > 0) && (
                <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
                  <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Research progress
                  </h3>
                  {research.searchQueries.length > 0 && (
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="text-slate-400">Queries: </span>
                      {research.searchQueries.join(' · ')}
                    </div>
                  )}
                  <ul className="space-y-1.5">
                    {research.thoughts.slice(-5).map((thought, idx) => (
                      <li key={idx} className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {thought}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {research.fullText && (
                <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    Findings
                  </h3>
                  <div className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                    {research.fullText}
                  </div>
                </div>
              )}

              {/* Plan follow-up / approval when collaborative planning completed */}
              {collaborativeMode && research.status === 'completed' && (
                <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={planFeedback}
                      onChange={(e) => setPlanFeedback(e.target.value)}
                      placeholder="Suggest an adjustment to the research plan..."
                      className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleContinueResearch(false)}
                      disabled={!planFeedback.trim() || researchBusy}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-50 whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Refine plan
                    </button>
                    <button
                      type="button"
                      onClick={() => handleContinueResearch(true)}
                      disabled={researchBusy}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2553E8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D44C4] whitespace-nowrap"
                    >
                      Approve & run report
                    </button>
                  </div>
                </div>
              )}

              {research.citations.length > 0 && (
                <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                  <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Sources ({research.citations.length})
                  </h3>
                  <ul className="space-y-1.5">
                    {research.citations.map((c) => (
                      <li key={c.url}>
                        <a
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-[#2553E8] dark:text-[#6B93FF] hover:underline break-all"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          {c.title || c.url}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* 2. Live Speech-to-Speech Translation */}
      {tab === 'translate' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Live speech translator
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Stream 16kHz microphone audio for real-time speech-to-speech translation and live transcripts to draft multilingual captions faster.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="target-lang"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Target language
              </label>
              <select
                id="target-lang"
                value={targetLang}
                disabled={liveStatus === 'live' || liveStatus === 'connecting'}
                onChange={(e) => setTargetLang(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {TARGET_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="voice-preset"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Voice output
              </label>
              <select
                id="voice-preset"
                value={voiceName}
                disabled={liveStatus === 'live' || liveStatus === 'connecting'}
                onChange={(e) => setVoiceName(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.label} value={v.value}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            {liveStatus === 'live' || liveStatus === 'connecting' ? (
              <button
                type="button"
                onClick={stopLiveSession}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2 text-sm font-medium text-white hover:bg-red-700 whitespace-nowrap"
              >
                <MicOff className="h-4 w-4" />
                Stop session
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartLiveTranslate}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2553E8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1D44C4] whitespace-nowrap"
              >
                <Mic className="h-4 w-4" />
                Start live translation
              </button>
            )}

            {(inputLines.length > 0 || outputLines.length > 0) && (
              <button
                type="button"
                onClick={() => {
                  setInputLines([]);
                  setOutputLines([]);
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-2"
              >
                Clear transcript
              </button>
            )}
          </div>

          {liveStatus === 'live' && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                Listening & translating in real time
              </div>
              <div className="h-1.5 w-full max-w-xs rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#2553E8] transition-all duration-75"
                  style={{ width: `${Math.round(micLevel * 100)}%` }}
                />
              </div>
            </div>
          )}

          {liveError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {liveError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Spoken input transcript
              </div>
              <div className="min-h-[160px] rounded-lg bg-slate-50 dark:bg-[#0B0F17] p-4 text-sm text-slate-700 dark:text-slate-300 space-y-2">
                {inputLines.length === 0 ? (
                  <p className="text-xs text-slate-400">Start speaking to see your live transcript here.</p>
                ) : (
                  inputLines.map((line, i) => <p key={i}>{line}</p>)
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Translated transcript
                </span>
                {outputLines.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyTranslatedText}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2553E8] dark:text-[#6B93FF] hover:underline"
                  >
                    {copiedTrans ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedTrans ? 'Copied' : 'Copy text'}
                  </button>
                )}
              </div>
              <div className="min-h-[160px] rounded-lg bg-slate-50 dark:bg-[#0B0F17] p-4 text-sm text-slate-900 dark:text-slate-100 space-y-2">
                {outputLines.length === 0 ? (
                  <p className="text-xs text-slate-400">Translated speech and captions appear here as you speak.</p>
                ) : (
                  outputLines.map((line, i) => <p key={i}>{line}</p>)
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Smart Search & Match (gemini-embedding-2) */}
      {tab === 'semantic' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Smart semantic search & match
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Find related posts and content ideas by meaning using embeddings—even when the exact keywords differ.
            </p>
          </div>

          <form onSubmit={handleSemanticSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={semanticQuery}
                onChange={(e) => setSemanticQuery(e.target.value)}
                placeholder="e.g., saving time while filming short videos"
                aria-label="Semantic search query"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#0B0F17] pl-9 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#2553E8] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={semanticBusy}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2553E8] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1D44C4] disabled:opacity-60 whitespace-nowrap"
            >
              {semanticBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Match content
            </button>
          </form>

          {semanticError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {semanticError}
            </div>
          )}

          {semanticResults && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
              {semanticResults.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Add posts or ideas to run semantic similarity matching.
                </p>
              ) : (
                semanticResults.map((match) => (
                  <button
                    key={`${match.kind}-${match.id}`}
                    type="button"
                    onClick={() => {
                      if (match.kind === 'post') {
                        const found = posts.find((p) => p.id === match.id);
                        if (found) onEditPost(found);
                      } else {
                        const found = ideas.find((i) => i.id === match.id);
                        if (found) onEditIdea(found);
                      }
                    }}
                    className="w-full py-4 text-left flex items-start justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 px-2 -mx-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        {match.kind}
                      </div>
                      <div className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                        {match.title}
                      </div>
                      {match.snippet && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {match.snippet}
                        </p>
                      )}
                    </div>
                    <div className="font-mono text-xs font-medium text-[#2553E8] dark:text-[#6B93FF] tabular-nums shrink-0">
                      {Math.round(Math.max(0, match.score) * 100)}% match
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
