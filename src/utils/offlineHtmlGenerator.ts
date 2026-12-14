import { CHUNK_META, SYLLABUS_DATA } from '../data/syllabusData';
import { CompletionMap } from '../types/syllabus';
import { STORAGE_KEY, THEME_STORAGE_KEY } from './calculations';

export function buildStandaloneOfflineHtml(initialProgress?: CompletionMap): string {
  const syllabusJson = JSON.stringify(SYLLABUS_DATA).replace(/<\//g, '<\\/');
  const chunkMetaJson = JSON.stringify(CHUNK_META).replace(/<\//g, '<\\/');
  const snapshotJson = JSON.stringify(initialProgress ?? {}).replace(/<\//g, '<\\/');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>HSC Syllabus Decoder — Personal Study Tracker (Offline)</title>
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --surface-muted: #f1f5f9;
      --border: #e2e8f0;
      --text: #0f172a;
      --text-muted: #475569;
      --text-subtle: #64748b;
      --accent: #4f46e5;
      --accent-hover: #4338ca;
      --accent-soft: #eef2ff;
      --success: #16a34a;
      --success-soft: #f0fdf4;
      --danger: #dc2626;
      --danger-soft: #fef2f2;
      --warning: #d97706;
    }
    html.dark {
      --bg: #0b1120;
      --surface: #111827;
      --surface-muted: #1e293b;
      --border: #1e293b;
      --text: #f1f5f9;
      --text-muted: #cbd5e1;
      --text-subtle: #94a3b8;
      --accent: #6366f1;
      --accent-hover: #818cf8;
      --accent-soft: rgba(99, 102, 241, 0.14);
      --success: #22c55e;
      --success-soft: rgba(34, 197, 94, 0.12);
      --danger: #ef4444;
      --danger-soft: rgba(239, 68, 68, 0.12);
      --warning: #f59e0b;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: 'Segoe UI', 'Nirmala UI', 'Vrinda', 'SolaimanLipi', system-ui, -apple-system, sans-serif;
      line-height: 1.5;
    }
    .tabular { font-variant-numeric: tabular-nums; }
    .app-shell { display: flex; min-height: 100vh; }
    .sidebar {
      width: 268px;
      flex-shrink: 0;
      background: var(--surface);
      border-right: 1px solid var(--border);
      padding: 20px 14px;
      display: flex;
      flex-direction: column;
      gap: 18px;
      position: sticky;
      top: 0;
      height: 100vh;
      overflow-y: auto;
    }
    .brand {
      font-weight: 700;
      font-size: 16px;
      letter-spacing: -0.02em;
      padding: 0 10px;
    }
    .brand-sub {
      font-size: 12px;
      color: var(--text-subtle);
      padding: 0 10px;
      margin-top: 2px;
    }
    .nav-group-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--text-subtle);
      padding: 0 10px;
      margin-bottom: 6px;
    }
    .nav-btn {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border: 0;
      background: transparent;
      color: var(--text-muted);
      border-radius: 8px;
      font-size: 13.5px;
      font-weight: 500;
      cursor: pointer;
      text-align: left;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .nav-btn:hover { background: var(--surface-muted); color: var(--text); }
    .nav-btn.active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }
    .nav-pct { font-size: 12px; color: var(--text-subtle); font-variant-numeric: tabular-nums; }
    .nav-btn.active .nav-pct { color: var(--accent); }
    .main-wrap { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .topbar-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .topbar-title { font-size: 15px; font-weight: 600; white-space: nowrap; }
    .topbar-controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .search-input {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 7px 12px;
      border-radius: 8px;
      font-size: 13px;
      width: 240px;
      outline: none;
    }
    .search-input:focus { border-color: var(--accent); }
    .btn {
      padding: 7px 13px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s ease, border-color 0.15s ease;
    }
    .btn:hover { background: var(--surface-muted); }
    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-danger {
      color: var(--danger);
      border-color: var(--border);
    }
    .btn-danger:hover { background: var(--danger-soft); }
    .content { padding: 24px; max-width: 1180px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
    }
    .grid-hero { display: grid; grid-template-columns: 280px 1fr; gap: 20px; align-items: center; }
    .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
    .kpi-item {
      padding: 14px 16px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--bg);
    }
    .kpi-label { font-size: 12px; color: var(--text-subtle); }
    .kpi-val { font-size: 24px; font-weight: 700; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .hero-actions {
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid var(--border);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .hero-btn-group { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .save-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 600;
      background: var(--success-soft);
      color: var(--success);
      border: 1px solid var(--success);
    }
    .save-hint { font-size: 12px; color: var(--text-subtle); }
    .progress-track {
      height: 8px;
      background: var(--surface-muted);
      border-radius: 999px;
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      background: var(--accent);
      border-radius: 999px;
      transition: width 0.2s ease;
    }
    .progress-fill.done { background: var(--success); }
    .subject-row {
      padding: 12px 0;
      border-bottom: 1px solid var(--border);
    }
    .subject-row:last-child { border-bottom: 0; }
    .row-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin-bottom: 6px; }
    .row-title { font-size: 14px; font-weight: 600; }
    .row-meta { font-size: 12.5px; color: var(--text-subtle); font-variant-numeric: tabular-nums; }
    .segmented {
      display: inline-flex;
      background: var(--surface-muted);
      padding: 3px;
      border-radius: 8px;
      gap: 2px;
    }
    .seg-btn {
      border: 0;
      background: transparent;
      color: var(--text-muted);
      padding: 5px 11px;
      border-radius: 6px;
      font-size: 12.5px;
      font-weight: 500;
      cursor: pointer;
    }
    .seg-btn.active { background: var(--surface); color: var(--text); font-weight: 600; }
    .chapter-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }
    .chapter-head {
      padding: 14px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      cursor: pointer;
      user-select: none;
    }
    .chapter-head:hover { background: var(--surface-muted); }
    .topic-list { border-top: 1px solid var(--border); }
    .topic-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 11px 16px;
      border-bottom: 1px solid var(--border);
      cursor: pointer;
      transition: background 0.12s ease;
    }
    .topic-item:last-child { border-bottom: 0; }
    .topic-item:hover { background: var(--surface-muted); }
    .topic-item.checked { background: var(--success-soft); }
    .topic-item input[type="checkbox"] {
      margin-top: 3px;
      width: 17px;
      height: 17px;
      accent-color: var(--success);
      cursor: pointer;
      flex-shrink: 0;
    }
    .topic-text { font-size: 14px; flex: 1; }
    .topic-item.checked .topic-text { color: var(--text-subtle); text-decoration: line-through; }
    .topic-state { font-size: 12px; font-weight: 600; white-space: nowrap; }
    .topic-state.done { color: var(--success); }
    .topic-state.todo { color: var(--text-subtle); }
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.55);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 50;
    }
    .modal-backdrop.open { display: flex; }
    .modal-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      max-width: 480px;
      width: 100%;
      padding: 20px;
    }
    .mobile-menu-btn { display: none; }
    @media (max-width: 900px) {
      .sidebar {
        position: fixed;
        left: -280px;
        z-index: 40;
        transition: left 0.2s ease;
      }
      .sidebar.open { left: 0; }
      .mobile-menu-btn { display: inline-flex; }
      .grid-hero { grid-template-columns: 1fr; }
      .kpi-grid { grid-template-columns: 1fr; }
      .search-input { width: 100%; }
    }
  </style>
