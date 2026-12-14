import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  HardDriveDownload,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { BackupGuideModal } from './components/BackupGuideModal';
import { ChunksView } from './components/ChunksView';
import { ConfirmModal } from './components/ConfirmModal';
import { DashboardView } from './components/DashboardView';
import { SubjectView } from './components/SubjectView';
import { CHUNK_META, SYLLABUS_DATA } from './data/syllabusData';
import {
  ActiveTab,
  Chapter,
  CompletionMap,
  FilterStatus,
  Paper,
  Subject,
} from './types/syllabus';
import {
  createBackupPayload,
  formatPct,
  getAllValidTopicIds,
  getOverallStats,
  getSubjectStats,
  loadLastSavedAt,
  loadProgressFromStorage,
  saveProgressToStorage,
  THEME_STORAGE_KEY,
  validateBackupJson,
} from './utils/calculations';
import { buildStandaloneOfflineHtml } from './utils/offlineHtmlGenerator';

interface ModalState {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  variant: 'danger' | 'primary' | 'info';
  onConfirm: () => void;
}

const INITIAL_MODAL: ModalState = {
  open: false,
  title: '',
  description: '',
  confirmLabel: 'Confirm',
  variant: 'primary',
  onConfirm: () => {},
};

const VALID_TOPIC_IDS = getAllValidTopicIds(SYLLABUS_DATA);

function loadInitialProgress(): CompletionMap {
  return loadProgressFromStorage(VALID_TOPIC_IDS);
}

function loadInitialDarkTheme(): boolean {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore storage errors
  }
  return false;
}

