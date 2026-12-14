import React from 'react';
import { Check, ChevronDown, ChevronRight, RotateCcw } from 'lucide-react';
import { Chapter, CompletionMap, FilterStatus } from '../types/syllabus';
import { formatPct, getChapterStats } from '../utils/calculations';

interface ChapterAccordionProps {
  chapter: Chapter;
  subjectName?: string;
  paperName?: string;
  completedMap: CompletionMap;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onToggleTopic: (topicId: string) => void;
  onResetChapter: (chapter: Chapter) => void;
  searchQuery: string;
  filterStatus: FilterStatus;
  showContextLine?: boolean;
}

export const ChapterAccordion: React.FC<ChapterAccordionProps> = ({
  chapter,
  subjectName,
  paperName,
  completedMap,
  isExpanded,
  onToggleExpand,
  onToggleTopic,
  onResetChapter,
  searchQuery,
  filterStatus,
  showContextLine = false,
}) => {
  const stats = getChapterStats(chapter, completedMap);
  const q = searchQuery.trim().toLowerCase();

  const headerMatches =
    q.length > 0 &&
    (chapter.title.toLowerCase().includes(q) ||
      chapter.chapterLabel.toLowerCase().includes(q) ||
      chapter.chunkId.toLowerCase().includes(q) ||
      (subjectName?.toLowerCase().includes(q) ?? false) ||
      (paperName?.toLowerCase().includes(q) ?? false));

  const visibleTopics = chapter.topics.filter((topic) => {
    const isCompleted = Boolean(completedMap[topic.id]);
    if (filterStatus === 'completed' && !isCompleted) return false;
    if (filterStatus === 'incomplete' && isCompleted) return false;
    if (!q) return true;
    return headerMatches || topic.title.toLowerCase().includes(q);
  });

  if (visibleTopics.length === 0) {
    return null;
  }

  const effectiveExpanded = isExpanded || q.length > 0 || filterStatus !== 'all';
  const isChapterDone = stats.total > 0 && stats.completed === stats.total;

  return (
    <div
      id={`chapter-${chapter.id}`}
      className="rounded-xl border border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-slate-900"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={onToggleExpand}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleExpand();
          }
        }}
        aria-expanded={effectiveExpanded}
        className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl"
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="mt-0.5 text-slate-400 dark:text-slate-500 shrink-0">
            {effectiveExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            {showContextLine && (subjectName || paperName) && (
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                {subjectName}
                {paperName ? ` · ${paperName}` : ''}
              </div>
            )}
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
              <span className="font-mono-tabular text-indigo-600 dark:text-indigo-400 mr-2">
                {chapter.chapterLabel}
              </span>
              {chapter.title}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="font-mono-tabular">{chapter.chunkId}</span>
              <span aria-hidden="true">·</span>
              <span>
                {stats.completed} / {stats.total} completed
              </span>
              <span aria-hidden="true">·</span>
              <span>{stats.remaining} remaining</span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${
                  isChapterDone
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {formatPct(stats.percentage)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:block w-24 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-200 ${
                isChapterDone ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'
              }`}
              style={{ width: `${stats.percentage}%` }}
            />
          </div>
          {stats.completed > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onResetChapter(chapter);
              }}
              title="Reset chapter progress"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-900/50 dark:hover:bg-red-950/40 dark:hover:text-red-400 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {effectiveExpanded && (
        <div className="border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80">
          {visibleTopics.map((topic, index) => {
            const isChecked = Boolean(completedMap[topic.id]);
            return (
              <label
                key={topic.id}
                className={`flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors min-h-[44px] ${
                  isChecked
                    ? 'bg-emerald-50/50 hover:bg-emerald-50/80 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => onToggleTopic(topic.id)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                      isChecked
                        ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500'
                        : 'border-slate-300 bg-white peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 dark:border-slate-600 dark:bg-slate-900'
                    }`}
                  >
                    {isChecked && <Check className="h-3.5 w-3.5 stroke-[2.75]" />}
                  </span>
                </div>

                <div className="flex min-w-0 flex-1 items-baseline justify-between gap-4">
                  <span
                    className={`text-sm leading-relaxed transition-colors ${
                      isChecked
                        ? 'text-slate-500 line-through dark:text-slate-400'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span className="font-mono-tabular text-xs text-slate-400 dark:text-slate-500 mr-2">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {topic.title}
                  </span>

                  <span
                    className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                      isChecked
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {isChecked ? 'Completed' : 'Incomplete'}
                  </span>
                </div>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};
