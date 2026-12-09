import { initParticles, celebrateAt } from './static/js/particles.js';
import { init3DTiltCards, initRipples } from './static/js/interactions.js';
import {
  SEED_USERS, DEPARTMENTS, SUBJECTS, SEED_MATERIALS, SEED_PYQS,
  SEED_DOUBT_CLUSTERS, CONCEPTS, SEED_NOTES, SEED_RATINGS, SEED_NOTIFICATIONS
} from './spa-data.js';

const STORAGE_KEYS = {
  user: 'ss2_current_user',
  materials: 'ss2_materials_v2',
  quizzes: 'ss2_quiz_attempts_v2',
  notes: 'ss2_margin_notes_v2',
  ratings: 'ss2_ratings_v2',
  doubts: 'ss2_doubt_clusters_v2',
  pyqs: 'ss2_pyqs_v2',
  favs: 'ss2_favourites_v2',
  chats: 'ss2_ai_chats_v2',
  notifs: 'ss2_notifications_v2',
  ocr: 'ss2_ocr_texts_v2'
};

function loadState(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(fallback));
  } catch {
    return JSON.parse(JSON.stringify(fallback));
  }
}

function saveState(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

let state = {
  user: loadState(STORAGE_KEYS.user, null),
  materials: loadState(STORAGE_KEYS.materials, SEED_MATERIALS),
  quizAttempts: loadState(STORAGE_KEYS.quizzes, []),
  marginNotes: loadState(STORAGE_KEYS.notes, SEED_NOTES),
  ratings: loadState(STORAGE_KEYS.ratings, SEED_RATINGS),
  doubtClusters: loadState(STORAGE_KEYS.doubts, SEED_DOUBT_CLUSTERS),
  pyqs: loadState(STORAGE_KEYS.pyqs, SEED_PYQS),
  favourites: loadState(STORAGE_KEYS.favs, [1, 2]),
  chats: loadState(STORAGE_KEYS.chats, {}),
  notifications: loadState(STORAGE_KEYS.notifs, SEED_NOTIFICATIONS),
  ocrTexts: loadState(STORAGE_KEYS.ocr, {}),
  activeQuiz: null,
  lastQuizResult: null
};

const getSubject = (id) => SUBJECTS.find(s => s.id === Number(id)) || SUBJECTS[0];
const getDept = (id) => DEPARTMENTS.find(d => d.id === Number(id)) || DEPARTMENTS[0];
const getMaterial = (id) => state.materials.find(m => m.id === Number(id)) || state.materials[0];

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

export function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const icon = type === 'success' ? '✓' : type === 'danger' ? '⚠' : type === 'warning' ? '⚡' : 'ℹ';
  const el = document.createElement('div');
  el.className = `toast toast-${type} animate-in`;
  el.innerHTML = `<span class="toast-icon">${icon}</span><div class="toast-message">${escapeHtml(message)}</div><button class="toast-close" onclick="this.parentElement.remove()">&times;</button>`;
  container.appendChild(el);
  setTimeout(() => { if (el.parentElement) el.remove(); }, 4000);
}

function addNotification(title, message, link = '#/dashboard') {
  state.notifications.unshift({ id: Date.now(), title, message, link, read: false, date: 'Just now' });
  saveState(STORAGE_KEYS.notifs, state.notifications);
}

function loginAs(email) {
  const found = SEED_USERS.find(u => u.email.toLowerCase() === email.toLowerCase()) || SEED_USERS[0];
  state.user = found;
  saveState(STORAGE_KEYS.user, found);
  showToast(`Welcome back, ${found.name}!`, 'success');
  window.location.hash = '#/dashboard';
}

function logout() {
  state.user = null;
  localStorage.removeItem(STORAGE_KEYS.user);
  showToast('Signed out successfully.', 'info');
  window.location.hash = '#/landing';
}

// ============================================================================
// Navbar & Live Search Dropdown
// ============================================================================
function renderNavbar() {
  const actionsEl = document.getElementById('spa-navbar-actions');
  const mobileEl = document.getElementById('spa-mobile-links');
  if (!actionsEl) return;

  const unread = state.notifications.filter(n => !n.read).length;

  if (state.user) {
    actionsEl.innerHTML = `
      <a href="#/dashboard" class="nav-item">Dashboard</a>
      <a href="#/browse" class="nav-item">Curriculum</a>
      <div class="user-menu-dropdown" style="display:inline-block;">
        <button class="nav-item" id="spa-intel-trigger" style="background:none;border:none;cursor:pointer;display:flex;align-items:center;gap:0.25rem;font-family:inherit;font-size:inherit;">
          <span>Intelligence</span><span style="font-size:0.7rem;">▾</span>
        </button>
        <div class="dropdown-popover" id="spa-intel-popover" style="min-width:230px;">
          <a href="#/coverage" class="dropdown-item"><span>📊</span> <span>Resource Gap Detector</span></a>
          <a href="#/pyq" class="dropdown-item"><span>📑</span> <span>Question Paper Analytics</span></a>
          <a href="#/quiz-history" class="dropdown-item"><span>🎯</span> <span>Quiz Performance</span></a>
          <a href="#/concepts" class="dropdown-item"><span>🕸️</span> <span>Concept Graph</span></a>
          <a href="#/doubts/1" class="dropdown-item"><span>💡</span> <span>Doubt Clustering</span></a>
        </div>
      </div>
      <a href="#/upload" class="nav-item" style="color:var(--color-focus);font-weight:600;">+ Upload</a>
      <a href="#/notifications" class="nav-item" style="position:relative;padding:0.4rem 0.6rem;" title="Notifications">
        <span style="font-size:1.15rem;">🔔</span>
        ${unread > 0 ? `<span style="position:absolute;top:2px;right:2px;background:var(--color-error);color:white;border-radius:9999px;font-size:0.65rem;font-weight:800;padding:0.1rem 0.35rem;line-height:1;">${unread}</span>` : ''}
      </a>
      <div class="user-menu-dropdown">
        <button class="avatar-button" id="spa-user-trigger">
          <span class="avatar-initials">${escapeHtml(state.user.name.slice(0, 2).toUpperCase())}</span>
        </button>
        <div class="dropdown-popover" id="spa-user-popover">
          <div class="dropdown-user-info">
            <div class="user-name">${escapeHtml(state.user.name)}</div>
            <div class="user-meta">${escapeHtml(state.user.department)} • <strong style="color:var(--color-focus);">${escapeHtml(state.user.role)}</strong></div>
            <div class="user-email">${escapeHtml(state.user.email)}</div>
          </div>
          <hr class="dropdown-divider">
          <a href="#/profile" class="dropdown-item">Profile &amp; Contributions</a>
          <a href="#/quiz-history" class="dropdown-item">Quiz Performance</a>
          ${['admin', 'teacher'].includes(state.user.role) ? `
            <a href="#/admin" class="dropdown-item">Administrative &amp; Faculty Portal</a>
            <a href="#/coverage" class="dropdown-item">Curriculum Gap Monitor</a>
            <hr class="dropdown-divider">
          ` : ''}
          <button id="spa-logout-btn" class="dropdown-item dropdown-item-danger" style="width:100%;text-align:left;background:none;border:none;cursor:pointer;">Sign out</button>
        </div>
      </div>
      <button class="mobile-nav-toggle" id="mobile-menu-btn" aria-label="Toggle menu">
        <span class="hamburger-bar"></span><span class="hamburger-bar"></span>
      </button>
    `;

    mobileEl.innerHTML = `
      <a href="#/dashboard" class="mobile-link">Dashboard</a>
      <a href="#/browse" class="mobile-link">Browse Materials</a>
      <a href="#/coverage" class="mobile-link">Resource Gap Detector</a>
      <a href="#/pyq" class="mobile-link">Question Paper Analytics</a>
      <a href="#/quiz-history" class="mobile-link">Quiz Scores</a>
      <a href="#/concepts" class="mobile-link">Concept Explorer</a>
      <a href="#/doubts/1" class="mobile-link">Doubt Clustering</a>
      <a href="#/upload" class="mobile-link text-highlight">Upload Material</a>
      <a href="#/profile" class="mobile-link">My Profile</a>
      <a href="#/notifications" class="mobile-link">Notifications (${unread})</a>
      ${['admin', 'teacher'].includes(state.user.role) ? `<a href="#/admin" class="mobile-link text-highlight">Admin Portal</a>` : ''}
      <button id="spa-mobile-logout" class="mobile-link text-error" style="text-align:left;background:none;border:none;cursor:pointer;">Sign out</button>
    `;

    const bindDropdown = (triggerId, popoverId) => {
      const t = document.getElementById(triggerId);
      const p = document.getElementById(popoverId);
      if (t && p) {
        t.addEventListener('click', (e) => {
          e.stopPropagation();
          document.querySelectorAll('.dropdown-popover').forEach(el => { if (el !== p) el.classList.remove('is-visible'); });
          p.classList.toggle('is-visible');
        });
      }
    };
    bindDropdown('spa-intel-trigger', 'spa-intel-popover');
    bindDropdown('spa-user-trigger', 'spa-user-popover');
    document.getElementById('spa-logout-btn')?.addEventListener('click', logout);
    document.getElementById('spa-mobile-logout')?.addEventListener('click', logout);
  } else {
    actionsEl.innerHTML = `
      <a href="#/landing" class="nav-item">Platform Tour</a>
      <a href="#/browse" class="nav-item">Curriculum</a>
      <a href="#/login" class="btn btn-ghost">Sign in</a>
      <a href="#/login" class="btn btn-primary">Demo Access</a>
      <button class="mobile-nav-toggle" id="mobile-menu-btn" aria-label="Toggle menu">
        <span class="hamburger-bar"></span><span class="hamburger-bar"></span>
      </button>
    `;
    mobileEl.innerHTML = `
      <a href="#/landing" class="mobile-link">Overview</a>
      <a href="#/browse" class="mobile-link">Browse Materials</a>
      <a href="#/login" class="mobile-link">Sign in</a>
    `;
  }

  const mBtn = document.getElementById('mobile-menu-btn');
  const overlay = document.getElementById('mobile-drawer-overlay');
  const closeBtn = document.getElementById('drawer-close-btn');
  if (mBtn && overlay) mBtn.addEventListener('click', () => overlay.classList.add('is-open'));
  if (closeBtn && overlay) closeBtn.addEventListener('click', () => overlay.classList.remove('is-open'));
  mobileEl.querySelectorAll('a').forEach(a => a.addEventListener('click', () => overlay?.classList.remove('is-open')));
}

function initNavLiveSearch() {
  const input = document.getElementById('spa-nav-search-input');
  const dropdown = document.getElementById('spa-search-dropdown');
  if (!input || !dropdown) return;

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) { dropdown.classList.remove('is-open'); return; }
    const hits = state.materials.filter(m =>
      m.status === 'approved' &&
      (m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q) || getSubject(m.subject_id).name.toLowerCase().includes(q))
    ).slice(0, 5);
    if (!hits.length) {
      dropdown.innerHTML = `<div style="padding:1rem;text-align:center;color:var(--color-graphite);font-size:0.85rem;">No matches for "${escapeHtml(q)}"</div>`;
    } else {
      dropdown.innerHTML = hits.map(m => `
        <a href="#/material/${m.id}" class="search-dropdown-item">
          <div>
            <div style="font-weight:600;color:var(--color-ink);font-size:0.875rem;">${escapeHtml(m.title)}</div>
            <div style="font-size:0.75rem;color:var(--color-graphite);">${escapeHtml(getSubject(m.subject_id).name)} • 🛡️ ${m.trust.overall}/100</div>
          </div>
          <span class="badge badge-${m.file_type}">${m.file_type.toUpperCase()}</span>
        </a>
      `).join('');
    }
    dropdown.classList.add('is-open');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.navbar-search-container')) dropdown.classList.remove('is-open');
  });
}