export default function App() {
  const [completedMap, setCompletedMap] = useState<CompletionMap>(loadInitialProgress);
  const [isDark, setIsDark] = useState<boolean>(loadInitialDarkTheme);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(() => new Set());
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [backupModalOpen, setBackupModalOpen] = useState<boolean>(false);
  const [confirmModal, setConfirmModal] = useState<ModalState>(INITIAL_MODAL);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(() => loadLastSavedAt());
  const saveTimerRef = useRef<number | null>(null);

  const validTopicIds = VALID_TOPIC_IDS;
  const overallStats = useMemo(
    () => getOverallStats(SYLLABUS_DATA, completedMap),
    [completedMap],
  );

  // Persist checkbox state automatically on every change
  useEffect(() => {
    const res = saveProgressToStorage(completedMap);
    if (res.success) {
      setLastSavedAt(res.savedAt);
      setSaveError(null);
    }
  }, [completedMap]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const handleSaveProgress = useCallback(() => {
    const res = saveProgressToStorage(completedMap);
    if (res.success) {
      setLastSavedAt(res.savedAt);
      setSaveError(null);
      setSaveSuccess(true);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        setSaveSuccess(false);
        saveTimerRef.current = null;
      }, 5000);
    } else {
      setSaveSuccess(false);
      setSaveError(res.error ?? 'Could not save progress.');
    }
  }, [completedMap]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const handleToggleTopic = useCallback((topicId: string) => {
    setCompletedMap((prev) => {
      const next = { ...prev };
      if (next[topicId]) {
        delete next[topicId];
      } else {
        next[topicId] = new Date().toISOString();
      }
      saveProgressToStorage(next);
      return next;
    });
  }, []);

  const handleToggleExpandChapter = useCallback((chapterId: string) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(chapterId)) {
        next.delete(chapterId);
      } else {
        next.add(chapterId);
      }
      return next;
    });
  }, []);

  const handleExpandAll = useCallback((chapterIds: string[]) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      for (const id of chapterIds) next.add(id);
      return next;
    });
  }, []);

  const handleCollapseAll = useCallback((chapterIds: string[]) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      for (const id of chapterIds) next.delete(id);
      return next;
    });
  }, []);

  const handleNavigateSubject = useCallback((subjectId: string, chapterId?: string) => {
    setActiveTab(subjectId);
    setMobileMenuOpen(false);
    if (chapterId) {
      setExpandedChapters((prev) => {
        const next = new Set(prev);
        next.add(chapterId);
        return next;
      });
      window.setTimeout(() => {
        const el = document.getElementById(`chapter-${chapterId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);
    }
  }, []);

  const handleResetChapter = useCallback((chapter: Chapter) => {
    setConfirmModal({
      open: true,
      title: 'Reset Chapter Progress',
      description: `Clear all completed checkboxes in "${chapter.chapterLabel} — ${chapter.title}"?`,
      confirmLabel: 'Reset Chapter',
      variant: 'danger',
      onConfirm: () => {
        setCompletedMap((prev) => {
          const next = { ...prev };
          for (const topic of chapter.topics) {
            delete next[topic.id];
          }
          saveProgressToStorage(next);
          return next;
        });
        setConfirmModal(INITIAL_MODAL);
      },
    });
  }, []);

  const handleResetPaper = useCallback((paper: Paper) => {
    setConfirmModal({
      open: true,
      title: 'Reset Paper Progress',
      description: `Clear all completed topics inside "${paper.name}"? This cannot be undone unless you have a JSON backup.`,
      confirmLabel: 'Reset Paper',
      variant: 'danger',
      onConfirm: () => {
        setCompletedMap((prev) => {
          const next = { ...prev };
          for (const ch of paper.chapters) {
            for (const topic of ch.topics) {
              delete next[topic.id];
            }
          }
          saveProgressToStorage(next);
          return next;
        });
        setConfirmModal(INITIAL_MODAL);
      },
    });
  }, []);

  const handleResetSubject = useCallback((subject: Subject) => {
    setConfirmModal({
      open: true,
      title: 'Reset Subject Progress',
      description: `Clear all completed topics across all papers in "${subject.name}"?`,
      confirmLabel: 'Reset Subject',
      variant: 'danger',
      onConfirm: () => {
        setCompletedMap((prev) => {
          const next = { ...prev };
          for (const p of subject.papers) {
            for (const ch of p.chapters) {
              for (const topic of ch.topics) {
                delete next[topic.id];
              }
            }
          }
          saveProgressToStorage(next);
          return next;
        });
        setConfirmModal(INITIAL_MODAL);
      },
    });
  }, []);

  const handleRequestResetAll = useCallback(() => {
    setConfirmModal({
      open: true,
      title: 'Reset All Syllabus Progress',
      description:
        'This will reset every completed topic across all 7 subjects and 50 chunks back to 0%. Export a JSON backup first if you want to keep a copy.',
      confirmLabel: 'Reset Everything',
      variant: 'danger',
      onConfirm: () => {
        saveProgressToStorage({});
        setCompletedMap({});
        setConfirmModal(INITIAL_MODAL);
        setBackupModalOpen(false);
      },
    });
  }, []);

  const handleExportJson = useCallback(() => {
    const payload = createBackupPayload(completedMap);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hsc-study-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [completedMap]);

  const handleSelectImportFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = validateBackupJson(String(reader.result ?? ''), validTopicIds);
        if (!result.valid) {
          setConfirmModal({
            open: true,
            title: 'Invalid Backup File',
            description: result.error,
            confirmLabel: 'Close',
            variant: 'info',
            onConfirm: () => setConfirmModal(INITIAL_MODAL),
          });
          return;
        }

        const ignoredNote =
          result.ignoredCount > 0
            ? ` (${result.ignoredCount} unrecognized entries were ignored.)`
            : '';

        setConfirmModal({
          open: true,
          title: 'Overwrite Existing Progress?',
          description: `Validated backup contains ${result.validCount} completed topics${
            result.exportedAt ? ` exported on ${new Date(result.exportedAt).toLocaleDateString()}` : ''
          }.${ignoredNote} Importing will replace your current progress.`,
          confirmLabel: 'Import & Overwrite',
          variant: 'primary',
          onConfirm: () => {
            saveProgressToStorage(result.completedTopics);
            setCompletedMap(result.completedTopics);
            setConfirmModal(INITIAL_MODAL);
            setBackupModalOpen(false);
          },
        });
      };
      reader.onerror = () => {
        setConfirmModal({
          open: true,
          title: 'File Read Error',
          description: 'Could not read the selected JSON file.',
          confirmLabel: 'Close',
          variant: 'info',
          onConfirm: () => setConfirmModal(INITIAL_MODAL),
        });
      };
      reader.readAsText(file);
    },
    [validTopicIds],
  );

  const handleDownloadOfflineHtml = useCallback(() => {
    const html = buildStandaloneOfflineHtml(completedMap);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'HSC-Syllabus-Tracker-Offline.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [completedMap]);

  const currentSubject = useMemo(
    () => SYLLABUS_DATA.find((s) => s.id === activeTab) ?? null,
    [activeTab],
  );

  const activeTitle = useMemo(() => {
    if (activeTab === 'dashboard') return 'Dashboard';
    if (activeTab === 'chunks') return '50 Chunks Order';
    return currentSubject ? currentSubject.name : 'Dashboard';
  }, [activeTab, currentSubject]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              HSC Syllabus Decoder
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              50 Chunks · 7 Subjects
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden dark:hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Main navigation">
          <div>
            <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
              Overview
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('dashboard');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'dashboard'
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <LayoutDashboard className="h-4 w-4 shrink-0" />
                  <span className="truncate">Dashboard</span>
                </span>
                <span className="font-mono-tabular text-xs font-semibold shrink-0">
                  {formatPct(overallStats.percentage)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('chunks');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'chunks'
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Layers className="h-4 w-4 shrink-0" />
                  <span className="truncate">50 Chunks Map</span>
                </span>
                <span className="font-mono-tabular text-xs text-slate-400 dark:text-slate-500 shrink-0">
                  50
                </span>
              </button>
            </div>
          </div>

          <div>
            <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
              Subjects
            </div>
            <div className="space-y-0.5">
              {SYLLABUS_DATA.map((subject) => {
                const st = getSubjectStats(subject, completedMap);
                const isActive = activeTab === subject.id;
                const isDone = st.total > 0 && st.completed === st.total;
                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => handleNavigateSubject(subject.id)}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <BookOpen className="h-4 w-4 shrink-0 opacity-75" />
                      <span className="truncate">{subject.name}</span>
                    </span>
                    <span
                      className={`font-mono-tabular text-xs shrink-0 ${
                        isDone
                          ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                          : isActive
                            ? 'font-semibold text-indigo-700 dark:text-indigo-300'
                            : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {formatPct(st.percentage)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="border-t border-slate-200 p-3 space-y-2 dark:border-slate-800">
          <button
            type="button"
            onClick={handleExportJson}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON Backup</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setBackupModalOpen(true);
              setMobileMenuOpen(false);
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 whitespace-nowrap"
          >
            <HardDriveDownload className="h-3.5 w-3.5" />
            <span>Offline HTML & Guide</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            {/* Zone 1: Mobile Menu + Breadcrumb Title */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
                {activeTitle}
              </span>
            </div>

            {/* Zone 2: Search & Status Filter (Desktop) */}
            <div className="hidden md:flex items-center gap-3 flex-1 max-w-xl justify-center">
              <div className="relative flex-1 max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search subject, chapter, topic..."
                  aria-label="Search syllabus"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                />
              </div>

              <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800 shrink-0">
                {(['all', 'incomplete', 'completed'] as FilterStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setFilterStatus(status)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                      filterStatus === status
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* Zone 3: Theme Switch + Backup Action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsDark((d) => !d)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
              </button>

              <button
                type="button"
                onClick={() => setBackupModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-indigo-500 dark:hover:bg-indigo-600 whitespace-nowrap shrink-0"
              >
                <span>Backup / Offline</span>
              </button>
            </div>
          </div>

          {/* Mobile Search & Filter Row */}
          <div className="flex md:hidden items-center gap-2 border-t border-slate-100 px-4 py-2 dark:border-slate-800">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics..."
                aria-label="Search syllabus"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
              aria-label="Filter topics"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All</option>
              <option value="incomplete">Incomplete</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              subjects={SYLLABUS_DATA}
              completedMap={completedMap}
              searchQuery={searchQuery}
              filterStatus={filterStatus}
              expandedChapters={expandedChapters}
              onToggleExpandChapter={handleToggleExpandChapter}
              onToggleTopic={handleToggleTopic}
              onResetChapter={handleResetChapter}
              onNavigateSubject={handleNavigateSubject}
              onSaveProgress={handleSaveProgress}
              saveSuccess={saveSuccess}
              saveError={saveError}
              lastSavedAt={lastSavedAt}
              onExportBackup={handleExportJson}
              onSelectImportFile={handleSelectImportFile}
            />
          )}

          {activeTab === 'chunks' && (
            <ChunksView
              subjects={SYLLABUS_DATA}
              chunkMeta={CHUNK_META}
              completedMap={completedMap}
              searchQuery={searchQuery}
              filterStatus={filterStatus}
              expandedChapters={expandedChapters}
              onToggleExpandChapter={handleToggleExpandChapter}
              onExpandAll={handleExpandAll}
              onCollapseAll={handleCollapseAll}
              onToggleTopic={handleToggleTopic}
              onResetChapter={handleResetChapter}
            />
          )}

          {currentSubject && (
            <SubjectView
              key={currentSubject.id}
              subject={currentSubject}
              completedMap={completedMap}
              searchQuery={searchQuery}
              filterStatus={filterStatus}
              expandedChapters={expandedChapters}
              onToggleExpandChapter={handleToggleExpandChapter}
              onExpandAll={handleExpandAll}
              onCollapseAll={handleCollapseAll}
              onToggleTopic={handleToggleTopic}
              onResetChapter={handleResetChapter}
              onResetPaper={handleResetPaper}
              onResetSubject={handleResetSubject}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <BackupGuideModal
        open={backupModalOpen}
        onClose={() => setBackupModalOpen(false)}
        onExportJson={handleExportJson}
        onSelectImportFile={handleSelectImportFile}
        onDownloadOfflineHtml={handleDownloadOfflineHtml}
        onRequestResetAll={handleRequestResetAll}
        completedCount={overallStats.completed}
        totalCount={overallStats.total}
      />

      <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        description={confirmModal.description}
        confirmLabel={confirmModal.confirmLabel}
        variant={confirmModal.variant}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(INITIAL_MODAL)}
      />
    </div>
  );
}
