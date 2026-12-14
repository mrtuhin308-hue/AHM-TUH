import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Download,
  Save,
  Undo2,
  Upload,
} from 'lucide-react';
import { Chapter, CompletionMap, FilterStatus, Subject } from '../types/syllabus';
import {
  formatPct,
  formatRelativeDate,
  getChapterStats,
  getOverallStats,
  getPaperStats,
  getRecentCompletions,
  getSubjectStats,
} from '../utils/calculations';
import { ChapterAccordion } from './ChapterAccordion';
import { CircularProgress } from './CircularProgress';

interface DashboardViewProps {
  subjects: Subject[];
  completedMap: CompletionMap;
  searchQuery: string;
  filterStatus: FilterStatus;
  expandedChapters: Set<string>;
  onToggleExpandChapter: (chapterId: string) => void;
  onToggleTopic: (topicId: string) => void;
  onResetChapter: (chapter: Chapter) => void;
  onNavigateSubject: (subjectId: string, chapterId?: string) => void;
  onSaveProgress: () => void;
  saveSuccess: boolean;
  saveError: string | null;
  lastSavedAt: string | null;
  onExportBackup: () => void;
  onSelectImportFile: (file: File) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  subjects,
  completedMap,
  searchQuery,
  filterStatus,
  expandedChapters,
  onToggleExpandChapter,
  onToggleTopic,
  onResetChapter,
  onNavigateSubject,
  onSaveProgress,
  saveSuccess,
  saveError,
  lastSavedAt,
  onExportBackup,
  onSelectImportFile,
}) => {
  const [chapterFilterSubject, setChapterFilterSubject] = useState<string>('all');
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleImportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      onSelectImportFile(file);
    }
  };

  const overallStats = useMemo(
    () => getOverallStats(subjects, completedMap),
    [subjects, completedMap],
  );

  const recentCompletions = useMemo(
    () => getRecentCompletions(subjects, completedMap, 10),
    [subjects, completedMap],
  );

  const totalChaptersCount = useMemo(
    () => subjects.reduce((acc, s) => acc + s.papers.reduce((pa, p) => pa + p.chapters.length, 0), 0),
    [subjects],
  );

  const completedChaptersCount = useMemo(() => {
    let count = 0;
    for (const s of subjects) {
      for (const p of s.papers) {
        for (const ch of p.chapters) {
          const st = getChapterStats(ch, completedMap);
          if (st.total > 0 && st.completed === st.total) count += 1;
        }
      }
    }
    return count;
  }, [subjects, completedMap]);

  const hasActiveSearchOrFilter = searchQuery.trim().length > 0 || filterStatus !== 'all';

  const filteredChapterMatches = useMemo(() => {
    if (!hasActiveSearchOrFilter) return [];
    const q = searchQuery.trim().toLowerCase();
    const list: { subject: Subject; paperName: string; chapter: Chapter }[] = [];
    for (const subject of subjects) {
      for (const paper of subject.papers) {
        for (const chapter of paper.chapters) {
          const headerMatches =
            q.length > 0 &&
            (subject.name.toLowerCase().includes(q) ||
              subject.bengaliName.toLowerCase().includes(q) ||
              paper.name.toLowerCase().includes(q) ||
              chapter.title.toLowerCase().includes(q) ||
              chapter.chapterLabel.toLowerCase().includes(q) ||
              chapter.chunkId.toLowerCase().includes(q));
          const hasMatchingTopic = chapter.topics.some((topic) => {
            const done = Boolean(completedMap[topic.id]);
            if (filterStatus === 'completed' && !done) return false;
            if (filterStatus === 'incomplete' && done) return false;
            if (!q) return true;
            return headerMatches || topic.title.toLowerCase().includes(q);
          });
          if (hasMatchingTopic) {
            list.push({ subject, paperName: paper.name, chapter });
          }
        }
      }
    }
    return list;
  }, [hasActiveSearchOrFilter, searchQuery, filterStatus, subjects, completedMap]);

  const chapterProgressRows = useMemo(() => {
    const rows: {
      subjectId: string;
      subjectName: string;
      paperName: string;
      chapter: Chapter;
      stats: ReturnType<typeof getChapterStats>;
    }[] = [];

    for (const subject of subjects) {
      if (chapterFilterSubject !== 'all' && subject.id !== chapterFilterSubject) continue;
      for (const paper of subject.papers) {
        for (const chapter of paper.chapters) {
          rows.push({
            subjectId: subject.id,
            subjectName: subject.name,
            paperName: paper.shortName,
            chapter,
            stats: getChapterStats(chapter, completedMap),
          });
        }
      }
    }
    return rows;
  }, [subjects, chapterFilterSubject, completedMap]);

  return (
    <div className="space-y-6">
      {/* Search / Filter Results Panel when active */}
      {hasActiveSearchOrFilter && (
        <section className="rounded-xl border border-indigo-200 bg-white p-5 dark:border-indigo-900/60 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Matching Chapters & Topics
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {filteredChapterMatches.length} matching chapters found across the syllabus
              </p>
            </div>
          </div>
          {filteredChapterMatches.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
              No subjects, chapters, or topics match your current search or filter.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredChapterMatches.map(({ subject, paperName, chapter }) => (
                <ChapterAccordion
                  key={chapter.id}
                  chapter={chapter}
                  subjectName={subject.name}
                  paperName={paperName}
                  completedMap={completedMap}
                  isExpanded={expandedChapters.has(chapter.id)}
                  onToggleExpand={() => onToggleExpandChapter(chapter.id)}
                  onToggleTopic={onToggleTopic}
                  onResetChapter={onResetChapter}
                  searchQuery={searchQuery}
                  filterStatus={filterStatus}
                  showContextLine
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Overall Progress Hero Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-col items-center justify-center lg:pr-6 lg:border-r lg:border-slate-200 dark:lg:border-slate-800">
            <CircularProgress
              percentage={overallStats.percentage}
              size={164}
              strokeWidth={13}
              label="Overall Syllabus"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
                  HSC Syllabus Completion Overview
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  All 50 stations · 7 subjects · {totalChaptersCount} chapters & modules tracked directly from your syllabus
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-medium text-slate-500 dark:text-slate-400">
                {completedChaptersCount}/{totalChaptersCount} chapters finished
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Total Topics
                </div>
                <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {overallStats.total}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Completed Topics
                </div>
                <div className="font-mono-tabular mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {overallStats.completed}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Remaining Topics
                </div>
                <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {overallStats.remaining}
                </div>
              </div>
            </div>

            {/* Save Progress & Backup Controls */}
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onSaveProgress}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-500 dark:hover:bg-indigo-600 whitespace-nowrap"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Progress</span>
                </button>

                <button
                  type="button"
                  onClick={onExportBackup}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Backup</span>
                </button>

                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import Backup</span>
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportChange}
                  className="hidden"
                  aria-label="Import JSON backup file"
                />
              </div>

              <div className="flex items-center" role="status" aria-live="polite">
                {saveError ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{saveError}</span>
                  </span>
                ) : saveSuccess ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Saved Successfully</span>
                  </span>
                ) : (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {lastSavedAt
                      ? `Auto-saved · Last saved ${formatRelativeDate(lastSavedAt)}`
                      : 'All checkbox changes auto-save in your browser'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Subject-wise Progress & Recently Completed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Subject-wise Progress
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Click a subject to track topics
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {subjects.map((subject) => {
              const st = getSubjectStats(subject, completedMap);
              const isDone = st.total > 0 && st.completed === st.total;
              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => onNavigateSubject(subject.id)}
                  className="group w-full py-3.5 text-left transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg px-2 -mx-2"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-400 truncate">
                        {subject.name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {subject.bengaliName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-xs tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        {st.completed}/{st.total}
                      </span>
                      <span
                        className={`font-mono-tabular font-semibold w-12 text-right ${
                          isDone
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {formatPct(st.percentage)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-[width] duration-200 ${
                        isDone ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'
                      }`}
                      style={{ width: `${st.percentage}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Recently Completed Topics */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 flex flex-col">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recently Completed Topics
            </h2>
            <Clock className="h-4 w-4 text-slate-400" />
          </div>

          {recentCompletions.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
              <CheckCircle2 className="h-7 w-7 text-slate-300 dark:text-slate-600" />
              <p className="mt-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                No completed topics yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                Open any subject from the sidebar and check off a topic to see your live completion log here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentCompletions.map((entry) => (
                <div key={entry.topicId} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onNavigateSubject(entry.subjectId, entry.chapterId)}
                      className="text-left text-sm font-medium text-slate-800 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400 line-clamp-1"
                    >
                      {entry.topicTitle}
                    </button>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span>{entry.subjectName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{entry.chunkId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeDate(entry.completedAt)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleTopic(entry.topicId)}
                    title="Mark as incomplete"
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 shrink-0"
                    aria-label={`Uncheck ${entry.topicTitle}`}
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Paper-wise Independent Progress */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Paper-wise Progress
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Independent completion percentage per paper
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.flatMap((subject) =>
            subject.papers.map((paper) => {
              const st = getPaperStats(paper, completedMap);
              const isDone = st.total > 0 && st.completed === st.total;
              return (
                <button
                  key={paper.id}
                  type="button"
                  onClick={() => onNavigateSubject(subject.id)}
                  className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-left transition-colors hover:border-indigo-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-indigo-800 dark:hover:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {paper.name}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {paper.chapters.length} chapters · {st.completed}/{st.total} topics
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular text-sm font-bold shrink-0 ${
                        isDone
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                    >
                      {formatPct(st.percentage)}
                    </span>
                  </div>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-[width] duration-200 ${
                        isDone ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'
                      }`}
                      style={{ width: `${st.percentage}%` }}
                    />
                  </div>
                </button>
              );
            }),
          )}
        </div>
      </section>

      {/* Chapter-wise Progress Breakdown */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Chapter-wise Progress
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Showing {chapterProgressRows.length} chapters
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="chapter-subject-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Subject:
            </label>
            <select
              id="chapter-subject-select"
              value={chapterFilterSubject}
              onChange={(e) => setChapterFilterSubject(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pr-1">
          {chapterProgressRows.map(({ subjectId, subjectName, paperName, chapter, stats }) => {
            const isDone = stats.total > 0 && stats.completed === stats.total;
            return (
              <div
                key={chapter.id}
                className="flex items-center justify-between gap-4 py-2.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 px-2 -mx-2 rounded-lg"
              >
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onNavigateSubject(subjectId, chapter.id)}
                    className="inline-flex items-center gap-1.5 text-left text-sm font-medium text-slate-800 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400 max-w-full"
                  >
                    <span className="truncate">
                      <span className="font-mono-tabular text-xs text-slate-400 dark:text-slate-500 mr-1.5">
                        {chapter.chunkId}
                      </span>
                      {chapter.chapterLabel} — {chapter.title}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  </button>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {subjectName} · {paperName}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden sm:block w-28 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-200 ${
                        isDone ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'
                      }`}
                      style={{ width: `${stats.percentage}%` }}
                    />
                  </div>
                  <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400 w-12 text-right">
                    {stats.completed}/{stats.total}
                  </span>
                  <span
                    className={`font-mono-tabular text-xs font-semibold w-12 text-right ${
                      isDone
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatPct(stats.percentage)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
