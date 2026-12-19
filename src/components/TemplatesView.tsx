import React, { useState } from 'react';
import { CalendarPlus, Check, Copy, Files, Pencil, Plus, Trash2 } from 'lucide-react';
import { CaptionTemplate, PlanTemplate } from '../types';
import { formatDateISO } from '../utils/calendar';

interface TemplatesViewProps {
  planTemplates: PlanTemplate[];
  captionTemplates: CaptionTemplate[];
  onNewPlanTemplate: () => void;
  onEditPlanTemplate: (tpl: PlanTemplate) => void;
  onDuplicatePlanTemplate: (tpl: PlanTemplate) => void;
  onDeletePlanTemplate: (tpl: PlanTemplate) => void;
  onApplyPlanTemplate: (tpl: PlanTemplate, startDateStr: string) => void;
  onNewCaptionTemplate: () => void;
  onEditCaptionTemplate: (tpl: CaptionTemplate) => void;
  onDeleteCaptionTemplate: (tpl: CaptionTemplate) => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  planTemplates,
  captionTemplates,
  onNewPlanTemplate,
  onEditPlanTemplate,
  onDuplicatePlanTemplate,
  onDeletePlanTemplate,
  onApplyPlanTemplate,
  onNewCaptionTemplate,
  onEditCaptionTemplate,
  onDeleteCaptionTemplate,
}) => {
  const [subTab, setSubTab] = useState<'plans' | 'captions'>('plans');
  const [applyTarget, setApplyTarget] = useState<PlanTemplate | null>(null);
  const [startDate, setStartDate] = useState(formatDateISO(new Date()));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyCaption = async (tpl: CaptionTemplate) => {
    const combined = tpl.hashtags ? `${tpl.caption}\n\n${tpl.hashtags}` : tpl.caption;
    try {
      await navigator.clipboard.writeText(combined);
      setCopiedId(tpl.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Templates
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Reuse structured publishing schedules and proven caption frameworks across weeks.
          </p>
        </div>

        <button
          type="button"
          onClick={subTab === 'plans' ? onNewPlanTemplate : onNewCaptionTemplate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2553E8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D44C4] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          {subTab === 'plans' ? 'New plan template' : 'New caption template'}
        </button>
      </div>

      {/* Sub-tabs */}
      <div
        role="tablist"
        aria-label="Template type"
        className="inline-flex items-center rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'plans'}
          onClick={() => setSubTab('plans')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            subTab === 'plans'
              ? 'bg-white dark:bg-[#121826] text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Content plans ({planTemplates.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'captions'}
          onClick={() => setSubTab('captions')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            subTab === 'captions'
              ? 'bg-white dark:bg-[#121826] text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Caption library ({captionTemplates.length})
        </button>
      </div>

      {/* Plan Templates */}
      {subTab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {planTemplates.map((tpl) => (
            <article
              key={tpl.id}
              className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {tpl.platformFocus}
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">{tpl.durationLabel}</span>
              </div>
              <h2 className="mt-1.5 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {tpl.name}
              </h2>
              {tpl.description && (
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tpl.description}
                </p>
              )}

              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800 flex-1">
                {tpl.items.slice(0, 4).map((slot, idx) => (
                  <li key={idx} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-slate-700 dark:text-slate-300">
                      <span className="font-mono text-slate-400 mr-2 tabular-nums">
                        D{slot.dayOffset + 1}
                      </span>
                      {slot.title}
                    </span>
                    <span className="text-slate-400 shrink-0">{slot.contentType}</span>
                  </li>
                ))}
                {tpl.items.length > 4 && (
                  <li className="py-2 text-xs text-slate-400">
                    +{tpl.items.length - 4} more slots
                  </li>
                )}
              </ul>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStartDate(formatDateISO(new Date()));
                    setApplyTarget(tpl);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#EEF2FF] dark:bg-[#172245] px-3 py-1.5 text-xs font-medium text-[#2553E8] dark:text-[#8FB0FF] hover:bg-[#E0E7FF] dark:hover:bg-[#1F2F5E] whitespace-nowrap"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Apply to calendar
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDuplicatePlanTemplate(tpl)}
                    title="Duplicate template"
                    aria-label={`Duplicate ${tpl.name}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                  >
                    <Files className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditPlanTemplate(tpl)}
                    aria-label={`Edit ${tpl.name}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePlanTemplate(tpl)}
                    aria-label={`Delete ${tpl.name}`}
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

      {/* Caption Templates */}
      {subTab === 'captions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {captionTemplates.map((tpl) => (
            <article
              key={tpl.id}
              className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-5"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{tpl.category}</span>
                <span className="font-mono text-[11px] tabular-nums">{tpl.caption.length} chars</span>
              </div>
              <h2 className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {tpl.name}
              </h2>
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line flex-1 leading-relaxed">
                {tpl.caption}
              </p>
              {tpl.hashtags && (
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{tpl.hashtags}</p>
              )}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleCopyCaption(tpl)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2553E8] dark:text-[#6B93FF] hover:underline whitespace-nowrap"
                >
                  {copiedId === tpl.id ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === tpl.id ? 'Copied' : 'Copy caption & tags'}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditCaptionTemplate(tpl)}
                    aria-label={`Edit caption template ${tpl.name}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCaptionTemplate(tpl)}
                    aria-label={`Delete caption template ${tpl.name}`}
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

      {/* Apply plan template start-date dialog */}
      {applyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-tpl-title"
          onClick={() => setApplyTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="apply-tpl-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Apply “{applyTarget.name}”
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Choose Day 1 below. This adds {applyTarget.items.length} draft{' '}
              {applyTarget.items.length === 1 ? 'post' : 'posts'} to your content calendar.
            </p>
            <div className="mt-4">
              <label
                htmlFor="apply-start-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Start date
              </label>
              <input
                id="apply-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setApplyTarget(null)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyPlanTemplate(applyTarget, startDate);
                  setApplyTarget(null);
                }}
                className="rounded-lg bg-[#2553E8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D44C4]"
              >
                Add {applyTarget.items.length} posts
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