</head>
<body>
<div class="app-shell">
  <aside class="sidebar" id="sidebar">
    <div>
      <div class="brand">HSC Syllabus Decoder</div>
      <div class="brand-sub">50 Chunks · 7 Subjects · Offline</div>
    </div>
    <div>
      <div class="nav-group-label">Overview</div>
      <button class="nav-btn active" data-nav="dashboard" onclick="setView('dashboard')">
        <span>Dashboard</span>
        <span class="nav-pct" id="nav-pct-overall">0%</span>
      </button>
      <button class="nav-btn" data-nav="chunks" onclick="setView('chunks')">
        <span>50 Chunks Order</span>
        <span class="nav-pct">50</span>
      </button>
    </div>
    <div>
      <div class="nav-group-label">Subjects</div>
      <div id="subject-nav-list"></div>
    </div>
    <div style="margin-top:auto; display:flex; flex-direction:column; gap:8px; padding-top:12px; border-top:1px solid var(--border);">
      <button class="btn" onclick="exportJson()">Export Backup (JSON)</button>
      <button class="btn" onclick="document.getElementById('import-file').click()">Import Backup (JSON)</button>
      <input type="file" id="import-file" accept=".json,application/json" style="display:none" onchange="handleImportFile(event)" />
      <button class="btn btn-danger" onclick="confirmResetAll()">Reset All Progress</button>
    </div>
  </aside>

  <div class="main-wrap">
    <header class="topbar">
      <div class="topbar-left">
        <button class="btn mobile-menu-btn" onclick="toggleSidebar()">Menu</button>
        <div class="topbar-title" id="view-title">Dashboard</div>
      </div>
      <div class="topbar-controls">
        <input type="search" class="search-input" id="search-box" placeholder="Search subject, chapter, topic..." oninput="onSearchInput(this.value)" />
        <div class="segmented">
          <button class="seg-btn active" data-filter="all" onclick="setFilter('all')">All</button>
          <button class="seg-btn" data-filter="incomplete" onclick="setFilter('incomplete')">Incomplete</button>
          <button class="seg-btn" data-filter="completed" onclick="setFilter('completed')">Completed</button>
        </div>
        <button class="btn" id="theme-btn" onclick="toggleTheme()">Dark Mode</button>
      </div>
    </header>
    <main class="content" id="main-content"></main>
  </div>
