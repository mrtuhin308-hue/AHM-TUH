import React, { useEffect, useRef } from 'react';
import { Download, FileCode2, RotateCcw, Upload, X } from 'lucide-react';

interface BackupGuideModalProps {
  open: boolean;
  onClose: () => void;
  onExportJson: () => void;
  onSelectImportFile: (file: File) => void;
  onDownloadOfflineHtml: () => void;
  onRequestResetAll: () => void;
  completedCount: number;
  totalCount: number;
}

export const BackupGuideModal: React.FC<BackupGuideModalProps> = ({
  open,
  onClose,
  onExportJson,
  onSelectImportFile,
  onDownloadOfflineHtml,
  onRequestResetAll,
  completedCount,
  totalCount,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2
              id="backup-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              Backup, Offline HTML & Windows Guide
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Current saved progress: {completedCount} / {totalCount} topics in browser LocalStorage
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* Standalone Offline HTML Download */}
          <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Single Self-Contained Offline HTML File
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Download a 100% standalone HTML file (embedded CSS, JS & complete syllabus + your current progress). Works on Windows completely offline with no internet or installation.
                </p>
              </div>
              <button
                type="button"
                onClick={onDownloadOfflineHtml}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 whitespace-nowrap shrink-0"
              >
                <FileCode2 className="h-4 w-4" />
                <span>Download Offline HTML</span>
              </button>
            </div>
          </div>

          {/* JSON Backup Controls */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Export JSON Backup</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Upload className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>Import JSON Backup</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) onSelectImportFile(f);
              }}
            />

            <button
              type="button"
              onClick={onRequestResetAll}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-red-600 transition-colors hover:border-red-200 hover:bg-red-50 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400 dark:hover:border-red-900/50 dark:hover:bg-red-950/40 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset All Progress</span>
            </button>
          </div>

          {/* Simple Bengali Instructions for Windows */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Windows-এ অফলাইনে ডাউনলোড ও ব্যবহারের সহজ নিয়ম (বাংলা নির্দেশনা)
            </h3>
            <ol className="list-decimal pl-5 space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <li>
                <strong>ডাউনলোড করা:</strong> উপরের <strong>&ldquo;Download Offline HTML&rdquo;</strong> বাটনে ক্লিক করুন। আপনার কম্পিউটারের <code>Downloads</code> ফোল্ডারে <code>HSC-Syllabus-Tracker-Offline.html</code> নামে একটি ফাইল সেভ হবে।
              </li>
              <li>
                <strong>সুরক্ষিত জায়গায় রাখা:</strong> ফাইলটি যেন ভুল করে ডিলিট না হয়, তাই <code>Downloads</code> থেকে কপি করে আপনার <code>Documents</code> বা <code>Desktop</code>-এ একটি ফোল্ডারে (যেমন <code>HSC Study Tracker</code>) রেখে দিন।
              </li>
              <li>
                <strong>চালু করা (ইন্টারনেট ছাড়াই):</strong> ফাইলটির উপর মাউস দিয়ে <strong>Double Click</strong> করুন। এটি সরাসরি Google Chrome বা Microsoft Edge ব্রাউজারে ওপেন হয়ে যাবে। কোনো কোড বা ইন্টারনেট লাগবে না।
              </li>
              <li>
                <strong>পরে আবার ওপেন করা ও সেভ থাকা:</strong> আপনি যেকোনো টপিক টিক দিলে তা স্বয়ংক্রিয়ভাবে ব্রাউজারে সেভ হয়ে থাকবে। ব্রাউজার বন্ধ করে পরে আবার ওই একই ফাইল <strong>Double Click</strong> করে ওপেন করলেই আপনার আগের সব পড়াশোনার হিসাব অটুট পাবেন।
              </li>
              <li>
                <strong>নিরাপদ ব্যাকআপ রাখা:</strong> মাঝে মাঝে <strong>&ldquo;Export JSON Backup&rdquo;</strong> বাটনে ক্লিক করে একটি <code>.json</code> ফাইল সেভ করে রাখুন। কখনো অন্য কম্পিউটার বা ব্রাউজার ব্যবহার করলে <strong>&ldquo;Import JSON Backup&rdquo;</strong> দিয়ে আগের সব প্রগ্রেস ফিরিয়ে আনতে পারবেন।
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
