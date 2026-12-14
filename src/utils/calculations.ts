import {
  BackupPayload,
  Chapter,
  CompletionMap,
  Paper,
  ProgressStats,
  RecentTopicEntry,
  Subject,
  Topic,
} from '../types/syllabus';

export const STORAGE_KEY = 'hsc_syllabus_decoder_progress_v1';
export const LAST_SAVED_KEY = 'hsc_syllabus_decoder_last_saved_v1';
export const THEME_STORAGE_KEY = 'hsc_syllabus_decoder_theme_v1';

export interface SaveProgressResult {
  success: boolean;
  savedAt: string;
  count: number;
  error?: string;
}

export function saveProgressToStorage(
  completedMap: CompletionMap,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof window !== 'undefined'
    ? window.localStorage
    : null,
): SaveProgressResult {
  const savedAt = new Date().toISOString();
  const count = Object.keys(completedMap).length;
  if (!storage) {
    return { success: false, savedAt, count, error: 'Browser storage is unavailable.' };
  }
  try {
    const serialized = JSON.stringify(completedMap);
    storage.setItem(STORAGE_KEY, serialized);
    storage.setItem(LAST_SAVED_KEY, savedAt);
    const verified = storage.getItem(STORAGE_KEY);
    if (verified === null) {
      return { success: false, savedAt, count, error: 'Could not verify saved progress.' };
    }
    return { success: true, savedAt, count };
  } catch {
    return {
      success: false,
      savedAt,
      count,
      error: 'Could not save progress to browser LocalStorage.',
    };
  }
}

export function loadProgressFromStorage(
  validTopicIds: Set<string>,
  storage: Pick<Storage, 'getItem'> | null = typeof window !== 'undefined'
    ? window.localStorage
    : null,
): CompletionMap {
  if (!storage) return {};
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const restored: CompletionMap = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (!validTopicIds.has(key)) continue;
      if (typeof val === 'string' && val.trim().length > 0) {
        restored[key] = val;
      } else if (val === true) {
        restored[key] = new Date().toISOString();
      }
    }
    return restored;
  } catch {
    return {};
  }
}

export function loadLastSavedAt(
  storage: Pick<Storage, 'getItem'> | null = typeof window !== 'undefined'
    ? window.localStorage
    : null,
): string | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(LAST_SAVED_KEY);
    if (!raw) return null;
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? null : raw;
  } catch {
    return null;
  }
}

export function roundPercentage(completed: number, total: number): number {
  if (total <= 0) return 0;
  const raw = (completed / total) * 100;
  return Math.round(raw * 10) / 10;
}

export function formatPct(percentage: number): string {
  if (Number.isInteger(percentage)) return `${percentage}%`;
  return `${percentage.toFixed(1)}%`;
}

export function computeStatsFromTopics(topics: Topic[], completedMap: CompletionMap): ProgressStats {
  const total = topics.length;
  if (total === 0) {
    return { total: 0, completed: 0, remaining: 0, percentage: 0 };
  }
  let completed = 0;
  for (const topic of topics) {
    if (completedMap[topic.id]) {
      completed += 1;
    }
  }
  return {
    total,
    completed,
    remaining: total - completed,
    percentage: roundPercentage(completed, total),
  };
}

export function getChapterStats(chapter: Chapter, completedMap: CompletionMap): ProgressStats {
  return computeStatsFromTopics(chapter.topics, completedMap);
}

export function getPaperStats(paper: Paper, completedMap: CompletionMap): ProgressStats {
  const allTopics = paper.chapters.flatMap((c) => c.topics);
  return computeStatsFromTopics(allTopics, completedMap);
}

export function getSubjectStats(subject: Subject, completedMap: CompletionMap): ProgressStats {
  const allTopics = subject.papers.flatMap((p) => p.chapters.flatMap((c) => c.topics));
  return computeStatsFromTopics(allTopics, completedMap);
}

export function getOverallStats(subjects: Subject[], completedMap: CompletionMap): ProgressStats {
  const allTopics = subjects.flatMap((s) =>
    s.papers.flatMap((p) => p.chapters.flatMap((c) => c.topics)),
  );
  return computeStatsFromTopics(allTopics, completedMap);
}