</div>

<div class="modal-backdrop" id="confirm-modal">
  <div class="modal-box">
    <h3 id="modal-title" style="margin:0 0 8px 0; font-size:16px;">Confirm Action</h3>
    <p id="modal-desc" style="margin:0 0 18px 0; font-size:13.5px; color:var(--text-muted);"></p>
    <div style="display:flex; justify-content:flex-end; gap:10px;">
      <button class="btn" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" id="modal-confirm-btn">Confirm</button>
    </div>
  </div>
</div>

<script>
const SYLLABUS_DATA = ${syllabusJson};
const CHUNK_META = ${chunkMetaJson};
const EMBEDDED_SNAPSHOT = ${snapshotJson};
const STORAGE_KEY = ${JSON.stringify(STORAGE_KEY)};
const THEME_KEY = ${JSON.stringify(THEME_STORAGE_KEY)};

let completedMap = {};
let currentView = 'dashboard';
let currentFilter = 'all';
let searchQuery = '';
let expandedChapters = new Set();
let pendingAction = null;

let saveBannerVisible = false;
let saveBannerTimer = null;

function init() {
  const ids = validIds();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const cleaned = {};
        for (const [k, v] of Object.entries(parsed)) {
          if (ids.has(k) && v) {
            cleaned[k] = typeof v === 'string' ? v : new Date().toISOString();
          }
        }
        completedMap = cleaned;
      }
    } else if (EMBEDDED_SNAPSHOT && Object.keys(EMBEDDED_SNAPSHOT).length > 0) {
      completedMap = EMBEDDED_SNAPSHOT;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completedMap));
    }
  } catch (e) {
    completedMap = {};
  }

  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
  updateThemeButton();
  renderSidebar();
  render();
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(completedMap));
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch (e) {
    return false;
  }
}

