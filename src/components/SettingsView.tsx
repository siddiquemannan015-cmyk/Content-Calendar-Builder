import React, { useRef, useState } from 'react';
import { Download, FileJson, FileSpreadsheet, Trash2, Upload } from 'lucide-react';
import {
  ALL_PLATFORMS,
  ALL_STATUSES,
  AppDataBundle,
  ContentStatus,
  Platform,
  UserPreferences,
} from '../types';
import { generatePostsCsv, validateImportBundle } from '../utils/calendar';

interface SettingsViewProps {
  preferences: UserPreferences;
  bundle: AppDataBundle;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onImportBundle: (imported: Partial<AppDataBundle>) => void;
  onRequestClearAll: () => void;
}

const EXTENSION_MANIFEST = `{
  "manifest_version": 3,
  "name": "Content Calendar Builder",
  "version": "1.0.0",
  "description": "Plan, organize, and track social media content locally with monthly, weekly, and daily calendars.",
  "action": {
    "default_popup": "index.html",
    "default_title": "Content Calendar Builder"
  },
  "permissions": ["storage"]
}`;

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  bundle,
  onUpdatePreferences,
  onImportBundle,
  onRequestClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMessage, setImportMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const downloadBlob = (content: string, mimeType: string, filename: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csv = generatePostsCsv(bundle.posts);
    downloadBlob(
      csv,
      'text/csv;charset=utf-8;',
      `content-calendar-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  const handleExportJson = () => {
    downloadBlob(
      JSON.stringify(bundle, null, 2),
      'application/json',
      `content-calendar-backup-${new Date().toISOString().slice(0, 10)}.json`
    );
  };

  const handleExportManifest = () => {
    downloadBlob(EXTENSION_MANIFEST, 'application/json', 'manifest.json');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportMessage(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const check = validateImportBundle(parsed);
      if (!check.valid || !check.bundle) {
        setImportMessage({ type: 'err', text: check.error || 'Invalid backup file.' });
        return;
      }
      onImportBundle(check.bundle);
      setImportMessage({
        type: 'ok',
        text: `Imported ${check.bundle.posts?.length ?? 0} posts and ${check.bundle.ideas?.length ?? 0} ideas successfully.`,
      });
    } catch {
      setImportMessage({ type: 'err', text: 'Could not read JSON file. Please check formatting.' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Preferences, local backup export and import, and Chrome Extension packaging details.
        </p>
      </div>

      {/* Preferences */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Workspace preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="pref-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Studio / creator name
            </label>
            <input
              id="pref-name"
              type="text"
              value={preferences.creatorName}
              onChange={(e) => onUpdatePreferences({ creatorName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="pref-theme"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Appearance
            </label>
            <select
              id="pref-theme"
              value={preferences.theme}
              onChange={(e) =>
                onUpdatePreferences({ theme: e.target.value as 'light' | 'dark' })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="light">Light mode</option>
              <option value="dark">Dark mode</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pref-week"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Calendar week starts on
            </label>
            <select
              id="pref-week"
              value={preferences.weekStartsOn}
              onChange={(e) =>
                onUpdatePreferences({ weekStartsOn: Number(e.target.value) as 0 | 1 })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value={1}>Monday</option>
              <option value={0}>Sunday</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pref-platform"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Default platform for new posts
            </label>
            <select
              id="pref-platform"
              value={preferences.defaultPlatform}
              onChange={(e) =>
                onUpdatePreferences({ defaultPlatform: e.target.value as Platform })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {ALL_PLATFORMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="pref-status"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Default status for new posts
            </label>
            <select
              id="pref-status"
              value={preferences.defaultStatus}
              onChange={(e) =>
                onUpdatePreferences({ defaultStatus: e.target.value as ContentStatus })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Data Management */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Data management
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Changes save automatically in local browser storage ({bundle.posts.length} posts, {bundle.ideas.length} ideas, {bundle.planTemplates.length} plans, {bundle.captionTemplates.length} captions).
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileJson className="h-4 w-4" />
            Export JSON backup
          </button>

          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap">
            <Upload className="h-4 w-4" />
            Import JSON
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="sr-only"
            />
          </label>
        </div>

        {importMessage && (
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-xs ${
              importMessage.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
            }`}
          >
            {importMessage.text}
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Clear all locally stored posts, ideas, templates, and activity history.
          </div>
          <button
            type="button"
            onClick={onRequestClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/60 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear all data
          </button>
        </div>
      </section>

      {/* Chrome Extension MV3 Manifest */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] p-6 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Chrome Extension (Manifest V3)
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Download this starter manifest to package your built app as an unpacked Chrome extension.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportManifest}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            manifest.json
          </button>
        </div>
        <pre className="rounded-lg bg-slate-50 dark:bg-[#0B0F17] p-4 font-mono text-xs text-slate-700 dark:text-slate-300 overflow-x-auto">
          {EXTENSION_MANIFEST}
        </pre>
      </section>
    </div>
  );
};
