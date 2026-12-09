import { initParticles, triggerCelebrationBurst } from './static/js/particles.js';
import { init3DTilt, initMagneticButtons, initRipples } from './static/js/interactions.js';
import { SEED_USERS, DEPARTMENTS, SUBJECTS, SEED_MATERIALS, SEED_PYQS, SEED_DOUBT_CLUSTERS, CONCEPTS } from './spa-data.js';

// Persistent State Helpers
const STORAGE_KEYS = {
  user: 'ss2_current_user',
  materials: 'ss2_materials',
  quizzes: 'ss2_quiz_attempts',
  notes: 'ss2_margin_notes',
  doubts: 'ss2_doubt_clusters',
  favs: 'ss2_favourites',
  chats: 'ss2_ai_chats'
};

function loadState(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveState(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

let state = {
  user: loadState(STORAGE_KEYS.user, null),
  materials: loadState(STORAGE_KEYS.materials, SEED_MATERIALS),
  quizAttempts: loadState(STORAGE_KEYS.quizzes, []),
  marginNotes: loadState(STORAGE_KEYS.notes, {}),
  doubtClusters: loadState(STORAGE_KEYS.doubts, SEED_DOUBT_CLUSTERS),
  favourites: loadState(STORAGE_KEYS.favs, [1, 2]),
  chats: loadState(STORAGE_KEYS.chats, {}),
  activeQuiz: null
};

const getSubject = (id) => SUBJECTS.find(s => s.id === Number(id)) || SUBJECTS[0];
const getDept = (id) => DEPARTMENTS.find(d => d.id === Number(id)) || DEPARTMENTS[0];
const getMaterial = (id) => state.materials.find(m => m.id === Number(id)) || state.materials[0];

function escapeHtml(str) {
  if (!str) return '';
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

// Navigation & Auth Helpers
function loginAs(email) {
  const found = SEED_USERS.find(u => u.email === email) || SEED_USERS[0];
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

function renderNavbar() {
  const actionsEl = document.getElementById('spa-navbar-actions');
  const mobileEl = document.getElementById('spa-mobile-links');
  if (!actionsEl) return;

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
          <a href="#/quiz-history" class="dropdown-item">Quiz Performance</a>
          <a href="#/coverage" class="dropdown-item">Curriculum Gap Monitor</a>
          <hr class="dropdown-divider">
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
      <a href="#/upload" class="mobile-link text-highlight">Upload Material</a>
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
      <a href="#/login" class="btn btn-ghost">Sign in</a>
      <a href="#/login" class="btn btn-primary">Demo Access</a>
      <button class="mobile-nav-toggle" id="mobile-menu-btn" aria-label="Toggle menu">
        <span class="hamburger-bar"></span><span class="hamburger-bar"></span>
      </button>
    `;
    mobileEl.innerHTML = `
      <a href="#/landing" class="mobile-link">Overview</a>
      <a href="#/login" class="mobile-link">Sign in</a>
      <a href="#/browse" class="mobile-link">Browse Materials</a>
    `;
  }

  // Mobile drawer toggle
  const mBtn = document.getElementById('mobile-menu-btn');
  const overlay = document.getElementById('mobile-drawer-overlay');
  const closeBtn = document.getElementById('drawer-close-btn');
  if (mBtn && overlay) mBtn.addEventListener('click', () => overlay.classList.add('is-open'));
  if (closeBtn && overlay) closeBtn.addEventListener('click', () => overlay.classList.remove('is-open'));
  mobileEl.querySelectorAll('a').forEach(a => a.addEventListener('click', () => overlay?.classList.remove('is-open')));
}

// ============================================================================
// Client-Side RAG Engine (Mirrors services/ai_engine.py)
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
      answer: `I searched through "${material.title}", but could not find information directly addressing "${query}".\n\nTo ensure academic accuracy, I only provide answers explicitly present in your study material. Try asking about core topics in ${getSubject(material.subject_id).name}.`,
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
          ['🤖', 'AI Document Assistant', 'Chat with lecture notes using Retrieval-Augmented Generation (RAG) with exact page citations.', 'Strict Academic Grounding', 'var(--color-focus)'],
          ['🎯', 'Automated Quiz Engine', 'Synthesize interactive practice tests straight from course PDFs with instant score evaluation.', 'Adaptive Difficulty Levels', 'var(--color-success)'],
          ['📑', 'Question Paper Analytics', 'Uncover historical exam trends, topic frequency, and repeated question occurrences across years.', 'Historical Pattern Analysis', 'var(--color-highlight)'],
          ['📊', 'Resource Gap Detector', 'Real-time curriculum coverage metrics identifying units lacking notes or verified materials.', 'Transparent Coverage Formula', 'var(--color-ink)'],
          ['🛡️', 'Resource Trust Score (0-100)', 'Objective quality rating based on faculty verification, readability, completeness, and peer feedback.', 'Anti-Duplicate Verification', 'var(--color-success)'],
          ['💡', 'Collaborative Margin Notes', 'Add margin explanations, submit doubts, and receive verified answers from faculty.', 'Peer Learning & Moderation', 'var(--color-focus)']
        ].map(([icon, title, desc, tag, color]) => `
          <div class="card glass-panel p-6 animate-in" style="border-radius:var(--radius-lg);">
            <div style="font-size:2.25rem;margin-bottom:0.75rem;">${icon}</div>
            <h3 style="font-size:1.25rem;font-weight:700;color:var(--color-ink);margin-bottom:0.5rem;">${title}</h3>
            <p style="font-size:0.875rem;color:var(--color-graphite);line-height:1.5;margin-bottom:1rem;">${desc}</p>
            <span style="font-size:0.775rem;font-weight:600;color:${color};">${tag}</span>
          </div>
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
          <a href="#/collaborate/${mat.id}" class="btn btn-ghost btn-sm" style="flex:1;padding:0.25rem;font-size:0.75rem;justify-content:center;">💡 Notes</a>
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
  const totalQuizzes = state.quizAttempts.length;
  const avgQuiz = totalQuizzes ? (state.quizAttempts.reduce((a, b) => a + b.pct, 0) / totalQuizzes).toFixed(1) : '0.0';
  const favMats = state.materials.filter(m => state.favourites.includes(m.id));

  return `
    <div class="container py-4">
      <div class="dashboard-hero animate-in mb-6">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:1rem;">
          <div>
            <h1>Welcome back, ${escapeHtml(state.user.name)}</h1>
            <p>${escapeHtml(state.user.department)} • ${escapeHtml(state.user.role)} (Roll No: ${escapeHtml(state.user.register_number)})</p>
          </div>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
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
          <div class="stat-value" style="color:#B45309;">${SEED_PYQS.length}</div>
          <div style="font-size:0.775rem;color:var(--color-graphite);margin-top:0.25rem;"><a href="#/pyq">Analyze PYQ Trends →</a></div>
        </div>
        <div class="stat-metric-card" style="border-left:4px solid var(--color-ink);">
          <div class="stat-label">Curriculum Study Materials</div>
          <div class="stat-value">${state.materials.length} Available</div>
          <div style="font-size:0.775rem;color:var(--color-graphite);margin-top:0.25rem;"><a href="#/browse">Browse Syllabus →</a></div>
        </div>
      </div>

      <section class="dashboard-section animate-in">
        <div class="section-title-wrap">
          <h2 class="section-title">Verified Curriculum Materials</h2>
          <a href="#/browse" class="section-action-link">Browse all departments</a>
        </div>
        <div class="grid-4">${state.materials.map(renderMaterialCard).join('')}</div>
      </section>

      <section class="dashboard-section animate-in">
        <div class="section-title-wrap">
          <h2 class="section-title">Bookmarked for Revision</h2>
        </div>
        <div class="grid-4">${favMats.length ? favMats.map(renderMaterialCard).join('') : '<p>No bookmarks yet.</p>'}</div>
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
    const mats = state.materials.filter(m => m.subject_id === subjId);
    return `
      <div class="container py-4">
        <nav class="breadcrumb animate-in"><a href="#/browse">Departments</a> <span class="breadcrumb-separator">/</span> <a href="#/browse/${deptId}">${getDept(deptId).code}</a> <span class="breadcrumb-separator">/</span> <span class="breadcrumb-current">${escapeHtml(subj.name)}</span></nav>
        <h1 class="hero-title mb-6" style="font-size:2rem;">${escapeHtml(subj.name)}</h1>
        <div class="grid-4">${mats.length ? mats.map(renderMaterialCard).join('') : '<div class="empty-state-box"><h3>No materials in this subject yet</h3></div>'}</div>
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
        `).join('') : '<div class="empty-state-box"><h3>No subjects seeded for this semester</h3></div>'}</div>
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
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:0.65rem;">
              <a href="#/ai/${mat.id}" class="btn btn-primary" style="justify-content:center;font-size:0.85rem;">🤖 Ask AI Assistant</a>
              <a href="#/quiz/${mat.id}" class="btn btn-secondary" style="justify-content:center;font-size:0.85rem;">🎯 Take Quiz</a>
              <a href="#/collaborate/${mat.id}" class="btn btn-secondary" style="justify-content:center;font-size:0.85rem;">💡 Margin Notes</a>
              <a href="#/trust/${mat.id}" class="btn btn-ghost" style="justify-content:center;font-size:0.85rem;border:1px solid var(--color-border);">🛡️ Trust Audit</a>
            </div>
          </div>
          <div class="detail-description mb-6">
            <h3 style="font-size:1.15rem;font-weight:700;margin-bottom:0.5rem;">Curriculum &amp; Topic Coverage</h3>
            <p>${escapeHtml(mat.description)}</p>
          </div>
          <div class="detail-actions">
            <button id="spa-download-btn" class="btn btn-primary btn-lg btn-magnetic">📥 Download ${mat.file_type.toUpperCase()} Summary</button>
            <a href="#/browse/${dept.id}/${subj.semester}/${subj.id}" class="btn btn-secondary btn-lg">More ${escapeHtml(subj.name)} Notes</a>
          </div>
        </div>

        <div class="reviews-sidebar-card animate-in">
          <h3 style="font-size:1.25rem;font-weight:700;margin-bottom:1rem;">Document Excerpts Preview</h3>
          <div style="display:flex;flex-direction:column;gap:0.75rem;">
            ${mat.chunks.map(c => `
              <div style="padding:0.85rem;background:var(--color-paper);border-radius:var(--radius-sm);border-left:3px solid var(--color-focus);font-size:0.825rem;">
                <strong style="color:var(--color-focus);">Page ${c.page}</strong>
                <p style="margin-top:0.25rem;color:var(--color-ink);line-height:1.45;">${escapeHtml(c.text)}</p>
              </div>
            `).join('')}
          </div>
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
            <strong>Academic RAG Active:</strong> Try asking about <em>Linked List</em>, <em>AVL Tree</em>, <em>BFS</em>, <em>Dijkstra</em>, <em>Normalization</em>, or <em>Backpropagation</em>.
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
              <select id="spa-quiz-count" class="form-select"><option value="3" selected>3 Questions</option><option value="4">4 Questions</option></select>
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
        <span class="badge badge-pdf">${qz.difficulty.toUpperCase()}</span>
        <strong>Question ${qz.idx + 1} of ${qz.questions.length}</strong>
      </div>
      <div style="width:100%;height:6px;background:var(--color-border);border-radius:9999px;margin-bottom:2rem;overflow:hidden;">
        <div style="width:${pct}%;height:100%;background:var(--color-focus);"></div>
      </div>
      <div class="card glass-panel p-6 animate-in" style="border-radius:var(--radius-xl);">
        <h2 style="font-size:1.2rem;margin-bottom:1.5rem;">${escapeHtml(q.text)}</h2>
        <div style="display:flex;flex-direction:column;gap:0.75rem;margin-bottom:2rem;">
          ${q.options.map((opt, i) => `
            <label style="display:flex;align-items:center;gap:0.85rem;padding:0.9rem;background:var(--color-paper);border:1px solid var(--color-border);border-radius:var(--radius-md);cursor:pointer;">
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

function renderPYQ() {
  const allQs = SEED_PYQS.flatMap(p => p.questions);
  const topicCounts = {};
  allQs.forEach(q => { topicCounts[q.topic] = (topicCounts[q.topic] || 0) + q.repetitions; });
  const sortedTopics = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]);
  const maxC = sortedTopics[0]?.[1] || 1;

  return `
    <div class="container py-4">
      <h1 class="hero-title mb-2" style="font-size:2.25rem;">Question Paper Intelligence</h1>
      <p class="mb-6" style="color:var(--color-graphite);">Historical examination trends for Data Structures &amp; Algorithms (${SEED_PYQS.length} papers, ${allQs.length} questions)</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div class="card glass-panel p-6" style="border-radius:var(--radius-lg);">
          <h3 class="mb-4">📈 Historical Topic Frequency</h3>
          ${sortedTopics.map(([topic, count]) => `
            <div class="mb-3">
              <div style="display:flex;justify-content:space-between;font-size:0.85rem;font-weight:600;margin-bottom:0.25rem;">
                <span>${topic}</span><span style="color:var(--color-focus);">${count} appearances</span>
              </div>
              <div style="width:100%;height:8px;background:var(--color-paper);border-radius:9999px;overflow:hidden;">
                <div style="width:${(count / maxC) * 100}%;height:100%;background:var(--color-focus);"></div>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="card glass-panel p-6" style="border-radius:var(--radius-lg);">
          <h3 class="mb-4">🔁 High-Yield Repeated Questions</h3>
          ${allQs.slice(0, 4).map(q => `
            <div style="padding:0.85rem;background:var(--color-paper);border-radius:var(--radius-sm);border-left:3px solid var(--color-focus);margin-bottom:0.75rem;">
              <div style="font-weight:600;font-size:0.9rem;">${escapeHtml(q.text)}</div>
              <div style="font-size:0.75rem;color:var(--color-graphite);margin-top:0.25rem;">Unit ${q.unit} • ${q.topic} • Appeared ${q.repetitions}x</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderCoverage() {
  return `
    <div class="container py-4">
      <h1 class="hero-title mb-2" style="font-size:2.25rem;">Academic Resource Gap Detector</h1>
      <p class="mb-6" style="color:var(--color-graphite);">Transparent audit evaluating Notes (40%), PYQ Papers (30%), and Faculty Verification (30%) per unit.</p>
      <div style="display:flex;flex-direction:column;gap:1.5rem;">
        ${SUBJECTS.slice(0, 4).map(subj => {
          const units = [1, 2, 3, 4, 5].map(u => {
            const notes = state.materials.filter(m => m.subject_id === subj.id && m.unit === u).length;
            const pyqs = SEED_PYQS.filter(p => p.subject_id === subj.id && p.questions.some(q => q.unit === u)).length;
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
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:0.75rem;">
                ${units.map(x => `
                  <div style="background:var(--color-paper);border:1px solid var(--color-border);border-radius:var(--radius-md);padding:0.85rem;">
                    <div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:0.35rem;"><span>Unit ${x.u}</span><span>${x.pct}%</span></div>
                    <div style="width:100%;height:6px;background:var(--color-border-subtle);border-radius:9999px;margin-bottom:0.5rem;"><div style="width:${x.pct}%;height:100%;background:${x.pct >= 70 ? 'var(--color-success)' : x.pct >= 40 ? '#B45309' : 'var(--color-error)'};border-radius:9999px;"></div></div>
                    <div style="font-size:0.75rem;color:var(--color-graphite);">Notes: ${x.notes} • PYQs: ${x.pyqs} • Verified: ${x.verified}</div>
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
  const notes = state.marginNotes[mat.id] || [
    { id: 1, page: 1, type: 'explanation', author: 'Yokesh. P', content: 'Remember: Linked list insertion at head is O(1), whereas array insertion at index 0 is O(n).', upvotes: 6 }
  ];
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
              <button class="btn btn-ghost btn-sm spa-upvote-btn" data-id="${n.id}">👏 Helpful (${n.upvotes})</button>
            </div>
          `).join('')}
        </main>
      </div>
    </div>
  `;
}

function renderDoubts() {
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
            ${c.teacher_response ? `<div style="background:rgba(30,126,78,0.08);border-left:4px solid var(--color-success);padding:0.85rem 1rem;border-radius:var(--radius-sm);margin-top:0.75rem;font-size:0.9rem;"><strong style="color:var(--color-success);">✓ Faculty (${escapeHtml(c.teacher_name)}):</strong> ${escapeHtml(c.teacher_response)}</div>` : ''}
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

function renderSearch(queryStr = '') {
  const q = queryStr.trim().toLowerCase();
  const filtered = state.materials.filter(m =>
    !q || m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q) || getSubject(m.subject_id).name.toLowerCase().includes(q)
  );
  return `
    <div class="container py-4">
      <div style="max-width:720px;margin:0 auto 2rem;">
        <form id="spa-page-search-form" class="search-hero-form">
          <span style="font-size:1.25rem;margin-left:1rem;">🔍</span>
          <input type="text" id="spa-page-search-input" class="search-hero-input" value="${escapeHtml(queryStr)}" placeholder="Search materials, subjects, or keywords...">
          <button type="submit" class="btn btn-primary" style="border-radius:var(--radius-full);margin:0.25rem;">Search</button>
        </form>
      </div>
      <div class="mb-4" style="color:var(--color-graphite);">Found <strong>${filtered.length}</strong> materials</div>
      <div class="materials-masonry-grid">${filtered.map(renderMaterialCard).join('')}</div>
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
  else if (route === 'ai') html = renderAIAssistant(parts[1]);
  else if (route === 'quiz') html = renderQuizSetup(parts[1]);
  else if (route === 'quiz-take') html = renderQuizTake();
  else if (route === 'quiz-history') html = renderQuizHistory();
  else if (route === 'pyq') html = renderPYQ();
  else if (route === 'coverage') html = renderCoverage();
  else if (route === 'trust') html = renderTrustAudit(parts[1]);
  else if (route === 'collaborate') html = renderCollaborative(parts[1]);
  else if (route === 'doubts') html = renderDoubts();
  else if (route === 'concepts') html = renderConcepts();
  else if (route === 'search') {
    const q = new URLSearchParams(queryPart || '').get('q') || '';
    html = renderSearch(q);
  }
  else if (route === 'upload') html = renderUpload();
  else html = renderLanding();

  root.innerHTML = html;
  window.scrollTo({ top: 0, behavior: 'instant' });
  init3DTilt();
  initMagneticButtons();
  initRipples();
  bindPageHandlers(route, parts);
}

function bindPageHandlers(route, parts) {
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
    document.getElementById('spa-download-btn')?.addEventListener('click', (e) => {
      const mat = getMaterial(id);
      mat.download_count += 1;
      saveState(STORAGE_KEYS.materials, state.materials);
      document.getElementById('spa-dl-count').textContent = mat.download_count;
      const rect = e.target.getBoundingClientRect();
      triggerCelebrationBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      showToast(`Downloaded "${mat.title}"!`, 'success');
    });
  }

  if (route === 'ai') {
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

  if (route === 'quiz') {
    const id = Number(parts[1]);
    const mat = getMaterial(id);
    document.getElementById('spa-quiz-setup-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const count = Number(document.getElementById('spa-quiz-count').value);
      const diff = document.getElementById('spa-quiz-diff').value;
      const qs = mat.chunks.slice(0, count).map((c, idx) => ({
        text: `Based on Page ${c.page} of "${mat.title}", which statement is accurate?`,
        options: [
          c.text,
          'It operates strictly without any memory pointers or references.',
          'It is deprecated in modern computer science curricula.',
          'None of the above statements apply.'
        ],
        correct: c.text
      }));
      state.activeQuiz = { materialId: id, title: mat.title, difficulty: diff, questions: qs, answers: {}, idx: 0 };
      window.location.hash = '#/quiz-take';
    });
  }

  if (route === 'quiz-take') {
    const qz = state.activeQuiz;
    if (!qz) return;
    document.querySelectorAll('input[name="spa_q_opt"]').forEach(r => {
      r.addEventListener('change', (e) => { qz.answers[qz.idx] = e.target.value; });
    });
    document.getElementById('spa-q-prev')?.addEventListener('click', () => { qz.idx--; router(); });
    document.getElementById('spa-q-next')?.addEventListener('click', () => { qz.idx++; router(); });
    document.getElementById('spa-q-submit')?.addEventListener('click', () => {
      let score = 0;
      qz.questions.forEach((q, i) => { if (qz.answers[i] === q.correct) score++; });
      const pct = Math.round((score / qz.questions.length) * 100);
      state.quizAttempts.unshift({ title: qz.title, difficulty: qz.difficulty, score, total: qz.questions.length, pct, date: new Date().toLocaleDateString() });
      saveState(STORAGE_KEYS.quizzes, state.quizAttempts);
      state.activeQuiz = null;
      showToast(`Quiz Completed! Score: ${score}/${qz.questions.length} (${pct}%)`, 'success');
      window.location.hash = '#/quiz-history';
    });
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
  }

  if (route === 'search') {
    document.getElementById('spa-page-search-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('spa-page-search-input').value;
      window.location.hash = `#/search?q=${encodeURIComponent(q)}`;
    });
  }

  if (route === 'upload') {
    document.getElementById('spa-upload-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('spa-up-title').value.trim();
      const subjId = Number(document.getElementById('spa-up-subj').value);
      const unit = Number(document.getElementById('spa-up-unit').value);
      const fileType = document.getElementById('spa-up-type').value;
      const desc = document.getElementById('spa-up-desc').value.trim();
      const newMat = {
        id: Date.now(), title, description: desc, subject_id: subjId, file_type: fileType,
        file_size_mb: 1.5, uploader_name: state.user.name, uploader_role: state.user.role,
        upload_date: new Date().toISOString().slice(0, 10), status: 'approved', is_verified: state.user.role !== 'student',
        unit, download_count: 0, avg_rating: 5.0,
        trust: { overall: 88, verification: 25, readability: 20, completeness: 20, feedback: 18 },
        chunks: [{ page: 1, text: desc }]
      };
      state.materials.unshift(newMat);
      saveState(STORAGE_KEYS.materials, state.materials);
      showToast('Material published to StudyShare 2.0!', 'success');
      window.location.hash = `#/material/${newMat.id}`;
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  document.getElementById('spa-nav-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = document.getElementById('spa-nav-search-input').value;
    window.location.hash = `#/search?q=${encodeURIComponent(q)}`;
  });
  document.addEventListener('click', () => {
    document.querySelectorAll('.dropdown-popover').forEach(el => el.classList.remove('is-visible'));
  });
  window.addEventListener('hashchange', router);
  router();
});