function manualSaveProgress() {
  const ok = saveProgress();
  if (ok) {
    saveBannerVisible = true;
    if (saveBannerTimer) clearTimeout(saveBannerTimer);
    saveBannerTimer = setTimeout(() => {
      saveBannerVisible = false;
      const el = document.getElementById('save-status-area');
      if (el) el.innerHTML = '<span class="save-hint">All checkbox changes auto-save in Chrome</span>';
    }, 5000);
    const el = document.getElementById('save-status-area');
    if (el) {
      el.innerHTML = '<span class="save-badge">✓ Saved Successfully</span>';
    }
  }
}

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  try { localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light'); } catch (e) {}
  updateThemeButton();
}

function updateThemeButton() {
  const btn = document.getElementById('theme-btn');
  const isDark = document.documentElement.classList.contains('dark');
  btn.textContent = isDark ? 'Light Mode' : 'Dark Mode';
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function setView(view) {
  currentView = view;
  document.getElementById('sidebar').classList.remove('open');
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-nav') === view);
  });
  render();
}

function setFilter(f) {
  currentFilter = f;
  document.querySelectorAll('.seg-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-filter') === f);
  });
  render();
}

function onSearchInput(val) {
  searchQuery = val.trim().toLowerCase();
  render();
}

function calcStats(topics) {
  const total = topics.length;
  if (total === 0) return { total: 0, completed: 0, remaining: 0, pct: 0 };
  let completed = 0;
  for (const t of topics) {
    if (completedMap[t.id]) completed++;
  }
  const pct = Math.round((completed / total) * 1000) / 10;
  return { total, completed, remaining: total - completed, pct };
}

function fmtPct(p) {
  return Number.isInteger(p) ? p + '%' : p.toFixed(1) + '%';
}

function allTopics() {
  const list = [];
  for (const s of SYLLABUS_DATA) {
    for (const p of s.papers) {
      for (const c of p.chapters) {
        for (const t of c.topics) list.push(t);
      }
    }
  }
  return list;
}

function validIds() {
  return new Set(allTopics().map(t => t.id));
}

function toggleTopic(topicId) {
  if (completedMap[topicId]) {
    delete completedMap[topicId];
  } else {
    completedMap[topicId] = new Date().toISOString();
  }
  saveProgress();
  renderSidebar();
  render();
}

function toggleChapterExpand(chId) {
  if (expandedChapters.has(chId)) expandedChapters.delete(chId);
  else expandedChapters.add(chId);
  render();
}

function expandAllInView(chapterIds) {
  chapterIds.forEach(id => expandedChapters.add(id));
  render();
}

function collapseAllInView(chapterIds) {
  chapterIds.forEach(id => expandedChapters.delete(id));
  render();
}

function openModal(title, desc, confirmLabel, onConfirm) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-desc').textContent = desc;
  const btn = document.getElementById('modal-confirm-btn');
  btn.textContent = confirmLabel;
  pendingAction = onConfirm;
  btn.onclick = () => {
    const fn = pendingAction;
    closeModal();
    if (fn) fn();
  };
  document.getElementById('confirm-modal').classList.add('open');
}

function closeModal() {
  document.getElementById('confirm-modal').classList.remove('open');
  pendingAction = null;
}

function confirmResetChapter(chId, chTitle) {
  openModal('Reset Chapter Progress', 'Clear all completed checkboxes in "' + chTitle + '"?', 'Reset Chapter', () => {
    for (const s of SYLLABUS_DATA) {
      for (const p of s.papers) {
        for (const c of p.chapters) {
          if (c.id === chId) {
            c.topics.forEach(t => delete completedMap[t.id]);
          }
        }
      }
    }
    saveProgress();
    renderSidebar();
    render();
  });
}

function confirmResetSubject(subjectId, subjectName) {
  openModal('Reset Subject Progress', 'Clear all completed topics in ' + subjectName + '?', 'Reset Subject', () => {
    const sub = SYLLABUS_DATA.find(s => s.id === subjectId);
    if (sub) {
      sub.papers.forEach(p => p.chapters.forEach(c => c.topics.forEach(t => delete completedMap[t.id])));
    }
    saveProgress();
    renderSidebar();
    render();
  });
}

