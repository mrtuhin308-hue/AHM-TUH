export interface Topic {
  id: string;
  title: string;
}

export interface Chapter {
  id: string;
  chapterLabel: string;
  title: string;
  chunkId: string;
  topics: Topic[];
}

export interface Paper {
  id: string;
  name: string;
  shortName: string;
  chapters: Chapter[];
}

export interface Subject {
  id: string;
  name: string;
  bengaliName: string;
  line: 'PCM' | 'Biology' | 'ICT' | 'English' | 'Bangla';
  accentColor: string;
  papers: Paper[];
}

export interface ChunkMeta {
  id: string;
  title: string;
  line: 'PCM' | 'Biology' | 'ICT' | 'English' | 'Bangla';
  note?: string;
}

export type CompletionMap = Record<string, string>; // topicId -> ISO timestamp when completed

export type FilterStatus = 'all' | 'completed' | 'incomplete';

export type ActiveTab = 'dashboard' | 'chunks' | string; // string is subject.id

export interface ProgressStats {
  total: number;
  completed: number;
  remaining: number;
  percentage: number;
}

export interface RecentTopicEntry {
  topicId: string;
  topicTitle: string;
  chapterTitle: string;
  paperName: string;
  subjectName: string;
  subjectId: string;
  paperId: string;
  chapterId: string;
  chunkId: string;
  completedAt: string;
}

export interface BackupPayload {
  app: 'HSC-Syllabus-Decoder-Tracker';
  version: number;
  exportedAt: string;
  completedTopics: CompletionMap;
}