export function getAllValidTopicIds(subjects: Subject[]): Set<string> {
  const ids = new Set<string>();
  for (const subject of subjects) {
    for (const paper of subject.papers) {
      for (const chapter of paper.chapters) {
        for (const topic of chapter.topics) {
          ids.add(topic.id);
        }
      }
    }
  }
  return ids;
}

export function getRecentCompletions(
  subjects: Subject[],
  completedMap: CompletionMap,
  limit = 12,
): RecentTopicEntry[] {
  const entries: RecentTopicEntry[] = [];
  for (const subject of subjects) {
    for (const paper of subject.papers) {
      for (const chapter of paper.chapters) {
        for (const topic of chapter.topics) {
          const ts = completedMap[topic.id];
          if (ts) {
            entries.push({
              topicId: topic.id,
              topicTitle: topic.title,
              chapterTitle: chapter.title,
              paperName: paper.name,
              subjectName: subject.name,
              subjectId: subject.id,
              paperId: paper.id,
              chapterId: chapter.id,
              chunkId: chapter.chunkId,
              completedAt: ts,
            });
          }
        }
      }
    }
  }

  entries.sort((a, b) => {
    const timeA = Date.parse(a.completedAt) || 0;
    const timeB = Date.parse(b.completedAt) || 0;
    return timeB - timeA;
  });

  return entries.slice(0, limit);
}

export function createBackupPayload(completedMap: CompletionMap): BackupPayload {
  return {
    app: 'HSC-Syllabus-Decoder-Tracker',
    version: 1,
    exportedAt: new Date().toISOString(),
    completedTopics: completedMap,
  };
}

export type BackupValidationResult =
  | {
      valid: true;
      completedTopics: CompletionMap;
      validCount: number;
      ignoredCount: number;
      exportedAt: string | null;
    }
  | {
      valid: false;
      error: string;
    };

export function validateBackupJson(
  rawText: string,
  validTopicIds: Set<string>,
): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      valid: false,
      error: 'Invalid JSON file. Could not parse file contents.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      valid: false,
      error: 'Backup file must contain a JSON object.',
    };
  }

  const obj = parsed as Record<string, unknown>;
  let sourceMap: unknown = null;
  let exportedAt: string | null = null;

  if (obj.completedTopics && typeof obj.completedTopics === 'object' && !Array.isArray(obj.completedTopics)) {
    sourceMap = obj.completedTopics;
    if (typeof obj.exportedAt === 'string') {
      exportedAt = obj.exportedAt;
    }
  } else if (
    obj.app === 'HSC-Syllabus-Decoder-Tracker' &&
    (!obj.completedTopics || typeof obj.completedTopics !== 'object')
  ) {
    return {
      valid: false,
      error: 'Backup metadata found, but completedTopics map is missing or invalid.',
    };
  } else {
    // Also check if someone exported a flat topicId -> timestamp map
    const entries = Object.entries(obj);
    const hasTopicKeys = entries.some(([k]) => validTopicIds.has(k));
    if (hasTopicKeys) {
      sourceMap = obj;
    }
  }

  if (!sourceMap || typeof sourceMap !== 'object' || Array.isArray(sourceMap)) {
    return {
      valid: false,
      error: 'Unrecognized backup format. Expected a valid HSC Study Tracker JSON backup.',
    };
  }

  const cleaned: CompletionMap = {};
  let validCount = 0;
  let ignoredCount = 0;

  for (const [key, val] of Object.entries(sourceMap as Record<string, unknown>)) {
    if (!validTopicIds.has(key)) {
      ignoredCount += 1;
      continue;
    }
    if (typeof val === 'string' && val.trim().length > 0) {
      cleaned[key] = val;
      validCount += 1;
    } else if (val === true) {
      cleaned[key] = new Date().toISOString();
      validCount += 1;
    }
  }

  return {
    valid: true,
    completedTopics: cleaned,
    validCount,
    ignoredCount,
    exportedAt,
  };
}

export function formatRelativeDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