function confirmResetAll() {
  openModal('Reset Entire Syllabus Progress', 'This will clear all completed topics across all 7 subjects. Export a JSON backup first if you want to keep a copy.', 'Reset Everything', () => {
    completedMap = {};
    saveProgress();
    renderSidebar();
    render();
  });
}

function exportJson() {
  const payload = {
    app: 'HSC-Syllabus-Decoder-Tracker',
    version: 1,
    exportedAt: new Date().toISOString(),
    completedTopics: completedMap
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hsc-study-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();
  URL.revokeObjectURL(url);
}

function handleImportFile(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Invalid JSON structure.');
      }
      const source = parsed.completedTopics && typeof parsed.completedTopics === 'object' ? parsed.completedTopics : parsed;
      const ids = validIds();
      const next = {};
      let count = 0;
      for (const [k, v] of Object.entries(source)) {
        if (ids.has(k) && v) {
          next[k] = typeof v === 'string' ? v : new Date().toISOString();
          count++;
        }
      }
      if (count === 0 && Object.keys(source).length > 0) {
        throw new Error('No matching syllabus topic IDs found in this backup file.');
      }
      openModal(
        'Overwrite Existing Progress?',
        'Validated backup contains ' + count + ' completed topics. Importing will replace your current progress.',
        'Import & Overwrite',
        () => {
          completedMap = next;
          saveProgress();
          renderSidebar();
          render();
        }
      );
    } catch (err) {
      openModal('Import Failed', err.message || 'Invalid JSON backup file.', 'OK', null);
    }
  };
  reader.readAsText(file);
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSidebar() {
  const overall = calcStats(allTopics());
  document.getElementById('nav-pct-overall').textContent = fmtPct(overall.pct);
  const container = document.getElementById('subject-nav-list');
  container.innerHTML = SYLLABUS_DATA.map(s => {
    const topics = s.papers.flatMap(p => p.chapters.flatMap(c => c.topics));
    const st = calcStats(topics);
    const active = currentView === s.id ? 'active' : '';
    return '<button class="nav-btn ' + active + '" data-nav="' + s.id + '" onclick="setView(\\'' + s.id + '\\')">' +
      '<span>' + escHtml(s.name) + '</span>' +
      '<span class="nav-pct">' + fmtPct(st.pct) + '</span>' +
      '</button>';
  }).join('');
}

function matchesSearch(ch, subName, paperName) {
  if (!searchQuery) return true;
  if (subName.toLowerCase().includes(searchQuery)) return true;
  if (paperName.toLowerCase().includes(searchQuery)) return true;
  if (ch.title.toLowerCase().includes(searchQuery)) return true;
  if (ch.chunkId.toLowerCase().includes(searchQuery)) return true;
  return ch.topics.some(t => t.title.toLowerCase().includes(searchQuery));
}

function filterTopics(ch, subName, paperName) {
  const chMatches = !searchQuery || subName.toLowerCase().includes(searchQuery) || paperName.toLowerCase().includes(searchQuery) || ch.title.toLowerCase().includes(searchQuery) || ch.chunkId.toLowerCase().includes(searchQuery);
  return ch.topics.filter(t => {
    const done = !!completedMap[t.id];
    if (currentFilter === 'completed' && !done) return false;
    if (currentFilter === 'incomplete' && done) return false;
    if (!searchQuery) return true;
    return chMatches || t.title.toLowerCase().includes(searchQuery);
  });
}

