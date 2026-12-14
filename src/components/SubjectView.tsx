import React, { useMemo, useState } from 'react';
import { ChevronsDownUp, ChevronsUpDown, RotateCcw } from 'lucide-react';
import { Chapter, CompletionMap, FilterStatus, Paper, Subject } from '../types/syllabus';
import { formatPct, getPaperStats, getSubjectStats } from '../utils/calculations';
import { ChapterAccordion } from './ChapterAccordion';

interface SubjectViewProps {
  subject: Subject;
  completedMap: CompletionMap;
  searchQuery: string;
  filterStatus: FilterStatus;
  expandedChapters: Set<string>;
  onToggleExpandChapter: (chapterId: string) => void;
  onExpandAll: (chapterIds: string[]) => void;
  onCollapseAll: (chapterIds: string[]) => void;
  onToggleTopic: (topicId: string) => void;
  onResetChapter: (chapter: Chapter) => void;
  onResetPaper: (paper: Paper) => void;
  onResetSubject: (subject: Subject) => void;
}

export const SubjectView: React.FC<SubjectViewProps> = ({
  subject,
  completedMap,
  searchQuery,
  filterStatus,
  expandedChapters,
  onToggleExpandChapter,
  onExpandAll,
  onCollapseAll,
  onToggleTopic,
  onResetChapter,
  onResetPaper,
  onResetSubject,
}) => {
  const [selectedPaperId, setSelectedPaperId] = useState<string>('all');

  const subjectStats = useMemo(
    () => getSubjectStats(subject, completedMap),
    [subject, completedMap],
  );

  const visiblePapers = useMemo(
    () =>
      selectedPaperId === 'all'
        ? subject.papers
        : subject.papers.filter((p) => p.id === selectedPaperId),
    [subject.papers, selectedPaperId],
  );

  const allVisibleChapterIds = useMemo(
    () => visiblePapers.flatMap((p) => p.chapters.map((c) => c.id)),
    [visiblePapers],
  );

  const isSubjectDone = subjectStats.total > 0 && subjectStats.completed === subjectStats.total;

  return (
    <div className="space-y-6">
      {/* Subject Summary Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {subject.name}
              </h1>
              <span className="text-base font-medium text-slate-500 dark:text-slate-400">
                {subject.bengaliName}
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{subject.papers.length} {subject.papers.length === 1 ? 'paper' : 'papers'}</span>
              <span aria-hidden="true">·</span>
              <span>{subjectStats.completed} completed</span>
              <span aria-hidden="true">·</span>
              <span>{subjectStats.remaining} remaining</span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-mono-tabular font-semibold ${
                  isSubjectDone
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {formatPct(subjectStats.percentage)}
              </span>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-[width] duration-200 ${
                  isSubjectDone ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'
                }`}
                style={{ width: `${subjectStats.percentage}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onExpandAll(allVisibleChapterIds)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <ChevronsUpDown className="h-3.5 w-3.5" />
              <span>Expand All</span>
            </button>
            <button
              type="button"
              onClick={() => onCollapseAll(allVisibleChapterIds)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <ChevronsDownUp className="h-3.5 w-3.5" />
              <span>Collapse All</span>
            </button>
            {subjectStats.completed > 0 && (
              <button
                type="button"
                onClick={() => onResetSubject(subject)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:border-red-200 hover:bg-red-50 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400 dark:hover:border-red-900/50 dark:hover:bg-red-950/40 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Subject</span>
              </button>
            )}
          </div>
        </div>

        {/* Paper Segmented Switcher (when subject has > 1 paper) */}
        {subject.papers.length > 1 && (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setSelectedPaperId('all')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedPaperId === 'all'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                All Papers ({formatPct(subjectStats.percentage)})
              </button>
              {subject.papers.map((paper) => {
                const pStats = getPaperStats(paper, completedMap);
                const active = selectedPaperId === paper.id;
                return (
                  <button
                    key={paper.id}
                    type="button"
                    onClick={() => setSelectedPaperId(paper.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors tabular-nums whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {paper.shortName} ({formatPct(pStats.percentage)})
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Papers & Chapters */}
      {visiblePapers.map((paper) => {
        const paperStats = getPaperStats(paper, completedMap);
        const isPaperDone = paperStats.total > 0 && paperStats.completed === paperStats.total;
        const q = searchQuery.trim().toLowerCase();

        const visibleChapters = paper.chapters.filter((chapter) => {
          const headerMatch =
            q.length > 0 &&
            (subject.name.toLowerCase().includes(q) ||
              subject.bengaliName.toLowerCase().includes(q) ||
              paper.name.toLowerCase().includes(q) ||
              chapter.title.toLowerCase().includes(q) ||
              chapter.chapterLabel.toLowerCase().includes(q) ||
              chapter.chunkId.toLowerCase().includes(q));
          return chapter.topics.some((topic) => {
            const done = Boolean(completedMap[topic.id]);
            if (filterStatus === 'completed' && !done) return false;
            if (filterStatus === 'incomplete' && done) return false;
            if (!q) return true;
            return headerMatch || topic.title.toLowerCase().includes(q);
          });
        });

        return (
          <section key={paper.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {paper.name}
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {paper.chapters.length} chapters · {paperStats.completed}/{paperStats.total} topics
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden sm:block w-28 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-200 ${
                      isPaperDone ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'
                    }`}
                    style={{ width: `${paperStats.percentage}%` }}
                  />
                </div>
                <span
                  className={`font-mono-tabular text-sm font-bold ${
                    isPaperDone
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-indigo-600 dark:text-indigo-400'
                  }`}
                >
                  {formatPct(paperStats.percentage)}
                </span>
                {paperStats.completed > 0 && subject.papers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onResetPaper(paper)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-900/50 dark:hover:bg-red-950/40 dark:hover:text-red-400 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset Paper</span>
                  </button>
                )}
              </div>
            </div>

            {visibleChapters.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                No chapters or topics in {paper.name} match your current search/filter.
              </div>
            ) : (
              <div className="space-y-2.5">
                {visibleChapters.map((chapter) => (
                  <ChapterAccordion
                    key={chapter.id}
                    chapter={chapter}
                    subjectName={subject.name}
                    paperName={paper.name}
                    completedMap={completedMap}
                    isExpanded={expandedChapters.has(chapter.id)}
                    onToggleExpand={() => onToggleExpandChapter(chapter.id)}
                    onToggleTopic={onToggleTopic}
                    onResetChapter={onResetChapter}
                    searchQuery={searchQuery}
                    filterStatus={filterStatus}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};
