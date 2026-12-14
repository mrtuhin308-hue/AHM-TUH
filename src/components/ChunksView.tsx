import React, { useMemo, useState } from 'react';
import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { Chapter, ChunkMeta, CompletionMap, FilterStatus, Subject } from '../types/syllabus';
import { computeStatsFromTopics, formatPct } from '../utils/calculations';
import { ChapterAccordion } from './ChapterAccordion';

interface ChunksViewProps {
  subjects: Subject[];
  chunkMeta: ChunkMeta[];
  completedMap: CompletionMap;
  searchQuery: string;
  filterStatus: FilterStatus;
  expandedChapters: Set<string>;
  onToggleExpandChapter: (chapterId: string) => void;
  onExpandAll: (chapterIds: string[]) => void;
  onCollapseAll: (chapterIds: string[]) => void;
  onToggleTopic: (topicId: string) => void;
  onResetChapter: (chapter: Chapter) => void;
}

const LINES: Array<'All' | ChunkMeta['line']> = ['All', 'PCM', 'Biology', 'ICT', 'English', 'Bangla'];

export const ChunksView: React.FC<ChunksViewProps> = ({
  subjects,
  chunkMeta,
  completedMap,
  searchQuery,
  filterStatus,
  expandedChapters,
  onToggleExpandChapter,
  onExpandAll,
  onCollapseAll,
  onToggleTopic,
  onResetChapter,
}) => {
  const [selectedLine, setSelectedLine] = useState<'All' | ChunkMeta['line']>('All');

  const chaptersByChunk = useMemo(() => {
    const map = new Map<string, { subject: Subject; paperName: string; chapter: Chapter }[]>();
    for (const s of subjects) {
      for (const p of s.papers) {
        for (const ch of p.chapters) {
          const list = map.get(ch.chunkId) ?? [];
          list.push({ subject: s, paperName: p.name, chapter: ch });
          map.set(ch.chunkId, list);
        }
      }
    }
    return map;
  }, [subjects]);

  const visibleChunks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chunkMeta.filter((meta) => {
      if (selectedLine !== 'All' && meta.line !== selectedLine) return false;
      const items = chaptersByChunk.get(meta.id) ?? [];
      return items.some(({ subject, paperName, chapter }) => {
        const headerMatch =
          q.length > 0 &&
          (meta.id.toLowerCase().includes(q) ||
            meta.title.toLowerCase().includes(q) ||
            subject.name.toLowerCase().includes(q) ||
            paperName.toLowerCase().includes(q) ||
            chapter.title.toLowerCase().includes(q));
        return chapter.topics.some((t) => {
          const done = Boolean(completedMap[t.id]);
          if (filterStatus === 'completed' && !done) return false;
          if (filterStatus === 'incomplete' && done) return false;
          if (!q) return true;
          return headerMatch || t.title.toLowerCase().includes(q);
        });
      });
    });
  }, [chunkMeta, selectedLine, chaptersByChunk, searchQuery, filterStatus, completedMap]);

  const visibleChapterIds = useMemo(
    () =>
      visibleChunks.flatMap((m) =>
        (chaptersByChunk.get(m.id) ?? []).map((item) => item.chapter.id),
      ),
    [visibleChunks, chaptersByChunk],
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              50 Chunks Sequential Study Map
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Study station by station (C1–B50) in the exact PDF order. Every checkbox syncs directly with Subject & Paper progress.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onExpandAll(visibleChapterIds)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <ChevronsUpDown className="h-3.5 w-3.5" />
              <span>Expand All</span>
            </button>
            <button
              type="button"
              onClick={() => onCollapseAll(visibleChapterIds)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <ChevronsDownUp className="h-3.5 w-3.5" />
              <span>Collapse All</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
          {LINES.map((line) => (
            <button
              key={line}
              type="button"
              onClick={() => setSelectedLine(line)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedLine === line
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {line === 'All' ? 'All 50 Chunks' : `${line} Line`}
            </button>
          ))}
        </div>
      </section>

      {visibleChunks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No chunks match your current search or filter.
        </div>
      ) : (
        <div className="space-y-6">
          {visibleChunks.map((meta) => {
            const items = chaptersByChunk.get(meta.id) ?? [];
            const chunkTopics = items.flatMap((i) => i.chapter.topics);
            const stats = computeStatsFromTopics(chunkTopics, completedMap);
            const isDone = stats.total > 0 && stats.completed === stats.total;

            return (
              <section key={meta.id} className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono-tabular text-sm font-bold text-indigo-600 dark:text-indigo-400">
                        {meta.id}
                      </span>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {meta.title}
                      </h2>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        · {meta.line} Line
                      </span>
                    </div>
                    {meta.note && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {meta.note}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {stats.completed}/{stats.total} topics
                    </span>
                    <span
                      className={`font-mono-tabular text-sm font-bold ${
                        isDone
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {formatPct(stats.percentage)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {items.map(({ subject, paperName, chapter }) => (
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
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