function renderChapterHtml(ch, subName, paperName) {
  const filtered = filterTopics(ch, subName, paperName);
  if (filtered.length === 0) return '';
  const st = calcStats(ch.topics);
  const isOpen = expandedChapters.has(ch.id) || searchQuery.length > 0;
  const rows = isOpen ? '<div class="topic-list">' + filtered.map(t => {
    const done = !!completedMap[t.id];
    return '<label class="topic-item ' + (done ? 'checked' : '') + '">' +
      '<input type="checkbox" ' + (done ? 'checked' : '') + ' onchange="toggleTopic(\\'' + t.id + '\\')" />' +
      '<span class="topic-text">' + escHtml(t.title) + '</span>' +
      '<span class="topic-state ' + (done ? 'done' : 'todo') + '">' + (done ? 'Completed' : 'Incomplete') + '</span>' +
      '</label>';
  }).join('') + '</div>' : '';

  return '<div class="chapter-card">' +
    '<div class="chapter-head" onclick="toggleChapterExpand(\\'' + ch.id + '\\')">' +
      '<div style="min-width:0; flex:1;">' +
        '<div style="font-size:14px; font-weight:600;">' + escHtml(ch.chapterLabel) + ' — ' + escHtml(ch.title) + '</div>' +
        '<div class="row-meta" style="margin-top:2px;">' + escHtml(ch.chunkId) + ' · ' + st.completed + '/' + st.total + ' completed · ' + st.remaining + ' remaining · ' + fmtPct(st.pct) + '</div>' +
      '</div>' +
      '<div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">' +
        '<button class="btn" style="padding:4px 9px; font-size:12px;" onclick="event.stopPropagation(); confirmResetChapter(\\'' + ch.id + '\\', \\'' + escHtml(ch.title).replace(/\\'/g, '') + '\\')">Reset</button>' +
        '<span style="font-size:12px; color:var(--text-subtle);">' + (isOpen ? 'Hide' : 'Show') + '</span>' +
      '</div>' +
    '</div>' +
    rows +
  '</div>';
}