// ============================================================================
// Client-Side RAG & Quiz Synthesis
// ============================================================================
function askDocumentRAG(query, material) {
  const chunks = material.chunks || [];
  if (!chunks.length) {
    return { answer: 'No extracted text is available for this document.', citations: [], isGrounded: false };
  }
  const tokens = query.toLowerCase().match(/\b[a-z0-9_]{3,}\b/g) || [];
  const scored = chunks.map(c => {
    const lower = c.text.toLowerCase();
    let score = 0;
    tokens.forEach(t => { if (lower.includes(t)) score += 1; });
    return { chunk: c, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);

  if (!scored.length) {
    return {
      answer: `I searched through "${material.title}", but could not find information directly addressing "${query}".\n\nTo ensure academic accuracy, I only provide answers explicitly present in your study material. Try asking about core concepts in ${getSubject(material.subject_id).name}.`,
      citations: [],
      isGrounded: false
    };
  }

  const top = scored.slice(0, 2);
  const primary = top[0].chunk;
  const answer = `### Summary & Academic Concepts for "${query}"\n\nAccording to **${material.title}** (Page ${primary.page}):\n\n• ${primary.text}\n\n**Source Reference:** Verified from Page ${primary.page} of curriculum notes.`;
  const citations = top.map(x => ({ page: x.chunk.page, snippet: x.chunk.text.slice(0, 180) + (x.chunk.text.length > 180 ? '...' : '') }));
  return { answer, citations, isGrounded: true };
}

function buildQuizQuestions(mat, count, difficulty) {
  const chunks = mat.chunks?.length ? mat.chunks : [{ page: 1, text: mat.description || mat.title }];
  const questions = [];
  for (let i = 0; i < count; i++) {
    const c = chunks[i % chunks.length];
    if (i % 2 === 1) {
      questions.push({
        type: 'True / False',
        text: `True or False (Page ${c.page}): ${c.text}`,
        options: ['True', 'False'],
        correct: 'True',
        explanation: `Directly verified on Page ${c.page}: "${c.text}"`
      });
    } else {
      questions.push({
        type: 'Multiple Choice',
        text: `According to Page ${c.page} of "${mat.title}" (${difficulty.toUpperCase()}), which statement is accurate?`,
        options: [
          c.text,
          'It operates strictly without memory pointers, tables, or references.',
          'It is deprecated and excluded from modern engineering syllabi.',
          'None of the statements apply to this curriculum unit.'
        ],
        correct: c.text,
        explanation: `Verbatim curriculum statement from Page ${c.page}: "${c.text}"`
      });
    }
  }
  return questions;
}

// ============================================================================
// Views
// ============================================================================
function renderLanding() {
  return `
    <div class="container py-5">
      <div class="text-center animate-in mb-8" style="max-width:840px;margin:0 auto 3.5rem;">
        <img src="./static/images/rit-logo.png" alt="Rajalakshmi Institute of Technology" style="height:80px;width:auto;object-fit:contain;margin:0 auto 1.25rem;display:block;">
        <span class="badge badge-pdf" style="font-size:0.85rem;padding:0.4rem 1rem;margin-bottom:1rem;">
          Academic Platform 2.0 • AI-Powered Curriculum
        </span>
        <h1 class="hero-title" style="font-size:3rem;line-height:1.15;margin-bottom:1.25rem;">
          The Intelligent Learning Platform for RIT Students &amp; Faculty
        </h1>
        <p style="font-size:1.1rem;color:var(--color-graphite);line-height:1.6;margin-bottom:2rem;">
          Go beyond standard PDF sharing. Ask questions directly to your study notes, generate curriculum quizzes, analyze previous-year exam patterns, and discover missing syllabus materials.
        </p>
        <div style="display:flex;justify-content:center;gap:1rem;flex-wrap:wrap;">
          <a href="#/login" class="btn btn-primary btn-lg btn-magnetic" style="padding:0.85rem 2rem;font-size:1.05rem;">Launch StudyShare 2.0</a>
          <a href="#/browse" class="btn btn-secondary btn-lg" style="padding:0.85rem 1.75rem;font-size:1.05rem;">Browse Curricula</a>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        ${[
          ['🤖', 'AI Document Assistant', 'Chat with lecture notes using Retrieval-Augmented Generation (RAG) with exact page citations.', 'Strict Academic Grounding', 'var(--color-focus)', '#/ai/1'],
          ['🎯', 'Automated Quiz Engine', 'Synthesize interactive practice tests straight from course PDFs with instant score evaluation.', 'Adaptive Difficulty Levels', 'var(--color-success)', '#/quiz/1'],
          ['📑', 'Question Paper Analytics', 'Uncover historical exam trends, topic frequency, and repeated question occurrences across years.', 'Historical Pattern Analysis', 'var(--color-highlight)', '#/pyq'],
          ['📊', 'Resource Gap Detector', 'Real-time curriculum coverage metrics identifying units lacking notes or verified materials.', 'Transparent Coverage Formula', 'var(--color-ink)', '#/coverage'],
          ['🛡️', 'Resource Trust Score (0-100)', 'Objective quality rating based on faculty verification, readability, completeness, and peer feedback.', 'Anti-Duplicate Verification', 'var(--color-success)', '#/trust/1'],
          ['💡', 'Collaborative Margin Notes', 'Add margin explanations, submit doubts, and receive verified answers from faculty.', 'Peer Learning & Moderation', 'var(--color-focus)', '#/collaborate/1']
        ].map(([icon, title, desc, tag, color, link]) => `
          <a href="${link}" class="card glass-panel p-6 animate-in" style="border-radius:var(--radius-lg);text-decoration:none;color:inherit;display:block;">
            <div style="font-size:2.25rem;margin-bottom:0.75rem;">${icon}</div>
            <h3 style="font-size:1.25rem;font-weight:700;color:var(--color-ink);margin-bottom:0.5rem;">${title}</h3>
            <p style="font-size:0.875rem;color:var(--color-graphite);line-height:1.5;margin-bottom:1rem;">${desc}</p>
            <span style="font-size:0.775rem;font-weight:600;color:${color};">${tag} →</span>
          </a>
        `).join('')}
      </div>
    </div>
  `;
}

function renderLogin() {
  return `
    <div class="auth-page container">
      <div class="auth-card animate-in">
        <div class="auth-header">
          <img src="./static/images/rit-logo.png" alt="RIT - Rajalakshmi Institute of Technology" style="height:56px;width:auto;object-fit:contain;margin:0 auto 0.85rem;display:block;">
          <h1 class="auth-title">Welcome back</h1>
          <p class="auth-subtitle">Access your RIT department curriculum, notes, and AI tools</p>
        </div>

        <form id="spa-login-form">
          <div class="form-group">
            <label for="spa-email" class="form-label">Email address</label>
            <input type="email" id="spa-email" class="form-input" required placeholder="yokesh@studyshare.com" value="yokesh@studyshare.com">
          </div>
          <div class="form-group">
            <label for="spa-password" class="form-label">Password</label>
            <input type="password" id="spa-password" class="form-input" required value="student123">
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;margin-top:0.75rem;padding:0.85rem;">Sign in</button>
        </form>

        <div style="margin-top:1.75rem;padding:1rem;background:rgba(27,42,74,0.04);border-radius:var(--radius-sm);">
          <div style="font-size:0.775rem;font-weight:700;color:var(--color-ink);margin-bottom:0.6rem;text-transform:uppercase;letter-spacing:0.04em;">
            Quick Demo Access (One-Click)
          </div>
          <div style="display:flex;flex-direction:column;gap:0.4rem;">
            <button type="button" class="btn btn-sm btn-secondary demo-login-btn" data-email="yokesh@studyshare.com" style="justify-content:flex-start;font-size:0.8rem;">
              🎓 Student Account (Yokesh. P / CSE)
            </button>
            <button type="button" class="btn btn-sm btn-secondary demo-login-btn" data-email="kumar@studyshare.com" style="justify-content:flex-start;font-size:0.8rem;">
              👨‍🏫 Faculty Account (Thiruvishnu.M)
            </button>
            <button type="button" class="btn btn-sm btn-secondary demo-login-btn" data-email="admin@studyshare.com" style="justify-content:flex-start;font-size:0.8rem;">
              ⚡ Administrator Account
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderMaterialCard(mat) {
  const subj = getSubject(mat.subject_id);
  const dept = getDept(subj.department_id);
  return `
    <div class="card material-card tilt-3d" data-type="${mat.file_type}" style="display:flex;flex-direction:column;justify-content:space-between;">
      <div>
        <div class="card-header">
          <span class="badge badge-${mat.file_type}">${mat.file_type.toUpperCase()}</span>
          ${mat.unit ? `<span class="unit-tag">Unit ${mat.unit}</span>` : `<span class="unit-tag">${dept.code}</span>`}
          <span class="badge" style="background:var(--color-highlight-faint);color:#B45309;font-weight:700;font-size:0.72rem;">🛡️ ${mat.trust.overall}/100</span>
        </div>
        <div class="card-body">
          <h3 class="material-title"><a href="#/material/${mat.id}">${escapeHtml(mat.title)}</a></h3>
          <div class="material-subject">${escapeHtml(subj.name)} • ${dept.code}</div>
        </div>
      </div>
      <div>
        <div style="display:flex;gap:0.35rem;margin:0.75rem 0;padding:0.4rem;background:var(--color-paper);border-radius:var(--radius-xs);border:1px solid var(--color-border-subtle);">
          <a href="#/ai/${mat.id}" class="btn btn-ghost btn-sm" style="flex:1;padding:0.25rem;font-size:0.75rem;justify-content:center;">🤖 Ask AI</a>
          <a href="#/quiz/${mat.id}" class="btn btn-ghost btn-sm" style="flex:1;padding:0.25rem;font-size:0.75rem;justify-content:center;">🎯 Quiz</a>
          <a href="#/view/${mat.id}" class="btn btn-ghost btn-sm" style="flex:1;padding:0.25rem;font-size:0.75rem;justify-content:center;">📖 Study</a>
        </div>
        <div class="material-footer">
          <span>⭐ ${mat.avg_rating.toFixed(1)}</span>
          <span>📥 ${mat.download_count} downloads</span>
        </div>
      </div>
    </div>
  `;
}

function renderDashboard() {
  if (!state.user) { window.location.hash = '#/login'; return ''; }
  const approvedMats = state.materials.filter(m => m.status === 'approved');
  const pendingMats = state.materials.filter(m => m.status === 'pending');
  const totalQuizzes = state.quizAttempts.length;
  const avgQuiz = totalQuizzes ? (state.quizAttempts.reduce((a, b) => a + b.pct, 0) / totalQuizzes).toFixed(1) : '0.0';
  const favMats = approvedMats.filter(m => state.favourites.includes(m.id));

  return `
    <div class="container py-4">
      <div class="dashboard-hero animate-in mb-6">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:1rem;">
          <div>
            <h1>Welcome back, ${escapeHtml(state.user.name)}</h1>
            <p>${escapeHtml(state.user.department)} • ${escapeHtml(state.user.role)} (Roll No: ${escapeHtml(state.user.register_number)})</p>
          </div>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            ${['admin', 'teacher'].includes(state.user.role) ? `<a href="#/admin" class="btn btn-secondary btn-sm">⚡ Review Queue (${pendingMats.length})</a>` : ''}
            <a href="#/coverage" class="btn btn-secondary btn-sm">📊 Resource Gap Detector</a>
            <a href="#/pyq" class="btn btn-secondary btn-sm">📑 Question Paper Intelligence</a>
            <a href="#/upload" class="btn btn-primary btn-sm btn-magnetic">📤 Upload Material</a>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 animate-in">
        <div class="stat-metric-card" style="border-left:4px solid var(--color-focus);">
          <div class="stat-label">Practice Quizzes Completed</div>
          <div class="stat-value" style="color:var(--color-focus);">${totalQuizzes}</div>
          <div style="font-size:0.775rem;color:var(--color-graphite);margin-top:0.25rem;"><a href="#/quiz-history">View Scorecards →</a></div>
        </div>
        <div class="stat-metric-card" style="border-left:4px solid var(--color-success);">
          <div class="stat-label">Average Quiz Accuracy</div>
          <div class="stat-value" style="color:var(--color-success);">${avgQuiz}%</div>
          <div style="font-size:0.775rem;color:var(--color-graphite);margin-top:0.25rem;">Adaptive AI evaluation</div>
        </div>
        <div class="stat-metric-card" style="border-left:4px solid var(--color-highlight);">
          <div class="stat-label">Exam Question Papers</div>
          <div class="stat-value" style="color:#B45309;">${state.pyqs.length}</div>
          <div style="font-size:0.775rem;color:var(--color-graphite);margin-top:0.25rem;"><a href="#/pyq">Analyze PYQ Trends →</a></div>
        </div>
        <div class="stat-metric-card" style="border-left:4px solid var(--color-ink);">
          <div class="stat-label">Curriculum Study Materials</div>
          <div class="stat-value">${approvedMats.length} Available</div>
          <div style="font-size:0.775rem;color:var(--color-graphite);margin-top:0.25rem;"><a href="#/browse">Browse Syllabus →</a></div>
        </div>
      </div>

      <section class="dashboard-section animate-in">
        <div class="section-title-wrap">
          <h2 class="section-title">Verified Curriculum Materials</h2>
          <a href="#/browse" class="section-action-link">Browse all departments</a>
        </div>
        <div class="grid-4">${approvedMats.map(renderMaterialCard).join('')}</div>
      </section>

      <section class="dashboard-section animate-in">
        <div class="section-title-wrap">
          <h2 class="section-title">Bookmarked for Revision</h2>
        </div>
        <div class="grid-4">${favMats.length ? favMats.map(renderMaterialCard).join('') : '<div class="empty-state-box"><h3>No bookmarks yet</h3><p>Click the heart icon on any material to bookmark it.</p></div>'}</div>
      </section>
    </div>
  `;
}

function renderBrowse(params) {
  const deptId = params[0] ? Number(params[0]) : null;
  const sem = params[1] ? Number(params[1]) : null;
  const subjId = params[2] ? Number(params[2]) : null;

  if (subjId) {
    const subj = getSubject(subjId);
    const mats = state.materials.filter(m => m.subject_id === subjId && m.status === 'approved');
    return `
      <div class="container py-4">
        <nav class="breadcrumb animate-in"><a href="#/browse">Departments</a> <span class="breadcrumb-separator">/</span> <a href="#/browse/${deptId}">${getDept(deptId).code}</a> <span class="breadcrumb-separator">/</span> <span class="breadcrumb-current">${escapeHtml(subj.name)}</span></nav>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;" class="mb-6">
          <h1 class="hero-title" style="font-size:2rem;margin:0;">${escapeHtml(subj.name)}</h1>
          <div style="display:flex;gap:0.5rem;">
            <a href="#/pyq/${subj.id}" class="btn btn-secondary btn-sm">📑 PYQ Analytics</a>
            <a href="#/doubts/${subj.id}" class="btn btn-secondary btn-sm">💡 Subject Doubts</a>
          </div>
        </div>
        <div class="grid-4">${mats.length ? mats.map(renderMaterialCard).join('') : '<div class="empty-state-box"><h3>No materials in this subject yet</h3><a href="#/upload" class="btn btn-primary mt-3">+ Upload First Material</a></div>'}</div>
      </div>
    `;
  }
  if (deptId && sem) {
    const subjs = SUBJECTS.filter(s => s.department_id === deptId && s.semester === sem);
    return `
      <div class="container py-4">
        <nav class="breadcrumb animate-in"><a href="#/browse">Departments</a> <span class="breadcrumb-separator">/</span> <a href="#/browse/${deptId}">${getDept(deptId).code}</a> <span class="breadcrumb-separator">/</span> <span class="breadcrumb-current">Semester ${sem}</span></nav>
        <h1 class="hero-title mb-6" style="font-size:2rem;">${getDept(deptId).name} — Semester ${sem}</h1>
        <div class="grid-3">${subjs.length ? subjs.map(s => `
          <a href="#/browse/${deptId}/${sem}/${s.id}" class="dept-card">
            <span class="dept-code-pill">SEM ${s.semester}</span>
            <div class="dept-name">${escapeHtml(s.name)}</div>
          </a>
        `).join('') : '<div class="empty-state-box"><h3>No subjects seeded for this semester</h3><a href="#/browse/' + deptId + '" class="btn btn-secondary mt-3">Choose Another Semester</a></div>'}</div>
      </div>
    `;
  }
  if (deptId) {
    const dept = getDept(deptId);
    return `
      <div class="container py-4">
        <nav class="breadcrumb animate-in"><a href="#/browse">Departments</a> <span class="breadcrumb-separator">/</span> <span class="breadcrumb-current">${dept.code}</span></nav>
        <h1 class="hero-title mb-6" style="font-size:2rem;">${escapeHtml(dept.name)}</h1>
        <div class="semester-btn-grid">${[1,2,3,4,5,6,7,8].map(s => `
          <a href="#/browse/${deptId}/${s}" class="semester-card"><div class="semester-number">${s}</div><div style="font-weight:600;color:var(--color-graphite);">Semester ${s}</div></a>
        `).join('')}</div>
      </div>
    `;
  }
  return `
    <div class="container py-4">
      <h1 class="hero-title mb-6" style="font-size:2.25rem;">Browse Academic Curricula</h1>
      <div class="grid-3">${DEPARTMENTS.map(d => `
        <a href="#/browse/${d.id}" class="dept-card animate-in"><span class="dept-code-pill">${d.code}</span><div class="dept-name">${escapeHtml(d.name)}</div></a>
      `).join('')}</div>
    </div>
  `;
}

function renderMaterialDetail(id) {
  const mat = getMaterial(id);
  const subj = getSubject(mat.subject_id);
  const dept = getDept(subj.department_id);
  const isFav = state.favourites.includes(mat.id);
  const matRatings = state.ratings[mat.id] || [];
  const isStaff = state.user && ['admin', 'teacher'].includes(state.user.role);

  return `
    <div class="container py-4">
      <nav class="breadcrumb animate-in">
        <a href="#/dashboard">Dashboard</a> <span class="breadcrumb-separator">/</span>
        <a href="#/browse/${dept.id}">${dept.code}</a> <span class="breadcrumb-separator">/</span>
        <span class="breadcrumb-current">${escapeHtml(mat.title)}</span>
      </nav>
      <div class="detail-grid">
        <div class="detail-main-card animate-in">
          <div class="detail-header-row">
            <div>
              <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.75rem;">
                <span class="badge badge-${mat.file_type}">${mat.file_type.toUpperCase()}</span>
                ${mat.unit ? `<span class="unit-tag">Unit ${mat.unit}</span>` : ''}
                <a href="#/trust/${mat.id}" class="badge" style="background:rgba(232,168,56,0.15);color:#B45309;font-weight:700;text-decoration:none;">🛡️ Trust Score: ${mat.trust.overall}/100</a>
                ${mat.is_verified ? `<span class="badge badge-approved" style="background:var(--color-success);color:white;">✓ Faculty Verified</span>` : ''}
              </div>
              <h1 style="font-size:2rem;line-height:1.25;margin-bottom:0.35rem;">${escapeHtml(mat.title)}</h1>
              <div style="font-size:1rem;color:var(--color-focus);font-weight:600;">${escapeHtml(subj.name)} (${dept.code})</div>
            </div>
            <button id="spa-fav-btn" class="favourite-btn ${isFav ? 'is-active' : ''}" title="Toggle Bookmark">
              <span style="font-size:1.25rem;">${isFav ? '❤️' : '🤍'}</span>
            </button>
          </div>
          <div class="detail-meta-pills">
            <div>👤 Contributor: <strong>${escapeHtml(mat.uploader_name)}</strong> (${mat.uploader_role})</div>
            <div>📅 Uploaded: <strong>${mat.upload_date}</strong></div>
            <div>💾 Size: <strong>${mat.file_size_mb} MB</strong></div>
            <div>📥 Downloads: <strong id="spa-dl-count">${mat.download_count}</strong></div>
          </div>

          <div style="background:var(--color-paper);border:1px solid var(--color-border);border-radius:var(--radius-md);padding:1.25rem;margin:1.5rem 0;">
            <div style="font-size:0.825rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--color-ink);margin-bottom:0.75rem;">🚀 StudyShare 2.0 AI Learning Tools</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:0.65rem;">
              <a href="#/view/${mat.id}" class="btn btn-primary" style="justify-content:center;font-size:0.85rem;">📖 Study Desk</a>
              <a href="#/ai/${mat.id}" class="btn btn-secondary" style="justify-content:center;font-size:0.85rem;">🤖 Ask AI</a>
              <a href="#/quiz/${mat.id}" class="btn btn-secondary" style="justify-content:center;font-size:0.85rem;">🎯 Take Quiz</a>
              <a href="#/collaborate/${mat.id}" class="btn btn-secondary" style="justify-content:center;font-size:0.85rem;">💡 Margin Notes</a>
              <a href="#/ocr/${mat.id}" class="btn btn-ghost" style="justify-content:center;font-size:0.85rem;border:1px solid var(--color-border);">🔍 OCR Text</a>
            </div>
          </div>

          ${isStaff ? `
            <div style="background:rgba(37,99,235,0.05);border:1px dashed var(--color-focus);border-radius:var(--radius-sm);padding:1rem;margin-bottom:1.5rem;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;">
              <div><strong style="font-size:0.9rem;">Faculty Verification Protocol:</strong><div style="font-size:0.8rem;color:var(--color-graphite);">Certify this material against RIT syllabus standards.</div></div>
              <button id="spa-verify-toggle-btn" class="btn btn-sm ${mat.is_verified ? 'btn-secondary' : 'btn-primary'}">${mat.is_verified ? 'Revoke Verification' : '✓ Certify as Verified'}</button>
            </div>
          ` : ''}

          <div class="detail-description mb-6">
            <h3 style="font-size:1.15rem;font-weight:700;margin-bottom:0.5rem;">Curriculum &amp; Topic Coverage</h3>
            <p>${escapeHtml(mat.description)}</p>
          </div>
          <div class="detail-actions">
            <button id="spa-download-btn" class="btn btn-primary btn-lg btn-magnetic">📥 Download ${mat.file_type.toUpperCase()} Study Notes</button>
            <a href="#/browse/${dept.id}/${subj.semester}/${subj.id}" class="btn btn-secondary btn-lg">More ${escapeHtml(subj.name)} Notes</a>
          </div>
        </div>

        <div class="reviews-sidebar-card animate-in">
          <h3 style="font-size:1.25rem;font-weight:700;margin-bottom:1rem;">Academic Feedback</h3>
          <div class="rating-score-display">
            <div class="rating-score-number">${mat.avg_rating.toFixed(1)}</div>
            <div>
              <div style="color:var(--color-highlight);font-size:1.2rem;">★★★★★</div>
              <div style="font-size:0.825rem;color:var(--color-graphite);">Based on ${matRatings.length || 1} peer reviews</div>
            </div>
          </div>
          <form id="spa-rate-form" style="background:var(--color-paper);padding:1rem;border-radius:var(--radius-sm);margin-bottom:1.5rem;">
            <div class="form-group mb-2">
              <label class="form-label" style="font-size:0.8rem;">Your Rating</label>
              <select id="spa-rate-score" class="form-select" style="padding:0.45rem;">
                <option value="5">⭐⭐⭐⭐⭐ 5 - Highly Recommended</option>
                <option value="4">⭐⭐⭐⭐ 4 - Good Quality</option>
                <option value="3">⭐⭐⭐ 3 - Satisfactory</option>
                <option value="2">⭐⭐ 2 - Incomplete</option>
                <option value="1">⭐ 1 - Not Useful</option>
              </select>
            </div>
            <div class="form-group mb-3">
              <textarea id="spa-rate-comment" class="form-textarea" rows="2" placeholder="Share helpful review comments..."></textarea>
            </div>
            <button type="submit" class="btn btn-sm btn-primary w-full">Submit Feedback</button>
          </form>
          <div style="display:flex;flex-direction:column;gap:0.75rem;">
            ${matRatings.map(r => `
              <div class="review-item">
                <div style="display:flex;justify-content:space-between;font-size:0.85rem;font-weight:600;">
                  <span>${escapeHtml(r.user)}</span><span style="color:var(--color-highlight);">${'★'.repeat(r.score)}</span>
                </div>
                ${r.comment ? `<p style="font-size:0.825rem;color:var(--color-graphite);margin-top:0.2rem;">${escapeHtml(r.comment)}</p>` : ''}
                <small style="font-size:0.725rem;color:var(--color-graphite-light);">${escapeHtml(r.date)}</small>
              </div>
            `).join('') || '<p style="font-size:0.85rem;color:var(--color-graphite);">No peer reviews yet.</p>'}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderStudyDesk(id) {
  const mat = getMaterial(id);
  const subj = getSubject(mat.subject_id);
  const history = state.chats[mat.id] || [];
  return `
    <div class="container py-3">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;flex-wrap:wrap;gap:0.75rem;">
        <div style="display:flex;align-items:center;gap:0.75rem;">
          <a href="#/material/${mat.id}" class="btn btn-secondary btn-sm">← Back to Details</a>
          <div>
            <h1 style="font-size:1.25rem;font-weight:700;margin:0;">${escapeHtml(mat.title)}</h1>
            <div style="font-size:0.8rem;color:var(--color-graphite);">${escapeHtml(subj.name)} • Unit ${mat.unit || 1}</div>
          </div>
        </div>
        <div style="display:flex;gap:0.5rem;">
          <a href="#/quiz/${mat.id}" class="btn btn-sm btn-secondary">🎯 Generate Quiz</a>
          <button id="spa-desk-dl" class="btn btn-sm btn-primary">📥 Download</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 390px;gap:1.25rem;min-height:560px;">
        <div class="card glass-panel p-6" style="border-radius:var(--radius-lg);overflow-y:auto;max-height:74vh;">
          <div style="border-bottom:1px solid var(--color-border);padding-bottom:0.75rem;margin-bottom:1.25rem;display:flex;justify-content:space-between;">
            <strong>📖 Interactive Document Reader</strong>
            <span class="badge badge-${mat.file_type}">${mat.file_type.toUpperCase()}</span>
          </div>
          ${mat.chunks.map(c => `
            <div style="margin-bottom:1.5rem;padding:1.25rem;background:var(--color-paper);border-radius:var(--radius-md);border-left:4px solid var(--color-ink);">
              <div style="font-size:0.75rem;font-weight:700;color:var(--color-focus);text-transform:uppercase;margin-bottom:0.5rem;">Page ${c.page}</div>
              <p style="font-size:0.95rem;line-height:1.7;color:var(--color-ink);">${escapeHtml(c.text)}</p>
            </div>
          `).join('')}
        </div>

        <div class="card glass-panel" style="border-radius:var(--radius-lg);display:flex;flex-direction:column;max-height:74vh;padding:0;overflow:hidden;">
          <div style="display:flex;border-bottom:1px solid var(--color-border);background:var(--color-paper);">
            <button type="button" id="desk-tab-ai" style="flex:1;padding:0.75rem;border:none;background:none;font-weight:700;cursor:pointer;border-bottom:2px solid var(--color-focus);">🤖 AI Assistant</button>
            <button type="button" id="desk-tab-notes" style="flex:1;padding:0.75rem;border:none;background:none;font-weight:600;color:var(--color-graphite);cursor:pointer;">💡 Margin Note</button>
          </div>
          <div id="desk-pane-ai" style="flex:1;display:flex;flex-direction:column;overflow:hidden;">
            <div id="spa-chat-stream" style="flex:1;overflow-y:auto;padding:1rem;display:flex;flex-direction:column;gap:0.85rem;">
              <div style="background:var(--color-paper);border-left:3px solid var(--color-focus);padding:0.8rem;border-radius:var(--radius-sm);font-size:0.85rem;">
                <strong>StudyShare AI:</strong> Ask any question about this material. Citations included.
              </div>
              ${history.map(m => m.role === 'user'
                ? `<div style="background:var(--color-focus);color:white;padding:0.65rem 0.9rem;border-radius:var(--radius-sm);font-size:0.85rem;align-self:flex-end;max-width:85%;">${escapeHtml(m.content)}</div>`
                : `<div style="background:var(--color-paper);border-left:3px solid var(--color-success);padding:0.8rem;border-radius:var(--radius-sm);font-size:0.85rem;"><div style="white-space:pre-wrap;">${escapeHtml(m.content)}</div></div>`
              ).join('')}
            </div>
            <form id="spa-chat-form" style="padding:0.75rem;border-top:1px solid var(--color-border);display:flex;gap:0.5rem;">
              <input type="text" id="spa-chat-input" class="form-input" placeholder="Ask about this document..." required style="padding:0.5rem 0.75rem;font-size:0.85rem;">
              <button type="submit" class="btn btn-primary btn-sm">Send</button>
            </form>
          </div>
          <div id="desk-pane-notes" style="display:none;padding:1rem;overflow-y:auto;">
            <form id="spa-desk-note-form">
              <div class="form-group mb-3"><label class="form-label">Page</label><input type="number" id="spa-dn-page" class="form-input" value="1" min="1"></div>
              <div class="form-group mb-3"><label class="form-label">Margin Note</label><textarea id="spa-dn-content" class="form-textarea" rows="4" required placeholder="Write note for classmates..."></textarea></div>
              <button type="submit" class="btn btn-primary btn-sm w-full">Save Margin Note</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderOCRView(id) {
  const mat = getMaterial(id);
  const defaultText = mat.chunks.map(c => `--- Page ${c.page} ---\n${c.text}`).join('\n\n');
  const ocrText = state.ocrTexts[mat.id] || defaultText;
  return `
    <div class="container py-4">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.25rem;flex-wrap:wrap;gap:1rem;">
        <div>
          <span class="badge badge-doc">Module F • OCR Transcription</span>
          <h1 class="hero-title" style="font-size:1.85rem;margin-top:0.25rem;">${escapeHtml(mat.title)}</h1>
        </div>
        <a href="#/material/${mat.id}" class="btn btn-secondary btn-sm">← Material Details</a>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="card glass-panel p-5" style="border-radius:var(--radius-lg);">
          <h3 class="mb-3">Original Source Excerpts</h3>
          ${mat.chunks.map(c => `<div style="padding:0.85rem;background:var(--color-paper);border-radius:var(--radius-sm);margin-bottom:0.75rem;font-size:0.85rem;"><strong>Page ${c.page}:</strong> ${escapeHtml(c.text)}</div>`).join('')}
        </div>
        <div class="card glass-panel p-5" style="border-radius:var(--radius-lg);">
          <h3 class="mb-3">Searchable OCR Text (Editable Transcription)</h3>
          <form id="spa-ocr-form">
            <textarea id="spa-ocr-text" class="form-textarea mb-3" rows="12" style="font-family:monospace;font-size:0.85rem;">${escapeHtml(ocrText)}</textarea>
            <button type="submit" class="btn btn-primary btn-sm">Save Verified Transcription</button>
          </form>
        </div>
      </div>
    </div>
  `;
}

function renderAIAssistant(id) {
  const mat = getMaterial(id);
  const history = state.chats[mat.id] || [];
  return `
    <div class="container py-4">
      <div style="display:grid;grid-template-columns:300px 1fr;gap:1.5rem;align-items:start;">
        <aside class="card glass-panel p-5 animate-in" style="border-radius:var(--radius-lg);position:sticky;top:5.5rem;">
          <a href="#/material/${mat.id}" class="btn btn-secondary btn-sm mb-4">← Material Details</a>
          <div class="mb-3"><span class="badge badge-${mat.file_type}">${mat.file_type.toUpperCase()}</span></div>
          <h2 style="font-size:1.15rem;font-weight:700;margin-bottom:0.35rem;">${escapeHtml(mat.title)}</h2>
          <div style="font-size:0.85rem;color:var(--color-focus);font-weight:600;margin-bottom:1rem;">${escapeHtml(getSubject(mat.subject_id).name)}</div>
          <div style="font-size:0.8rem;color:var(--color-graphite);padding:0.75rem;background:var(--color-paper);border-radius:var(--radius-sm);margin-bottom:1rem;">
            <strong>Academic RAG Active:</strong> Ask about <em>Linked List</em>, <em>AVL Tree</em>, <em>BFS</em>, <em>Dijkstra</em>, <em>Normalization</em>, or <em>Backpropagation</em>.
          </div>
          <button id="spa-clear-chat" class="btn btn-ghost btn-sm text-error w-full">Clear Chat History</button>
        </aside>
        <main class="card glass-panel animate-in" style="border-radius:var(--radius-lg);padding:0;display:flex;flex-direction:column;height:72vh;min-height:520px;overflow:hidden;">
          <div style="padding:1rem 1.5rem;border-bottom:1px solid var(--color-border);background:var(--color-paper);display:flex;justify-content:space-between;align-items:center;">
            <div><h3 style="font-size:1.05rem;font-weight:700;margin:0;">🤖 AI Document Assistant</h3><div style="font-size:0.775rem;color:var(--color-graphite);">Grounded in ${mat.chunks.length} verified document excerpts</div></div>
            <span class="badge" style="background:rgba(30,126,78,0.1);color:var(--color-success);font-weight:600;">● Verified RAG</span>
          </div>
          <div id="spa-chat-stream" style="flex:1;overflow-y:auto;padding:1.5rem;display:flex;flex-direction:column;gap:1.25rem;">
            <div style="background:var(--color-paper);border-left:3px solid var(--color-focus);padding:1rem;border-radius:var(--radius-sm);font-size:0.9rem;">
              <strong>Welcome to your AI Document Tutor.</strong> Ask any question about <em>${escapeHtml(mat.title)}</em>.
            </div>
            ${history.map(m => m.role === 'user'
              ? `<div style="background:var(--color-focus);color:white;padding:0.85rem 1.15rem;border-radius:var(--radius-md);font-size:0.9rem;align-self:flex-end;max-width:80%;">${escapeHtml(m.content)}</div>`
              : `<div style="background:var(--color-paper-elevated);border:1px solid var(--color-border);border-left:3px solid var(--color-success);padding:1rem 1.25rem;border-radius:var(--radius-md);font-size:0.9rem;align-self:flex-start;max-width:90%;"><div style="white-space:pre-wrap;">${escapeHtml(m.content)}</div>${m.citations?.length ? `<div style="margin-top:0.65rem;padding-top:0.5rem;border-top:1px dashed var(--color-border);font-size:0.775rem;color:var(--color-graphite);"><strong>Citations:</strong><br>${m.citations.map(c => `• Page ${c.page}: "${escapeHtml(c.snippet)}"`).join('<br>')}</div>` : ''}</div>`
            ).join('')}
          </div>
          <form id="spa-chat-form" style="padding:1rem;border-top:1px solid var(--color-border);background:var(--color-paper);display:flex;gap:0.75rem;">
            <input type="text" id="spa-chat-input" class="form-input" placeholder="Ask a question about this study material..." required autocomplete="off" style="border-radius:var(--radius-full);">
            <button type="submit" class="btn btn-primary btn-magnetic" style="border-radius:var(--radius-full);flex-shrink:0;">Ask Document</button>
          </form>
        </main>
      </div>
    </div>
  `;
}

function renderQuizSetup(id) {
  const mat = getMaterial(id);
  return `
    <div class="container py-5">
      <div style="max-width:640px;margin:0 auto;">
        <div class="text-center mb-6 animate-in">
          <span class="badge badge-pdf mb-3">🎯 AI Learning Assessment</span>
          <h1 class="hero-title" style="font-size:2.25rem;">Generate Practice Quiz</h1>
          <p style="color:var(--color-graphite);">Synthesize questions strictly from <strong>${escapeHtml(mat.title)}</strong></p>
        </div>
        <div class="card glass-panel p-6 animate-in" style="border-radius:var(--radius-xl);">
          <form id="spa-quiz-setup-form">
            <div class="form-group mb-4">
              <label class="form-label">Number of Questions</label>
              <select id="spa-quiz-count" class="form-select"><option value="3" selected>3 Questions</option><option value="5">5 Questions</option></select>
            </div>
            <div class="form-group mb-6">
              <label class="form-label">Target Difficulty</label>
              <select id="spa-quiz-diff" class="form-select"><option value="easy">Easy</option><option value="medium" selected>Medium</option><option value="hard">Hard</option></select>
            </div>
            <button type="submit" class="btn btn-primary btn-lg btn-magnetic w-full">⚡ Start Practice Quiz</button>
          </form>
        </div>
      </div>
    </div>
  `;
}

function renderQuizTake() {
  const qz = state.activeQuiz;
  if (!qz) { window.location.hash = '#/dashboard'; return ''; }
  const q = qz.questions[qz.idx];
  const pct = ((qz.idx + 1) / qz.questions.length) * 100;
  return `
    <div class="container py-4"><div style="max-width:720px;margin:0 auto;">
      <div style="display:flex;justify-content:space-between;margin-bottom:1rem;">
        <span class="badge badge-pdf">${qz.difficulty.toUpperCase()} • ${q.type}</span>
        <strong>Question ${qz.idx + 1} of ${qz.questions.length}</strong>
      </div>
      <div style="width:100%;height:6px;background:var(--color-border);border-radius:9999px;margin-bottom:2rem;overflow:hidden;">
        <div style="width:${pct}%;height:100%;background:var(--color-focus);"></div>
      </div>
      <div class="card glass-panel p-6 animate-in" style="border-radius:var(--radius-xl);">
        <h2 style="font-size:1.2rem;margin-bottom:1.5rem;">${escapeHtml(q.text)}</h2>
        <div style="display:flex;flex-direction:column;gap:0.75rem;margin-bottom:2rem;">
          ${q.options.map(opt => `
            <label style="display:flex;align-items:center;gap:0.85rem;padding:0.9rem;background:${qz.answers[qz.idx] === opt ? 'rgba(37,99,235,0.08)' : 'var(--color-paper)'};border:1px solid ${qz.answers[qz.idx] === opt ? 'var(--color-focus)' : 'var(--color-border)'};border-radius:var(--radius-md);cursor:pointer;">
              <input type="radio" name="spa_q_opt" value="${escapeHtml(opt)}" ${qz.answers[qz.idx] === opt ? 'checked' : ''} style="accent-color:var(--color-focus);">
              <span>${escapeHtml(opt)}</span>
            </label>
          `).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;">
          <button type="button" id="spa-q-prev" class="btn btn-secondary" ${qz.idx === 0 ? 'disabled' : ''}>← Previous</button>
          ${qz.idx === qz.questions.length - 1
            ? `<button type="button" id="spa-q-submit" class="btn btn-primary btn-magnetic">Submit Quiz</button>`
            : `<button type="button" id="spa-q-next" class="btn btn-primary">Next →</button>`}
        </div>
      </div>
    </div></div>
  `;
}

function renderQuizResults() {
  const r = state.lastQuizResult;
  if (!r) { window.location.hash = '#/quiz-history'; return ''; }
  return `
    <div class="container py-4"><div style="max-width:760px;margin:0 auto;">
      <div class="card glass-panel p-6 text-center mb-6" style="border-radius:var(--radius-xl);">
        <span class="badge badge-pdf mb-2">Quiz Completed</span>
        <h1 style="font-size:2rem;margin-bottom:0.5rem;">${escapeHtml(r.title)}</h1>
        <div style="font-size:3.5rem;font-weight:800;color:${r.pct >= 70 ? 'var(--color-success)' : '#B45309'};margin:1rem 0;">${r.score} / ${r.total} <span style="font-size:1.5rem;">(${r.pct}%)</span></div>
        <div style="display:flex;justify-content:center;gap:0.75rem;flex-wrap:wrap;">
          <a href="#/quiz/${r.materialId}" class="btn btn-primary">Retake Quiz</a>
          <a href="#/quiz-history" class="btn btn-secondary">All Scorecards</a>
          <a href="#/material/${r.materialId}" class="btn btn-ghost" style="border:1px solid var(--color-border);">Back to Material</a>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:1rem;">
        ${r.details.map((d, i) => `
          <div class="card glass-panel p-5" style="border-radius:var(--radius-lg);border-left:4px solid ${d.isCorrect ? 'var(--color-success)' : 'var(--color-error)'};">
            <div style="display:flex;justify-content:space-between;margin-bottom:0.4rem;">
              <strong style="font-size:0.8rem;">Question ${i + 1}</strong>
              <span class="badge" style="background:${d.isCorrect ? 'rgba(30,126,78,0.15)' : 'rgba(220,38,38,0.15)'};color:${d.isCorrect ? 'var(--color-success)' : 'var(--color-error)'};">${d.isCorrect ? '✓ Correct' : '✗ Incorrect'}</span>
            </div>
            <p style="font-weight:600;margin-bottom:0.5rem;">${escapeHtml(d.question)}</p>
            <div style="font-size:0.85rem;">Your answer: <strong>${escapeHtml(d.userAnswer || 'Not answered')}</strong></div>
            ${!d.isCorrect ? `<div style="font-size:0.85rem;color:var(--color-success);margin-top:0.25rem;">Correct answer: <strong>${escapeHtml(d.correctAnswer)}</strong></div>` : ''}
            <div style="margin-top:0.5rem;padding:0.65rem;background:var(--color-paper);border-radius:var(--radius-sm);font-size:0.8rem;"><strong>Explanation:</strong> ${escapeHtml(d.explanation)}</div>
          </div>
        `).join('')}
      </div>
    </div></div>
  `;
}

function renderQuizHistory() {
  const attempts = state.quizAttempts;
  const avg = attempts.length ? (attempts.reduce((a, b) => a + b.pct, 0) / attempts.length).toFixed(1) : '0.0';
  return `
    <div class="container py-4">
      <h1 class="hero-title mb-2" style="font-size:2.25rem;">Academic Quiz Performance</h1>
      <p class="mb-6" style="color:var(--color-graphite);">Total Attempts: <strong>${attempts.length}</strong> • Average Score: <strong>${avg}%</strong></p>
      <div class="card glass-panel p-6" style="border-radius:var(--radius-lg);">
        ${attempts.length ? attempts.map(a => `
          <div style="padding:1rem;border-bottom:1px solid var(--color-border-subtle);display:flex;justify-content:space-between;align-items:center;">
            <div><strong>${escapeHtml(a.title)}</strong><div style="font-size:0.8rem;color:var(--color-graphite);">${a.date} • ${a.difficulty.toUpperCase()}</div></div>
            <div style="font-weight:800;font-size:1.15rem;color:${a.pct >= 70 ? 'var(--color-success)' : '#B45309'};">${a.score}/${a.total} (${a.pct}%)</div>
          </div>
        `).join('') : '<div class="empty-state-box"><h3>No quiz attempts yet</h3><a href="#/quiz/1" class="btn btn-primary mt-3">Take Data Structures Quiz</a></div>'}
      </div>
    </div>
  `;
}

function renderPYQ(subjIdParam) {
  const subjId = subjIdParam ? Number(subjIdParam) : 1;
  const subj = getSubject(subjId);
  const papers = state.pyqs.filter(p => p.subject_id === subjId);
  const allQs = papers.flatMap(p => p.questions);
  const topicCounts = {};
  allQs.forEach(q => { topicCounts[q.topic] = (topicCounts[q.topic] || 0) + q.repetitions; });
  const sortedTopics = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]);
  const maxC = sortedTopics[0]?.[1] || 1;

  return `
    <div class="container py-4">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;" class="mb-6">
        <div>
          <h1 class="hero-title mb-1" style="font-size:2.25rem;">Question Paper Intelligence</h1>
          <p style="color:var(--color-graphite);margin:0;">${escapeHtml(subj.name)} (${papers.length} papers, ${allQs.length} extracted questions)</p>
        </div>
        <select id="spa-pyq-subj-select" class="form-select" style="max-width:280px;">
          ${SUBJECTS.map(s => `<option value="${s.id}" ${s.id === subjId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
        </select>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div class="card glass-panel p-6" style="border-radius:var(--radius-lg);">
          <h3 class="mb-4">📈 Historical Topic Frequency</h3>
          ${sortedTopics.length ? sortedTopics.map(([topic, count]) => `
            <div class="mb-3">
              <div style="display:flex;justify-content:space-between;font-size:0.85rem;font-weight:600;margin-bottom:0.25rem;">
                <span>${escapeHtml(topic)}</span><span style="color:var(--color-focus);">${count} appearances</span>
              </div>
              <div style="width:100%;height:8px;background:var(--color-paper);border-radius:9999px;overflow:hidden;">
                <div style="width:${(count / maxC) * 100}%;height:100%;background:var(--color-focus);"></div>
              </div>
            </div>
          `).join('') : '<p style="color:var(--color-graphite);">No question papers uploaded for this subject yet.</p>'}
        </div>
        <div class="card glass-panel p-6" style="border-radius:var(--radius-lg);">
          <h3 class="mb-4">🔁 High-Yield Repeated Questions</h3>
          ${allQs.length ? allQs.slice(0, 4).map(q => `
            <div style="padding:0.85rem;background:var(--color-paper);border-radius:var(--radius-sm);border-left:3px solid var(--color-focus);margin-bottom:0.75rem;">
              <div style="font-weight:600;font-size:0.9rem;">${escapeHtml(q.text)}</div>
              <div style="font-size:0.75rem;color:var(--color-graphite);margin-top:0.25rem;">Unit ${q.unit} • ${escapeHtml(q.topic)} • Appeared ${q.repetitions}x</div>
            </div>
          `).join('') : '<p style="color:var(--color-graphite);">No extracted questions yet.</p>'}
        </div>
      </div>
    </div>
  `;
}

function renderCoverage(queryStr = '') {
  const params = new URLSearchParams(queryStr);
  const deptFilter = params.get('dept') || '';
  const semFilter = params.get('sem') || '';
  const filteredSubjs = SUBJECTS.filter(s =>
    (!deptFilter || s.department_id === Number(deptFilter)) &&
    (!semFilter || s.semester === Number(semFilter))
  );

  return `
    <div class="container py-4">
      <h1 class="hero-title mb-2" style="font-size:2.25rem;">Academic Resource Gap Detector</h1>
      <p class="mb-4" style="color:var(--color-graphite);">Transparent audit evaluating Notes (40%), PYQ Papers (30%), and Faculty Verification (30%) per unit.</p>
      <div class="card glass-panel p-4 mb-6" style="display:flex;gap:1rem;flex-wrap:wrap;align-items:center;">
        <strong>Filter:</strong>
        <select id="spa-cov-dept" class="form-select" style="max-width:240px;">
          <option value="">All Departments</option>
          ${DEPARTMENTS.map(d => `<option value="${d.id}" ${deptFilter == d.id ? 'selected' : ''}>${escapeHtml(d.name)} (${d.code})</option>`).join('')}
        </select>
        <select id="spa-cov-sem" class="form-select" style="max-width:160px;">
          <option value="">All Semesters</option>
          ${[1,2,3,4,5,6,7,8].map(s => `<option value="${s}" ${semFilter == s ? 'selected' : ''}>Semester ${s}</option>`).join('')}
        </select>
      </div>
      <div style="display:flex;flex-direction:column;gap:1.5rem;">
        ${filteredSubjs.map(subj => {
          const units = [1, 2, 3, 4, 5].map(u => {
            const notes = state.materials.filter(m => m.subject_id === subj.id && m.unit === u && m.status === 'approved').length;
            const pyqs = state.pyqs.filter(p => p.subject_id === subj.id && p.questions.some(q => q.unit === u)).length;
            const verified = state.materials.filter(m => m.subject_id === subj.id && m.unit === u && m.is_verified).length;
            const pct = Math.min(100, Math.round(Math.min(1, notes / 2) * 40 + Math.min(1, pyqs) * 30 + Math.min(1, verified) * 30));
            return { u, notes, pyqs, verified, pct };
          });
          const avg = Math.round(units.reduce((a, b) => a + b.pct, 0) / 5);
          return `
            <div class="card glass-panel p-6" style="border-radius:var(--radius-lg);">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
                <div><span class="badge badge-doc">${getDept(subj.department_id).code} • Sem ${subj.semester}</span><h2 style="font-size:1.35rem;margin-top:0.25rem;">${escapeHtml(subj.name)}</h2></div>
                <div style="font-size:1.5rem;font-weight:800;color:${avg >= 70 ? 'var(--color-success)' : avg >= 40 ? '#B45309' : 'var(--color-error)'};">${avg}%</div>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:0.75rem;">
                ${units.map(x => `
                  <div style="background:var(--color-paper);border:1px solid var(--color-border);border-radius:var(--radius-md);padding:0.85rem;display:flex;flex-direction:column;justify-content:space-between;">
                    <div>
                      <div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:0.35rem;"><span>Unit ${x.u}</span><span>${x.pct}%</span></div>
                      <div style="width:100%;height:6px;background:var(--color-border-subtle);border-radius:9999px;margin-bottom:0.5rem;"><div style="width:${x.pct}%;height:100%;background:${x.pct >= 70 ? 'var(--color-success)' : x.pct >= 40 ? '#B45309' : 'var(--color-error)'};border-radius:9999px;"></div></div>
                      <div style="font-size:0.75rem;color:var(--color-graphite);margin-bottom:0.6rem;">Notes: ${x.notes} • PYQs: ${x.pyqs} • Verified: ${x.verified}</div>
                    </div>
                    <a href="#/upload" class="btn btn-ghost btn-sm" style="font-size:0.72rem;border:1px dashed var(--color-border);justify-content:center;">+ Add Unit ${x.u} Note</a>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderTrustAudit(id) {
  const mat = getMaterial(id);
  const t = mat.trust;
  return `
    <div class="container py-4"><div style="max-width:740px;margin:0 auto;">
      <a href="#/material/${mat.id}" class="btn btn-secondary btn-sm mb-4">← Back to Material</a>
      <div class="card glass-panel p-6 text-center mb-6" style="border-radius:var(--radius-xl);">
        <h1 style="font-size:2rem;margin-bottom:0.25rem;">Resource Trust Score</h1>
        <p style="color:var(--color-graphite);margin-bottom:1rem;">${escapeHtml(mat.title)}</p>
        <div style="font-size:3.5rem;font-weight:800;color:var(--color-success);">${t.overall} <span style="font-size:1.5rem;color:var(--color-graphite);">/ 100</span></div>
      </div>
      <div class="card glass-panel p-6" style="border-radius:var(--radius-lg);">
        ${[
          ['Faculty & Admin Verification', t.verification, 30],
          ['Digital Readability & OCR Clarity', t.readability, 20],
          ['Syllabus & Metadata Completeness', t.completeness, 20],
          ['Student Peer Ratings & Reviews', t.feedback, 20]
        ].map(([lbl, val, max]) => `
          <div class="mb-4">
            <div style="display:flex;justify-content:space-between;font-weight:600;font-size:0.9rem;margin-bottom:0.3rem;"><span>${lbl}</span><span>${val} / ${max} pts</span></div>
            <div style="width:100%;height:8px;background:var(--color-paper);border-radius:9999px;overflow:hidden;"><div style="width:${(val / max) * 100}%;height:100%;background:var(--color-focus);"></div></div>
          </div>
        `).join('')}
      </div>
    </div></div>
  `;
}

function renderCollaborative(id) {
  const mat = getMaterial(id);
  if (!state.marginNotes[mat.id]) {
    state.marginNotes[mat.id] = [
      { id: Date.now(), page: 1, author: 'Yokesh. P', content: 'Key concept summary: focus on time complexity and edge cases for exam derivations.', upvotes: 4 }
    ];
    saveState(STORAGE_KEYS.notes, state.marginNotes);
  }
  const notes = state.marginNotes[mat.id];
  return `
    <div class="container py-4">
      <div class="mb-4"><a href="#/material/${mat.id}" class="btn btn-secondary btn-sm">← Material Details</a></div>
      <h1 class="hero-title mb-2" style="font-size:2rem;">Collaborative Study Room</h1>
      <p class="mb-6" style="color:var(--color-graphite);">${escapeHtml(mat.title)}</p>
      <div style="display:grid;grid-template-columns:320px 1fr;gap:1.5rem;align-items:start;">
        <aside class="card glass-panel p-5" style="border-radius:var(--radius-lg);">
          <h3 class="mb-3">+ Add Margin Note</h3>
          <form id="spa-note-form">
            <div class="form-group mb-3"><label class="form-label">Page</label><input type="number" id="spa-note-page" class="form-input" value="1" min="1"></div>
            <div class="form-group mb-3"><label class="form-label">Note</label><textarea id="spa-note-content" class="form-textarea" rows="3" required placeholder="Add explanation or tip..."></textarea></div>
            <button type="submit" class="btn btn-primary w-full">Publish Margin Note</button>
          </form>
        </aside>
        <main style="display:flex;flex-direction:column;gap:1rem;">
          ${notes.map(n => `
            <div class="card glass-panel p-5" style="border-radius:var(--radius-lg);border-left:4px solid var(--color-focus);">
              <div style="font-size:0.8rem;font-weight:700;color:var(--color-focus);margin-bottom:0.35rem;">Page ${n.page} • ${escapeHtml(n.author)}</div>
              <p style="font-size:0.95rem;margin-bottom:0.5rem;">${escapeHtml(n.content)}</p>
              <button type="button" class="btn btn-ghost btn-sm spa-upvote-btn" data-id="${n.id}">👏 Helpful (${n.upvotes})</button>
            </div>
          `).join('')}
        </main>
      </div>
    </div>
  `;
}

function renderDoubts() {
  const isStaff = state.user && ['teacher', 'admin'].includes(state.user.role);
  return `
    <div class="container py-4">
      <h1 class="hero-title mb-2" style="font-size:2.25rem;">Semantic Doubt Clustering</h1>
      <p class="mb-6" style="color:var(--color-graphite);">Similar student questions grouped for unified faculty explanations.</p>
      <div class="card glass-panel p-5 mb-6" style="border-radius:var(--radius-lg);">
        <form id="spa-doubt-form" style="display:flex;gap:0.75rem;flex-wrap:wrap;">
          <input type="text" id="spa-doubt-input" class="form-input" style="flex:1;min-width:240px;" placeholder="Ask an academic doubt (e.g. How does AVL RL rotation work?)..." required>
          <button type="submit" class="btn btn-primary">Submit Doubt</button>
        </form>
      </div>
      <div style="display:flex;flex-direction:column;gap:1.25rem;">
        ${state.doubtClusters.map(c => `
          <div class="card glass-panel p-6" style="border-radius:var(--radius-lg);">
            <div style="display:flex;justify-content:space-between;margin-bottom:0.5rem;">
              <span class="badge badge-doc">Unit ${c.unit}</span>
              <span class="badge" style="background:rgba(37,99,235,0.1);color:var(--color-focus);">${c.doubt_count} similar inquiry(ies)</span>
            </div>
            <h3 style="font-size:1.25rem;margin-bottom:0.75rem;">${escapeHtml(c.topic_name)}</h3>
            ${c.questions.map(q => `<div style="background:var(--color-paper);padding:0.65rem 1rem;border-radius:var(--radius-sm);margin-bottom:0.5rem;font-size:0.875rem;">"${escapeHtml(q.text)}" — <strong>${escapeHtml(q.student)}</strong></div>`).join('')}
            ${c.teacher_response ? `<div style="background:rgba(30,126,78,0.08);border-left:4px solid var(--color-success);padding:0.85rem 1rem;border-radius:var(--radius-sm);margin-top:0.75rem;font-size:0.9rem;"><strong style="color:var(--color-success);">✓ Faculty (${escapeHtml(c.teacher_name)}):</strong> ${escapeHtml(c.teacher_response)}</div>`
              : (isStaff ? `
                <form class="spa-doubt-reply-form mt-3" data-cid="${c.id}" style="display:flex;gap:0.5rem;">
                  <input type="text" class="form-input" placeholder="Write verified faculty explanation..." required>
                  <button type="submit" class="btn btn-sm btn-primary">Publish Reply</button>
                </form>
              ` : `<div style="font-size:0.825rem;color:var(--color-graphite-light);font-style:italic;margin-top:0.5rem;">Pending faculty review.</div>`)}
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderConcepts() {
  return `
    <div class="container py-4">
      <div class="text-center mb-8">
        <span class="badge badge-pdf mb-2">🕸️ Module J • Cross-Curriculum Discovery</span>
        <h1 class="hero-title" style="font-size:2.25rem;">Cross-Document Concept Explorer</h1>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        ${CONCEPTS.map(c => `
          <div class="card glass-panel p-6" style="border-radius:var(--radius-xl);">
            <h2 style="font-size:1.3rem;margin-bottom:0.5rem;">${escapeHtml(c.name)}</h2>
            <p style="font-size:0.875rem;color:var(--color-graphite);margin-bottom:1rem;">${escapeHtml(c.description)}</p>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:1rem;">
              ${c.subjects.map(s => `<span class="badge badge-ppt">📘 ${escapeHtml(s)}</span>`).join('')}
            </div>
            <a href="#/search?q=${encodeURIComponent(c.name.split(' ')[0])}" class="btn btn-secondary btn-sm w-full" style="justify-content:center;">Search Related Materials →</a>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderSearch(queryPart = '') {
  const params = new URLSearchParams(queryPart);
  const queryStr = params.get('q') || '';
  const typeFilter = params.get('type') || '';
  const sortFilter = params.get('sort') || 'relevance';
  const q = queryStr.trim().toLowerCase();

  let filtered = state.materials.filter(m => {
    if (m.status !== 'approved') return false;
    if (typeFilter && m.file_type !== typeFilter) return false;
    if (!q) return true;
    return m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q) || getSubject(m.subject_id).name.toLowerCase().includes(q);
  });

  if (sortFilter === 'downloads') filtered.sort((a, b) => b.download_count - a.download_count);
  if (sortFilter === 'rating') filtered.sort((a, b) => b.avg_rating - a.avg_rating);

  return `
    <div class="container py-4">
      <div style="max-width:720px;margin:0 auto 2rem;">
        <form id="spa-page-search-form" class="search-hero-form">
          <span style="font-size:1.25rem;margin-left:1rem;">🔍</span>
          <input type="text" id="spa-page-search-input" class="search-hero-input" value="${escapeHtml(queryStr)}" placeholder="Search materials, subjects, or keywords...">
          <button type="submit" class="btn btn-primary" style="border-radius:var(--radius-full);margin:0.25rem;">Search</button>
        </form>
      </div>
      <div class="search-page-layout">
        <aside class="search-filter-sidebar">
          <h3 class="mb-4" style="font-size:1rem;">Refine Materials</h3>
          <div class="filter-group">
            <label class="filter-heading">Sort By</label>
            <select id="spa-search-sort" class="form-select" style="font-size:0.85rem;">
              <option value="relevance" ${sortFilter === 'relevance' ? 'selected' : ''}>Most Relevant</option>
              <option value="downloads" ${sortFilter === 'downloads' ? 'selected' : ''}>Most Downloaded</option>
              <option value="rating" ${sortFilter === 'rating' ? 'selected' : ''}>Highest Rated</option>
            </select>
          </div>
          <div class="filter-group">
            <label class="filter-heading">Document Type</label>
            <select id="spa-search-type" class="form-select" style="font-size:0.85rem;">
              <option value="">All Formats</option>
              <option value="pdf" ${typeFilter === 'pdf' ? 'selected' : ''}>PDF Notes</option>
              <option value="ppt" ${typeFilter === 'ppt' ? 'selected' : ''}>PowerPoint Slides</option>
              <option value="doc" ${typeFilter === 'doc' ? 'selected' : ''}>Word Documents</option>
            </select>
          </div>
          <a href="#/search" class="btn btn-ghost btn-sm w-full" style="justify-content:center;">Reset Filters</a>
        </aside>
        <main>
          <div class="mb-4" style="color:var(--color-graphite);">Found <strong>${filtered.length}</strong> materials</div>
          <div class="materials-masonry-grid">${filtered.length ? filtered.map(renderMaterialCard).join('') : '<div class="empty-state-box"><h3>No matching materials</h3></div>'}</div>
        </main>
      </div>
    </div>
  `;
}

function renderUpload() {
  if (!state.user) { window.location.hash = '#/login'; return ''; }
  return `
    <div class="container py-4"><div style="max-width:680px;margin:0 auto;">
      <div class="text-center mb-6">
        <h1 class="hero-title" style="font-size:2.25rem;">Share Study Material</h1>
        <p style="color:var(--color-graphite);">Contribute lecture notes, slides, or question banks to the RIT StudyShare network.</p>
      </div>
      <div class="card glass-panel p-6" style="border-radius:var(--radius-xl);">
        <form id="spa-upload-form">
          <div class="upload-dropzone mb-4" id="spa-dropzone">
            <input type="file" id="spa-file-input" style="display:none;" accept=".pdf,.ppt,.pptx,.doc,.docx,.txt">
            <div style="font-size:2rem;margin-bottom:0.5rem;">📁</div>
            <strong id="spa-file-label">Click or drag a document here (Optional in demo)</strong>
          </div>
          <div class="form-group mb-4"><label class="form-label">Material Title *</label><input type="text" id="spa-up-title" class="form-input" required placeholder="e.g. Unit 3 - Dynamic Programming Notes"></div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div class="form-group"><label class="form-label">Subject *</label><select id="spa-up-subj" class="form-select">${SUBJECTS.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label">Unit</label><select id="spa-up-unit" class="form-select">${[1,2,3,4,5].map(u => `<option value="${u}">Unit ${u}</option>`).join('')}</select></div>
          </div>
          <div class="form-group mb-4"><label class="form-label">File Type</label><select id="spa-up-type" class="form-select"><option value="pdf">PDF Document</option><option value="ppt">PowerPoint PPTX</option><option value="doc">Word DOCX</option></select></div>
          <div class="form-group mb-6"><label class="form-label">Topic Summary / Key Concepts *</label><textarea id="spa-up-desc" class="form-textarea" rows="3" required placeholder="Key concepts covered so AI Assistant & Quiz Generator can index them..."></textarea></div>
          <button type="submit" class="btn btn-primary btn-lg btn-magnetic w-full">📤 Publish to StudyShare</button>
        </form>
      </div>
    </div></div>
  `;
}

function renderProfile() {
  if (!state.user) { window.location.hash = '#/login'; return ''; }
  const mine = state.materials.filter(m => m.uploader_name === state.user.name);
  return `
    <div class="container py-4"><div style="max-width:840px;margin:0 auto;">
      <div class="card glass-panel p-6 mb-6" style="border-radius:var(--radius-xl);display:flex;align-items:center;gap:1.5rem;flex-wrap:wrap;">
        <div style="width:76px;height:76px;border-radius:50%;background:var(--color-focus);color:white;display:flex;align-items:center;justify-content:center;font-size:1.75rem;font-weight:800;">${escapeHtml(state.user.name.slice(0,2).toUpperCase())}</div>
        <div>
          <h1 style="font-size:1.75rem;margin:0;">${escapeHtml(state.user.name)}</h1>
          <div style="color:var(--color-graphite);">${escapeHtml(state.user.department)} • ${escapeHtml(state.user.role)} (${escapeHtml(state.user.register_number)})</div>
          <div style="font-size:0.8rem;color:var(--color-graphite-light);">${escapeHtml(state.user.email)}</div>
        </div>
      </div>
      <h2 class="mb-4">Your Contributions (${mine.length})</h2>
      <div class="grid-3">${mine.map(renderMaterialCard).join('') || '<p>No uploads yet.</p>'}</div>
    </div></div>
  `;
}

function renderNotifications() {
  if (!state.user) { window.location.hash = '#/login'; return ''; }
  return `
    <div class="container py-4"><div style="max-width:680px;margin:0 auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem;">
        <h1 class="hero-title" style="font-size:2rem;margin:0;">Academic Notifications</h1>
        <button id="spa-mark-all-read" class="btn btn-ghost btn-sm">Mark All as Read</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:0.75rem;">
        ${state.notifications.map(n => `
          <div class="card glass-panel p-4" style="border-left:3px solid ${n.read ? 'var(--color-border)' : 'var(--color-focus)'};display:flex;justify-content:space-between;align-items:center;gap:1rem;">
            <div>
              <strong>${escapeHtml(n.title)}</strong>
              <div style="font-size:0.85rem;color:var(--color-graphite);">${escapeHtml(n.message)}</div>
              <small style="color:var(--color-graphite-light);">${escapeHtml(n.date)}</small>
            </div>
            <a href="${n.link}" class="btn btn-sm btn-secondary">View →</a>
          </div>
        `).join('')}
      </div>
    </div></div>
  `;
}

function renderAdmin() {
  if (!state.user || !['admin', 'teacher'].includes(state.user.role)) {
    window.location.hash = '#/dashboard';
    return '';
  }
  const pending = state.materials.filter(m => m.status === 'pending');
  return `
    <div class="container py-4">
      <h1 class="hero-title mb-2" style="font-size:2.25rem;">Faculty &amp; Admin Governance Portal</h1>
      <p class="mb-6" style="color:var(--color-graphite);">Review pending student submissions and certify curriculum materials.</p>
      <div class="card glass-panel p-6 mb-6">
        <h3 class="mb-4">Pending Approvals (${pending.length})</h3>
        ${pending.length ? pending.map(m => `
          <div style="padding:1rem;border-bottom:1px solid var(--color-border-subtle);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;">
            <div><strong>${escapeHtml(m.title)}</strong><div style="font-size:0.8rem;color:var(--color-graphite);">Uploaded by ${escapeHtml(m.uploader_name)} • ${escapeHtml(getSubject(m.subject_id).name)}</div></div>
            <div style="display:flex;gap:0.5rem;">
              <button class="btn btn-sm btn-primary spa-approve-btn" data-id="${m.id}">✓ Approve</button>
              <button class="btn btn-sm btn-danger spa-reject-btn" data-id="${m.id}">Reject</button>
            </div>
          </div>
        `).join('') : '<p style="color:var(--color-graphite);">All student uploads are reviewed!</p>'}
      </div>
    </div>
  `;
}

// ============================================================================
// Router & Event Binding
// ============================================================================
function router() {
  const hash = window.location.hash || (state.user ? '#/dashboard' : '#/landing');
  const [pathPart, queryPart] = hash.slice(1).split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const route = parts[0] || 'landing';
  const root = document.getElementById('spa-root');

  renderNavbar();

  let html = '';
  if (route === 'landing') html = renderLanding();
  else if (route === 'login') html = renderLogin();
  else if (route === 'dashboard') html = renderDashboard();
  else if (route === 'browse') html = renderBrowse(parts.slice(1));
  else if (route === 'material') html = renderMaterialDetail(parts[1]);
  else if (route === 'view') html = renderStudyDesk(parts[1]);
  else if (route === 'ocr') html = renderOCRView(parts[1]);
  else if (route === 'ai') html = renderAIAssistant(parts[1]);
  else if (route === 'quiz') html = renderQuizSetup(parts[1]);
  else if (route === 'quiz-take') html = renderQuizTake();
  else if (route === 'quiz-results') html = renderQuizResults();
  else if (route === 'quiz-history') html = renderQuizHistory();
  else if (route === 'pyq') html = renderPYQ(parts[1]);
  else if (route === 'coverage') html = renderCoverage(queryPart || '');
  else if (route === 'trust') html = renderTrustAudit(parts[1]);
  else if (route === 'collaborate') html = renderCollaborative(parts[1]);
  else if (route === 'doubts') html = renderDoubts();
  else if (route === 'concepts') html = renderConcepts();
  else if (route === 'search') html = renderSearch(queryPart || '');
  else if (route === 'upload') html = renderUpload();
  else if (route === 'profile') html = renderProfile();
  else if (route === 'notifications') html = renderNotifications();
  else if (route === 'admin') html = renderAdmin();
  else html = renderLanding();

  root.innerHTML = html;
  window.scrollTo({ top: 0, behavior: 'instant' });
  init3DTiltCards();
  bindPageHandlers(route, parts, queryPart || '');
}

function triggerFileDownload(mat, btnEl) {
  mat.download_count += 1;
  saveState(STORAGE_KEYS.materials, state.materials);
  const dlCounter = document.getElementById('spa-dl-count');
  if (dlCounter) dlCounter.textContent = mat.download_count;

  const content = `=== RIT StudyShare 2.0 ===\nTitle: ${mat.title}\nSubject: ${getSubject(mat.subject_id).name}\nUnit: ${mat.unit || 1}\nContributor: ${mat.uploader_name}\n\nDescription:\n${mat.description}\n\nExtracted Study Notes:\n` +
    (mat.chunks || []).map(c => `\n[Page ${c.page}]\n${c.text}`).join('\n');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${mat.title.replace(/[^a-z0-9]/gi, '_')}.txt`;
  a.click();
  URL.revokeObjectURL(a.href);

  if (btnEl) {
    const rect = btnEl.getBoundingClientRect();
    celebrateAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }
  showToast(`Downloaded "${mat.title}"!`, 'success');
}

function bindPageHandlers(route, parts, queryPart) {
  if (route === 'login') {
    document.getElementById('spa-login-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      loginAs(document.getElementById('spa-email').value.trim());
    });
    document.querySelectorAll('.demo-login-btn').forEach(btn => {
      btn.addEventListener('click', () => loginAs(btn.dataset.email));
    });
  }

  if (route === 'material') {
    const id = Number(parts[1]);
    const mat = getMaterial(id);
    document.getElementById('spa-fav-btn')?.addEventListener('click', () => {
      if (state.favourites.includes(id)) {
        state.favourites = state.favourites.filter(x => x !== id);
        showToast('Removed from bookmarks.', 'info');
      } else {
        state.favourites.push(id);
        showToast('Saved to bookmarks!', 'success');
      }
      saveState(STORAGE_KEYS.favs, state.favourites);
      router();
    });
    document.getElementById('spa-download-btn')?.addEventListener('click', (e) => triggerFileDownload(mat, e.target));
    document.getElementById('spa-verify-toggle-btn')?.addEventListener('click', () => {
      mat.is_verified = !mat.is_verified;
      mat.trust.verification = mat.is_verified ? 30 : 15;
      mat.trust.overall = Math.min(100, mat.trust.verification + mat.trust.readability + mat.trust.completeness + mat.trust.feedback);
      saveState(STORAGE_KEYS.materials, state.materials);
      showToast(mat.is_verified ? 'Material certified as Verified!' : 'Verification revoked.', 'success');
      router();
    });
    document.getElementById('spa-rate-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const score = Number(document.getElementById('spa-rate-score').value);
      const comment = document.getElementById('spa-rate-comment').value.trim();
      if (!state.ratings[id]) state.ratings[id] = [];
      state.ratings[id].unshift({ user: state.user?.name || 'Student', score, comment, date: 'Just now' });
      mat.avg_rating = state.ratings[id].reduce((a, b) => a + b.score, 0) / state.ratings[id].length;
      saveState(STORAGE_KEYS.ratings, state.ratings);
      saveState(STORAGE_KEYS.materials, state.materials);
      showToast('Thank you for your feedback!', 'success');
      router();
    });
  }

  if (route === 'view') {
    const id = Number(parts[1]);
    const mat = getMaterial(id);
    document.getElementById('spa-desk-dl')?.addEventListener('click', (e) => triggerFileDownload(mat, e.target));
    const tabAi = document.getElementById('desk-tab-ai');
    const tabNotes = document.getElementById('desk-tab-notes');
    const paneAi = document.getElementById('desk-pane-ai');
    const paneNotes = document.getElementById('desk-pane-notes');
    tabAi?.addEventListener('click', () => {
      tabAi.style.borderBottom = '2px solid var(--color-focus)'; tabNotes.style.borderBottom = 'none';
      paneAi.style.display = 'flex'; paneNotes.style.display = 'none';
    });
    tabNotes?.addEventListener('click', () => {
      tabNotes.style.borderBottom = '2px solid var(--color-focus)'; tabAi.style.borderBottom = 'none';
      paneNotes.style.display = 'block'; paneAi.style.display = 'none';
    });
    document.getElementById('spa-desk-note-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const page = Number(document.getElementById('spa-dn-page').value) || 1;
      const content = document.getElementById('spa-dn-content').value.trim();
      if (!state.marginNotes[id]) state.marginNotes[id] = [];
      state.marginNotes[id].unshift({ id: Date.now(), page, author: state.user?.name || 'Yokesh. P', content, upvotes: 1 });
      saveState(STORAGE_KEYS.notes, state.marginNotes);
      showToast('Margin note saved!', 'success');
      document.getElementById('spa-dn-content').value = '';
    });
  }

  if (route === 'ai' || route === 'view') {
    const id = Number(parts[1]);
    const mat = getMaterial(id);
    const stream = document.getElementById('spa-chat-stream');
    if (stream) stream.scrollTop = stream.scrollHeight;
    document.getElementById('spa-chat-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('spa-chat-input');
      const q = input.value.trim();
      if (!q) return;
      const res = askDocumentRAG(q, mat);
      if (!state.chats[id]) state.chats[id] = [];
      state.chats[id].push({ role: 'user', content: q });
      state.chats[id].push({ role: 'assistant', content: res.answer, citations: res.citations });
      saveState(STORAGE_KEYS.chats, state.chats);
      router();
    });
    document.getElementById('spa-clear-chat')?.addEventListener('click', () => {
      delete state.chats[id];
      saveState(STORAGE_KEYS.chats, state.chats);
      router();
    });
  }

  if (route === 'ocr') {
    const id = Number(parts[1]);
    document.getElementById('spa-ocr-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      state.ocrTexts[id] = document.getElementById('spa-ocr-text').value;
      saveState(STORAGE_KEYS.ocr, state.ocrTexts);
      showToast('OCR transcription saved!', 'success');
    });
  }

  if (route === 'quiz') {
    const id = Number(parts[1]);
    const mat = getMaterial(id);
    document.getElementById('spa-quiz-setup-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const count = Number(document.getElementById('spa-quiz-count').value);
      const diff = document.getElementById('spa-quiz-diff').value;
      const qs = buildQuizQuestions(mat, count, diff);
      state.activeQuiz = { materialId: id, title: mat.title, difficulty: diff, questions: qs, answers: {}, idx: 0 };
      window.location.hash = '#/quiz-take';
    });
  }

  if (route === 'quiz-take') {
    const qz = state.activeQuiz;
    if (!qz) return;
    document.querySelectorAll('input[name="spa_q_opt"]').forEach(r => {
      r.addEventListener('change', (e) => { qz.answers[qz.idx] = e.target.value; router(); });
    });
    document.getElementById('spa-q-prev')?.addEventListener('click', () => { qz.idx--; router(); });
    document.getElementById('spa-q-next')?.addEventListener('click', () => { qz.idx++; router(); });
    document.getElementById('spa-q-submit')?.addEventListener('click', () => {
      let score = 0;
      const details = qz.questions.map((q, i) => {
        const userAnswer = qz.answers[i] || '';
        const isCorrect = userAnswer === q.correct;
        if (isCorrect) score++;
        return { question: q.text, userAnswer, correctAnswer: q.correct, isCorrect, explanation: q.explanation };
      });
      const pct = Math.round((score / qz.questions.length) * 100);
      state.quizAttempts.unshift({ title: qz.title, difficulty: qz.difficulty, score, total: qz.questions.length, pct, date: new Date().toLocaleDateString() });
      saveState(STORAGE_KEYS.quizzes, state.quizAttempts);
      state.lastQuizResult = { materialId: qz.materialId, title: qz.title, score, total: qz.questions.length, pct, details };
      state.activeQuiz = null;
      showToast(`Quiz Completed! Score: ${score}/${qz.questions.length} (${pct}%)`, 'success');
      window.location.hash = '#/quiz-results';
    });
  }

  if (route === 'pyq') {
    document.getElementById('spa-pyq-subj-select')?.addEventListener('change', (e) => {
      window.location.hash = `#/pyq/${e.target.value}`;
    });
  }

  if (route === 'coverage') {
    const applyCovFilter = () => {
      const d = document.getElementById('spa-cov-dept')?.value || '';
      const s = document.getElementById('spa-cov-sem')?.value || '';
      window.location.hash = `#/coverage?dept=${d}&sem=${s}`;
    };
    document.getElementById('spa-cov-dept')?.addEventListener('change', applyCovFilter);
    document.getElementById('spa-cov-sem')?.addEventListener('change', applyCovFilter);
  }

  if (route === 'collaborate') {
    const id = Number(parts[1]);
    document.getElementById('spa-note-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const page = Number(document.getElementById('spa-note-page').value) || 1;
      const content = document.getElementById('spa-note-content').value.trim();
      if (!state.marginNotes[id]) state.marginNotes[id] = [];
      state.marginNotes[id].unshift({ id: Date.now(), page, author: state.user?.name || 'Yokesh. P', content, upvotes: 1 });
      saveState(STORAGE_KEYS.notes, state.marginNotes);
      showToast('Margin note published!', 'success');
      router();
    });
    document.querySelectorAll('.spa-upvote-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const noteId = Number(btn.dataset.id);
        const list = state.marginNotes[id] || [];
        const found = list.find(n => n.id === noteId);
        if (found) { found.upvotes++; saveState(STORAGE_KEYS.notes, state.marginNotes); router(); }
      });
    });
  }

  if (route === 'doubts') {
    document.getElementById('spa-doubt-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = document.getElementById('spa-doubt-input').value.trim();
      if (!txt) return;
      state.doubtClusters.unshift({
        id: Date.now(), subject_id: 1, unit: 1, topic_name: `${txt.split(' ')[0]} Inquiry Cluster`,
        doubt_count: 1, questions: [{ student: state.user?.name || 'Yokesh. P', text: txt, date: 'Just now' }],
        teacher_response: null, teacher_name: 'Thiruvishnu.M'
      });
      saveState(STORAGE_KEYS.doubts, state.doubtClusters);
      showToast('Doubt submitted & clustered!', 'success');
      router();
    });
    document.querySelectorAll('.spa-doubt-reply-form').forEach(form => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const cid = Number(form.dataset.cid);
        const reply = form.querySelector('input').value.trim();
        const cluster = state.doubtClusters.find(c => c.id === cid);
        if (cluster && reply) {
          cluster.teacher_response = reply;
          cluster.teacher_name = state.user?.name || 'Thiruvishnu.M';
          saveState(STORAGE_KEYS.doubts, state.doubtClusters);
          showToast('Faculty explanation published!', 'success');
          router();
        }
      });
    });
  }

  if (route === 'search') {
    const updateSearch = () => {
      const q = document.getElementById('spa-page-search-input')?.value || '';
      const sort = document.getElementById('spa-search-sort')?.value || 'relevance';
      const type = document.getElementById('spa-search-type')?.value || '';
      window.location.hash = `#/search?q=${encodeURIComponent(q)}&sort=${sort}&type=${type}`;
    };
    document.getElementById('spa-page-search-form')?.addEventListener('submit', (e) => { e.preventDefault(); updateSearch(); });
    document.getElementById('spa-search-sort')?.addEventListener('change', updateSearch);
    document.getElementById('spa-search-type')?.addEventListener('change', updateSearch);
  }

  if (route === 'upload') {
    const dz = document.getElementById('spa-dropzone');
    const fi = document.getElementById('spa-file-input');
    dz?.addEventListener('click', () => fi?.click());
    fi?.addEventListener('change', () => {
      if (fi.files[0]) {
        document.getElementById('spa-file-label').textContent = `Selected: ${fi.files[0].name}`;
        const titleEl = document.getElementById('spa-up-title');
        if (titleEl && !titleEl.value) titleEl.value = fi.files[0].name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      }
    });
    document.getElementById('spa-upload-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('spa-up-title').value.trim();
      const subjId = Number(document.getElementById('spa-up-subj').value);
      const unit = Number(document.getElementById('spa-up-unit').value);
      const fileType = document.getElementById('spa-up-type').value;
      const desc = document.getElementById('spa-up-desc').value.trim();
      const isStaff = ['admin', 'teacher'].includes(state.user.role);
      const newMat = {
        id: Date.now(), title, description: desc, subject_id: subjId, file_type: fileType,
        file_size_mb: 1.5, uploader_name: state.user.name, uploader_role: state.user.role,
        upload_date: new Date().toISOString().slice(0, 10), status: isStaff ? 'approved' : 'pending', is_verified: isStaff,
        unit, download_count: 0, avg_rating: 5.0,
        trust: { overall: isStaff ? 90 : 75, verification: isStaff ? 30 : 15, readability: 20, completeness: 20, feedback: 18 },
        chunks: [{ page: 1, text: desc }]
      };
      state.materials.unshift(newMat);
      saveState(STORAGE_KEYS.materials, state.materials);
      addNotification('Material Uploaded', `"${title}" was submitted by ${state.user.name}.`, `#/material/${newMat.id}`);
      showToast(isStaff ? 'Material published & verified!' : 'Uploaded! Sent for faculty approval (or view in Admin Portal).', 'success');
      window.location.hash = `#/material/${newMat.id}`;
    });
  }

  if (route === 'notifications') {
    document.getElementById('spa-mark-all-read')?.addEventListener('click', () => {
      state.notifications.forEach(n => { n.read = true; });
      saveState(STORAGE_KEYS.notifs, state.notifications);
      showToast('All notifications marked as read.', 'info');
      router();
    });
  }

  if (route === 'admin') {
    document.querySelectorAll('.spa-approve-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = getMaterial(btn.dataset.id);
        m.status = 'approved'; m.is_verified = true;
        saveState(STORAGE_KEYS.materials, state.materials);
        showToast(`Approved "${m.title}"!`, 'success');
        router();
      });
    });
    document.querySelectorAll('.spa-reject-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.materials = state.materials.filter(x => x.id !== Number(btn.dataset.id));
        saveState(STORAGE_KEYS.materials, state.materials);
        showToast('Material removed.', 'info');
        router();
      });
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initRipples();
  initNavLiveSearch();
  document.getElementById('spa-nav-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = document.getElementById('spa-nav-search-input').value;
    document.getElementById('spa-search-dropdown')?.classList.remove('is-open');
    window.location.hash = `#/search?q=${encodeURIComponent(q)}`;
  });
  document.addEventListener('click', () => {
    document.querySelectorAll('.dropdown-popover').forEach(el => el.classList.remove('is-visible'));
  });
  window.addEventListener('hashchange', router);
  router();
});