function renderDashboard() {
  document.getElementById('view-title').textContent = 'Dashboard';
  const overall = calcStats(allTopics());
  const r = 54;
  const c = 2 * Math.PI * r;
  const dashOffset = c - (overall.pct / 100) * c;

  const recent = [];
  for (const s of SYLLABUS_DATA) {
    for (const p of s.papers) {
      for (const ch of p.chapters) {
        for (const t of ch.topics) {
          if (completedMap[t.id]) {
            recent.push({ title: t.title, ch: ch.title, sub: s.name, ts: completedMap[t.id] });
          }
        }
      }
    }
  }
  recent.sort((a, b) => (Date.parse(b.ts) || 0) - (Date.parse(a.ts) || 0));

  const subjectRows = SYLLABUS_DATA.map(s => {
    const topics = s.papers.flatMap(p => p.chapters.flatMap(ch => ch.topics));
    const st = calcStats(topics);
    return '<div class="subject-row">' +
      '<div class="row-head">' +
        '<span class="row-title" style="cursor:pointer;" onclick="setView(\\'' + s.id + '\\')">' + escHtml(s.name) + ' (' + escHtml(s.bengaliName) + ')</span>' +
        '<span class="row-meta">' + st.completed + '/' + st.total + ' · ' + fmtPct(st.pct) + '</span>' +
      '</div>' +
      '<div class="progress-track"><div class="progress-fill ' + (st.pct === 100 ? 'done' : '') + '" style="width:' + st.pct + '%"></div></div>' +
    '</div>';
  }).join('');

  const paperRows = SYLLABUS_DATA.flatMap(s => s.papers.map(p => {
    const st = calcStats(p.chapters.flatMap(ch => ch.topics));
    return '<div class="subject-row">' +
      '<div class="row-head">' +
        '<span class="row-title">' + escHtml(p.name) + '</span>' +
        '<span class="row-meta">' + st.completed + '/' + st.total + ' · ' + fmtPct(st.pct) + '</span>' +
      '</div>' +
      '<div class="progress-track"><div class="progress-fill ' + (st.pct === 100 ? 'done' : '') + '" style="width:' + st.pct + '%"></div></div>' +
    '</div>';
  })).join('');

  const recentHtml = recent.length === 0
    ? '<p style="margin:0; font-size:13.5px; color:var(--text-subtle);">No topics completed yet. Open any subject or chunk and check off your first topic.</p>'
    : recent.slice(0, 10).map(item =>
        '<div class="subject-row"><div class="row-head"><span class="row-title" style="font-size:13.5px; font-weight:500;">' + escHtml(item.title) + '</span><span class="row-meta">' + escHtml(item.sub) + '</span></div><div class="row-meta">' + escHtml(item.ch) + '</div></div>'
      ).join('');

  let html = '<div class="card grid-hero">' +
    '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center;">' +
      '<svg width="136" height="136" viewBox="0 0 136 136">' +
        '<circle cx="68" cy="68" r="' + r + '" fill="none" stroke="var(--surface-muted)" stroke-width="11"></circle>' +
        '<circle cx="68" cy="68" r="' + r + '" fill="none" stroke="' + (overall.pct === 100 ? 'var(--success)' : 'var(--accent)') + '" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + dashOffset + '" transform="rotate(-90 68 68)"></circle>' +
        '<text x="68" y="66" text-anchor="middle" fill="var(--text)" font-size="22" font-weight="700" class="tabular">' + fmtPct(overall.pct) + '</text>' +
        '<text x="68" y="85" text-anchor="middle" fill="var(--text-subtle)" font-size="11">Overall Progress</text>' +
      '</svg>' +
    '</div>' +
    '<div>' +
      '<div class="kpi-grid">' +
        '<div class="kpi-item"><div class="kpi-label">Total Topics</div><div class="kpi-val">' + overall.total + '</div></div>' +
        '<div class="kpi-item"><div class="kpi-label">Completed Topics</div><div class="kpi-val" style="color:var(--success);">' + overall.completed + '</div></div>' +
        '<div class="kpi-item"><div class="kpi-label">Remaining Topics</div><div class="kpi-val">' + overall.remaining + '</div></div>' +
      '</div>' +
      '<div class="hero-actions">' +
        '<div class="hero-btn-group">' +
          '<button class="btn btn-primary" onclick="manualSaveProgress()">Save Progress</button>' +
          '<button class="btn" onclick="exportJson()">Export Backup</button>' +
          '<button class="btn" onclick="document.getElementById(\\'import-file\\').click()">Import Backup</button>' +
        '</div>' +
        '<div id="save-status-area" role="status" aria-live="polite">' +
          (saveBannerVisible
            ? '<span class="save-badge">✓ Saved Successfully</span>'
            : '<span class="save-hint">All checkbox changes auto-save in Chrome</span>') +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';

  if (searchQuery || currentFilter !== 'all') {
    const matchedChapters = [];
    SYLLABUS_DATA.forEach(s => s.papers.forEach(p => p.chapters.forEach(ch => {
      if (matchesSearch(ch, s.name, p.name)) {
        const rendered = renderChapterHtml(ch, s.name, p.name);
        if (rendered) matchedChapters.push(rendered);
      }
    })));
    html += '<div class="card"><h3 style="margin:0 0 12px 0; font-size:15px;">Search & Filter Results</h3>' +
      (matchedChapters.length ? '<div style="display:flex; flex-direction:column; gap:10px;">' + matchedChapters.join('') + '</div>' : '<p style="margin:0; color:var(--text-subtle); font-size:13.5px;">No matching topics found.</p>') +
      '</div>';
  }

  html += '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:20px;">' +
    '<div class="card"><h3 style="margin:0 0 10px 0; font-size:15px;">Subject-wise Progress</h3>' + subjectRows + '</div>' +
    '<div class="card"><h3 style="margin:0 0 10px 0; font-size:15px;">Recently Completed Topics</h3>' + recentHtml + '</div>' +
  '</div>' +
  '<div class="card"><h3 style="margin:0 0 10px 0; font-size:15px;">Paper-wise Progress</h3>' + paperRows + '</div>';

  document.getElementById('main-content').innerHTML = html;
}

function renderSubject(subjectId) {
  const sub = SYLLABUS_DATA.find(s => s.id === subjectId);
  if (!sub) return renderDashboard();
  document.getElementById('view-title').textContent = sub.name + ' (' + sub.bengaliName + ')';
  const subTopics = sub.papers.flatMap(p => p.chapters.flatMap(c => c.topics));
  const subStats = calcStats(subTopics);
  const allChIds = sub.papers.flatMap(p => p.chapters.map(c => c.id));

  let html = '<div class="card" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:14px;">' +
    '<div style="flex:1; min-width:240px;">' +
      '<div style="font-size:18px; font-weight:700;">' + escHtml(sub.name) + ' · ' + escHtml(sub.bengaliName) + '</div>' +
      '<div class="row-meta" style="margin-top:4px;">' + subStats.completed + ' completed · ' + subStats.remaining + ' remaining · ' + fmtPct(subStats.pct) + '</div>' +
      '<div class="progress-track" style="margin-top:10px;"><div class="progress-fill ' + (subStats.pct === 100 ? 'done' : '') + '" style="width:' + subStats.pct + '%"></div></div>' +
    '</div>' +
    '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
      '<button class="btn" onclick="expandAllInView(' + JSON.stringify(allChIds).replace(/"/g, '&quot;') + ')">Expand All</button>' +
      '<button class="btn" onclick="collapseAllInView(' + JSON.stringify(allChIds).replace(/"/g, '&quot;') + ')">Collapse All</button>' +
      '<button class="btn btn-danger" onclick="confirmResetSubject(\\'' + sub.id + '\\', \\'' + escHtml(sub.name) + '\\')">Reset Subject</button>' +
    '</div>' +
  '</div>';

  sub.papers.forEach(p => {
    const pStats = calcStats(p.chapters.flatMap(c => c.topics));
    const chaptersHtml = p.chapters.map(ch => renderChapterHtml(ch, sub.name, p.name)).filter(Boolean).join('');
    html += '<section style="display:flex; flex-direction:column; gap:10px;">' +
      '<div style="display:flex; justify-content:space-between; align-items:center; padding:4px 2px;">' +
        '<div style="font-size:15px; font-weight:700;">' + escHtml(p.name) + '</div>' +
        '<div class="row-meta">' + pStats.completed + '/' + pStats.total + ' · ' + fmtPct(pStats.pct) + '</div>' +
      '</div>' +
      (chaptersHtml || '<div class="card" style="font-size:13px; color:var(--text-subtle);">No chapters match the current search/filter.</div>') +
    '</section>';
  });

  document.getElementById('main-content').innerHTML = html;
}

function renderChunks() {
  document.getElementById('view-title').textContent = '50 Chunks Study Sequence';
  let html = '';
  CHUNK_META.forEach(meta => {
    const chItems = [];
    SYLLABUS_DATA.forEach(s => s.papers.forEach(p => p.chapters.forEach(ch => {
      if (ch.chunkId === meta.id) chItems.push({ ch, s, p });
    })));
    const chunkTopics = chItems.flatMap(x => x.ch.topics);
    const st = calcStats(chunkTopics);
    const rendered = chItems.map(x => renderChapterHtml(x.ch, x.s.name, x.p.name)).filter(Boolean).join('');
    if (!rendered && (searchQuery || currentFilter !== 'all')) return;
    html += '<section style="display:flex; flex-direction:column; gap:10px;">' +
      '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">' +
        '<div><span style="font-weight:700; font-size:15px;">' + escHtml(meta.id) + ' — ' + escHtml(meta.title) + '</span> <span class="row-meta">· ' + escHtml(meta.line) + '</span></div>' +
        '<div class="row-meta">' + st.completed + '/' + st.total + ' · ' + fmtPct(st.pct) + '</div>' +
      '</div>' +
      rendered +
    '</section>';
  });
  document.getElementById('main-content').innerHTML = html || '<div class="card">No chunks match the current search/filter.</div>';
}

function render() {
  if (currentView === 'dashboard') renderDashboard();
  else if (currentView === 'chunks') renderChunks();
  else renderSubject(currentView);
}

init();
</script>
</body>
</html>`;
}
