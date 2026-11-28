// ============================================================
//  ترمیار (UniFlow) — اسکریپت اصلی (نسخه حرفه‌ای)
// ============================================================

const STORAGE_KEYS = {
  COURSES: 'uniflow_courses_v2',
  TASKS: 'uniflow_tasks_v2',
  SESSIONS: 'uniflow_sessions_v2',
  THEME: 'uniflow_theme_v2',
};

const FOCUS_DURATION_SEC = 25 * 60;
const BREAK_DURATION_SEC = 5 * 60;
const RING_CIRCUMFERENCE = 2 * Math.PI * 104; // ~653.45

const PERSIAN_DAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];

// ===================== Seed Data =====================
function getSeedData() {
  const today = new Date();
  const addDays = (d) => {
    const dt = new Date(today);
    dt.setDate(dt.getDate() + d);
    return dt.toISOString().split('T')[0];
  };
  return {
    courses: [
      { id: 'c1', name: 'مهندسی نرم‌افزار', instructor: 'دکتر رضایی', color: '#6366f1' },
      { id: 'c2', name: 'هوش مصنوعی', instructor: 'دکتر محمدی', color: '#0ea5e9' },
      { id: 'c3', name: 'طراحی الگوریتم', instructor: 'دکتر کریمی', color: '#10b981' },
      { id: 'c4', name: 'پایگاه داده‌ها', instructor: 'دکتر حسینی', color: '#f59e0b' },
    ],
    tasks: [
      { id: 't1', title: 'تدوین سند نیازمندی‌ها و نمودار معماری ترمیار', courseId: 'c1', dueDate: addDays(2), priority: 'high', completed: false },
      { id: 't2', title: 'پیاده‌سازی جست‌وجوی A* در پایتون', courseId: 'c2', dueDate: addDays(4), priority: 'high', completed: false },
      { id: 't3', title: 'حل سری تمرین سوم برنامه‌ریزی پویا', courseId: 'c3', dueDate: addDays(1), priority: 'medium', completed: false },
      { id: 't4', title: 'طراحی نمودار ER فروشگاه اینترنتی', courseId: 'c4', dueDate: addDays(-1), priority: 'medium', completed: true },
      { id: 't5', title: 'مرور اسلایدهای فصل دوم UML', courseId: 'c1', dueDate: addDays(-2), priority: 'low', completed: true },
      { id: 't6', title: 'تکلیف فصل ۵ — شبکه‌های بیزی', courseId: 'c2', dueDate: addDays(6), priority: 'low', completed: false },
    ],
    sessions: [
      { id: 's1', courseId: 'c1', taskId: 't1', minutes: 75, dayIndex: 0, createdAt: addDays(-4) },
      { id: 's2', courseId: 'c2', taskId: 't2', minutes: 50, dayIndex: 1, createdAt: addDays(-3) },
      { id: 's3', courseId: 'c3', taskId: 't3', minutes: 100, dayIndex: 2, createdAt: addDays(-2) },
      { id: 's4', courseId: 'c4', taskId: 't4', minutes: 50, dayIndex: 3, createdAt: addDays(-1) },
      { id: 's5', courseId: 'c1', taskId: 't5', minutes: 60, dayIndex: 4, createdAt: addDays(0) },
      { id: 's6', courseId: 'c2', taskId: 't6', minutes: 25, dayIndex: 5, createdAt: addDays(0) },
    ],
  };
}

// ===================== State =====================
const state = {
  courses: [],
  tasks: [],
  sessions: [],
  currentPage: 'dashboard',
  taskFilter: 'all',
  selectedColor: '#6366f1',
  timer: { mode: 'focus', remainingSec: FOCUS_DURATION_SEC, isRunning: false, intervalId: null },
  charts: { weekly: null, status: null },
};

// ===================== Helpers =====================
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const toFa = (v) => String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function formatPersianDate(iso) {
  if (!iso) return 'بدون تاریخ';
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('fa-IR', { month: 'long', day: 'numeric' }).format(d);
}

function getDaysUntil(iso) {
  if (!iso) return Infinity;
  const diff = Math.ceil((new Date(iso + 'T23:59:59') - new Date()) / 86400000);
  return diff;
}

function todayPersianDayIdx() {
  return (new Date().getDay() + 1) % 7;
}

function getCourse(id) {
  return state.courses.find((c) => c.id === id) || { name: 'عمومی', color: '#94a3b8', instructor: '' };
}

function priorityInfo(p) {
  const m = {
    high: { label: 'فوری', cls: 'high' },
    medium: { label: 'متوسط', cls: 'medium' },
    low: { label: 'عادی', cls: 'low' },
  };
  return m[p] || m.medium;
}

function formatTimer(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

// ===================== Persistence =====================
function loadState() {
  const r = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const c = r(STORAGE_KEYS.COURSES);
  const t = r(STORAGE_KEYS.TASKS);
  const s = r(STORAGE_KEYS.SESSIONS);
  if (!c || !t || !s) {
    const seed = getSeedData();
    state.courses = seed.courses;
    state.tasks = seed.tasks;
    state.sessions = seed.sessions;
    saveState();
  } else {
    state.courses = c;
    state.tasks = t;
    state.sessions = s;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.COURSES, JSON.stringify(state.courses));
  localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(state.tasks));
  localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(state.sessions));
}

// ===================== Toast =====================
let toastTimer = null;
function showToast(msg, icon = '✅') {
  const t = $('#toast');
  $('#toast-message').textContent = msg;
  $('#toast-icon').textContent = icon;
  t.classList.add('show');
  // Reset progress animation
  const prog = t.querySelector('.toast-progress');
  prog.style.animation = 'none';
  void prog.offsetWidth;
  prog.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

// ===================== Theme =====================
function initTheme() {
  applyTheme(localStorage.getItem(STORAGE_KEYS.THEME) || 'light');
}

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    const l = $('#theme-label');
    if (l) l.textContent = 'حالت تاریک';
  } else {
    root.classList.remove('dark');
    const l = $('#theme-label');
    if (l) l.textContent = 'حالت روشن';
  }
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
  if (state.currentPage === 'analytics') renderAnalytics();
}

function toggleTheme() {
  applyTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
}

// ===================== Navigation =====================
function navigateTo(page) {
  state.currentPage = page;
  $$('.page-section').forEach((s) => {
    s.classList.add('hidden');
    s.style.animation = 'none';
  });
  const target = $(`#page-${page}`);
  target.classList.remove('hidden');
  void target.offsetWidth;
  target.style.animation = '';

  $$('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.page === page));
  closeMobileSidebar();

  if (page === 'dashboard') renderDashboard();
  if (page === 'courses') renderCoursesPage();
  if (page === 'focus') renderFocusPage();
  if (page === 'analytics') renderAnalytics();
}

function openMobileSidebar() {
  $('#sidebar').classList.add('open');
  $('#sidebar-backdrop').classList.add('visible');
}

function closeMobileSidebar() {
  $('#sidebar').classList.remove('open');
  $('#sidebar-backdrop').classList.remove('visible');
}

// ===================== 1. Dashboard =====================
function renderDashboard() {
  const total = state.tasks.length;
  const done = state.tasks.filter((t) => t.completed).length;
  const pending = total - done;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const totalMin = state.sessions.reduce((s, x) => s + x.minutes, 0);
  const hrs = (totalMin / 60).toFixed(1);

  animateValue('#stat-courses-count', state.courses.length);
  animateValue('#stat-pending-count', pending);
  $('#stat-progress-percent').textContent = `${toFa(pct)}٪`;
  $('#stat-progress-bar').style.width = `${pct}%`;
  $('#stat-study-hours').textContent = `${toFa(hrs)}`;
  $('#stat-sessions-count').textContent = `${toFa(state.sessions.length)} جلسه ثبت‌شده`;

  // Upcoming tasks (5 max, pending first sorted by due date)
  const upcoming = [...state.tasks]
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return (a.dueDate || '').localeCompare(b.dueDate || '');
    })
    .slice(0, 5);

  const list = $('#dashboard-upcoming-list');
  if (upcoming.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📋</div>هنوز تکلیفی ثبت نشده. از بخش دروس اضافه کنید.</div>`;
    return;
  }
  list.innerHTML = upcoming.map((t) => taskItemHTML(t, false)).join('');
}

function animateValue(selector, end) {
  const el = $(selector);
  const start = parseInt(el.textContent.replace(/[^\d]/g, '') || '0');
  if (start === end) { el.textContent = toFa(end); return; }
  const duration = 600;
  const startTime = performance.now();
  function step(now) {
    const p = Math.min((now - startTime) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    el.textContent = toFa(Math.round(start + (end - start) * ease));
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ===================== Task Item HTML =====================
function taskItemHTML(task, showActions = true) {
  const course = getCourse(task.courseId);
  const prio = priorityInfo(task.priority);
  const days = getDaysUntil(task.dueDate);
  let dueLabel = formatPersianDate(task.dueDate);
  if (!task.completed && days <= 1 && days >= 0) dueLabel = `<span style="color:#ef4444;font-weight:800">امروز!</span>`;
  else if (!task.completed && days === 2) dueLabel = `<span style="color:#f59e0b;font-weight:700">فردا</span>`;

  return `
    <div class="task-item" data-id="${task.id}">
      <div class="task-item-right">
        <label class="custom-check">
          <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTask('${task.id}')"/>
          <span class="checkmark">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </span>
        </label>
        <div class="task-info">
          <div class="task-title ${task.completed ? 'completed' : ''}">${esc(task.title)}</div>
          <div class="task-meta">
            <span class="task-course-dot" style="background:${course.color}"></span>
            <span>${esc(course.name)}</span>
            <span style="opacity:0.4">·</span>
            <span>${dueLabel}</span>
          </div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
        <span class="priority-badge ${prio.cls}">${prio.label}</span>
        ${showActions ? `
          <div class="task-actions">
            ${!task.completed ? `<button type="button" onclick="focusOnTask('${task.id}')" class="task-action-btn focus-btn">تمرکز</button>` : ''}
            <button type="button" onclick="deleteTask('${task.id}')" class="task-action-btn delete-btn">حذف</button>
          </div>
        ` : ''}
      </div>
    </div>`;
}

// ===================== 2. Courses & Tasks =====================
function renderCoursesPage() {
  const cl = $('#courses-list');
  if (state.courses.length === 0) {
    cl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📚</div>هنوز درسی اضافه نشده.</div>`;
  } else {
    cl.innerHTML = state.courses.map((c) => `
      <div class="course-item">
        <div style="display:flex;align-items:center;gap:10px;min-width:0">
          <span class="course-dot" style="background:${c.color}"></span>
          <div style="min-width:0">
            <div style="font-size:13px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</div>
            <div style="font-size:11px;color:var(--text-muted)">${esc(c.instructor)}</div>
          </div>
        </div>
        <button type="button" onclick="deleteCourse('${c.id}')" class="course-delete-btn" title="حذف">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>`).join('');
  }

  // Populate course select
  const cs = $('#task-course');
  cs.innerHTML = state.courses.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');

  // Filter tasks
  const filtered = state.tasks.filter((t) => {
    if (state.taskFilter === 'pending') return !t.completed;
    if (state.taskFilter === 'completed') return t.completed;
    return true;
  });

  const tl = $('#tasks-list');
  if (filtered.length === 0) {
    tl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">✨</div>تکلیفی با این فیلتر وجود ندارد.</div>`;
  } else {
    tl.innerHTML = filtered.map((t) => taskItemHTML(t, true)).join('');
  }
}

// ===================== CRUD =====================
function toggleTask(id) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t) return;
  t.completed = !t.completed;
  saveState();
  if (state.currentPage === 'dashboard') renderDashboard();
  if (state.currentPage === 'courses') renderCoursesPage();
  showToast(t.completed ? 'آفرین! تکلیف انجام شد 🎉' : 'تکلیف به حالت در انتظار برگشت', t.completed ? '✅' : '↩️');
}

function deleteTask(id) {
  state.tasks = state.tasks.filter((t) => t.id !== id);
  saveState();
  if (state.currentPage === 'courses') renderCoursesPage();
  if (state.currentPage === 'dashboard') renderDashboard();
  showToast('تکلیف حذف شد', '🗑️');
}

function deleteCourse(id) {
  state.courses = state.courses.filter((c) => c.id !== id);
  state.tasks = state.tasks.filter((t) => t.courseId !== id);
  saveState();
  renderCoursesPage();
  showToast('درس و تکالیف مرتبط حذف شدند', '🗑️');
}

function focusOnTask(id) {
  navigateTo('focus');
  const sel = $('#focus-task-select');
  if (sel) { sel.value = id; updateFocusInfo(); }
}

function quickStartFocus() {
  navigateTo('focus');
  startTimer();
}

// ===================== 3. Focus / Pomodoro =====================
function renderFocusPage() {
  const sel = $('#focus-task-select');
  const prev = sel.value;
  const pending = state.tasks.filter((t) => !t.completed);
  sel.innerHTML = (pending.length > 0
    ? pending.map((t) => `<option value="${t.id}">${esc(t.title)} — ${esc(getCourse(t.courseId).name)}</option>`).join('')
    : '') + `<option value="">مطالعه آزاد</option>`;
  if (prev && [...sel.options].some((o) => o.value === prev)) sel.value = prev;
  updateFocusInfo();
  renderRecentSessions();
  updateTimerUI();
}

function updateFocusInfo() {
  const id = $('#focus-task-select').value;
  const el = $('#focus-selected-info');
  const task = state.tasks.find((t) => t.id === id);
  if (!task) {
    el.innerHTML = 'حالت <strong>مطالعه آزاد</strong> — زمان صرف‌شده به اولین درس تعریف‌شده اضافه می‌شود.';
    return;
  }
  const c = getCourse(task.courseId);
  el.innerHTML = `درس: <strong style="color:${c.color}">${esc(c.name)}</strong> · ددلاین: <strong>${formatPersianDate(task.dueDate)}</strong>`;
}

function renderRecentSessions() {
  const el = $('#recent-sessions-list');
  const recent = [...state.sessions].reverse().slice(0, 8);
  if (recent.length === 0) {
    el.innerHTML = `<div class="empty-state" style="padding:16px"><div class="empty-state-icon">🕐</div>هنوز جلسه‌ای ثبت نشده.</div>`;
    return;
  }
  el.innerHTML = recent.map((s) => {
    const c = getCourse(s.courseId);
    const t = state.tasks.find((x) => x.id === s.taskId);
    return `
      <div class="session-item">
        <div style="min-width:0">
          <div style="font-size:12px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t ? t.title : c.name)}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px">${esc(c.name)} · ${PERSIAN_DAYS[s.dayIndex] || 'امروز'}</div>
        </div>
        <span class="session-minutes">${toFa(s.minutes)} دقیقه</span>
      </div>`;
  }).join('');
}

function updateTimerUI() {
  const totalSec = state.timer.mode === 'focus' ? FOCUS_DURATION_SEC : BREAK_DURATION_SEC;
  const formatted = formatTimer(state.timer.remainingSec);

  $('#timer-display').textContent = formatted;
  $('#dashboard-timer-preview').textContent = formatted;
  $('#timer-mode-label').textContent = state.timer.mode === 'focus' ? 'تمرکز' : 'استراحت';

  const progress = (totalSec - state.timer.remainingSec) / totalSec;
  $('#timer-progress-ring').style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);

  const startBtn = $('#timer-start-btn');
  const pauseBtn = $('#timer-pause-btn');
  const badge = $('#sidebar-timer-badge');

  if (state.timer.isRunning) {
    startBtn.classList.add('hidden');
    pauseBtn.classList.remove('hidden');
    badge.classList.remove('hidden');
  } else {
    startBtn.classList.remove('hidden');
    pauseBtn.classList.add('hidden');
    badge.classList.add('hidden');
  }
}

function switchTimerMode(mode) {
  pauseTimer();
  state.timer.mode = mode;
  state.timer.remainingSec = mode === 'focus' ? FOCUS_DURATION_SEC : BREAK_DURATION_SEC;
  $('#mode-focus-btn').classList.toggle('active', mode === 'focus');
  $('#mode-break-btn').classList.toggle('active', mode === 'break');
  updateTimerUI();
}

function startTimer() {
  if (state.timer.isRunning) return;
  state.timer.isRunning = true;
  updateTimerUI();
  state.timer.intervalId = setInterval(() => {
    if (state.timer.remainingSec > 0) {
      state.timer.remainingSec -= 1;
      updateTimerUI();
    } else {
      pauseTimer();
      if (state.timer.mode === 'focus') {
        recordSession(25);
        showToast('۲۵ دقیقه تمرکز ثبت شد! وقت استراحته 🍅', '🎉');
        switchTimerMode('break');
      } else {
        showToast('استراحت تمام شد! آماده دور بعدی؟ 💪', '⏰');
        switchTimerMode('focus');
      }
    }
  }, 1000);
}

function pauseTimer() {
  state.timer.isRunning = false;
  clearInterval(state.timer.intervalId);
  state.timer.intervalId = null;
  updateTimerUI();
}

function resetTimer() {
  pauseTimer();
  state.timer.remainingSec = state.timer.mode === 'focus' ? FOCUS_DURATION_SEC : BREAK_DURATION_SEC;
  updateTimerUI();
}

function recordSession(min) {
  const sel = $('#focus-task-select');
  const taskId = sel ? sel.value : '';
  const task = state.tasks.find((t) => t.id === taskId);
  const courseId = task ? task.courseId : (state.courses[0]?.id || 'c1');
  state.sessions.push({
    id: 's_' + Date.now(),
    courseId,
    taskId: task ? task.id : null,
    minutes: min,
    dayIndex: todayPersianDayIdx(),
    createdAt: new Date().toISOString().split('T')[0],
  });
  saveState();
  renderRecentSessions();
}

function logManualSession() {
  recordSession(25);
  showToast('۲۵ دقیقه مطالعه ثبت شد ✅');
}

// ===================== 4. Analytics =====================
function renderAnalytics() {
  const total = state.tasks.length;
  const done = state.tasks.filter((t) => t.completed).length;
  const pending = total - done;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  $('#analytics-completion-badge').textContent = `${toFa(pct)}٪`;

  const emoji = $('#motivational-emoji');
  const title = $('#motivational-title');
  const text = $('#motivational-text');

  if (pct >= 75) {
    emoji.textContent = '🏆';
    title.textContent = 'فوق‌العاده!';
    text.textContent = `${toFa(pct)}٪ تکالیف ترم را انجام داده‌اید. با همین ریتم، پایان ترمی بدون استرس خواهید داشت!`;
  } else if (pct >= 40) {
    emoji.textContent = '🚀';
    title.textContent = 'در مسیر درست!';
    text.textContent = `${toFa(pct)}٪ تکالیف تمام شده. یک جلسه پومودورو دیگر شما را به هدف نزدیک‌تر می‌کند.`;
  } else {
    emoji.textContent = '🌱';
    title.textContent = 'شروع قدرتمند بسازید!';
    text.textContent = 'هر کار بزرگ با یک چرخه ۲۵ دقیقه‌ای آغاز می‌شود. همین حالا شروع کنید.';
  }

  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(148,163,184,0.15)';

  // Weekly hours
  const weeklyHours = [0, 0, 0, 0, 0, 0, 0];
  state.sessions.forEach((s) => { weeklyHours[s.dayIndex ?? 0] += s.minutes / 60; });

  if (state.charts.weekly) state.charts.weekly.destroy();
  state.charts.weekly = new Chart($('#weekly-hours-chart').getContext('2d'), {
    type: 'bar',
    data: {
      labels: PERSIAN_DAYS,
      datasets: [{
        label: 'ساعت',
        data: weeklyHours.map((h) => +h.toFixed(2)),
        backgroundColor: (ctx) => {
          const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, ctx.chart.height);
          g.addColorStop(0, isDark ? '#818cf8' : '#6366f1');
          g.addColorStop(1, isDark ? 'rgba(129,140,248,0.2)' : 'rgba(99,102,241,0.15)');
          return g;
        },
        borderRadius: 10,
        maxBarThickness: 40,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { titleFont: { family: 'Vazirmatn' }, bodyFont: { family: 'Vazirmatn' } } },
      scales: {
        x: { ticks: { color: textColor, font: { family: 'Vazirmatn', weight: 600 } }, grid: { display: false }, border: { display: false } },
        y: { beginAtZero: true, ticks: { color: textColor, font: { family: 'Vazirmatn' } }, grid: { color: gridColor }, border: { display: false } },
      },
    },
  });

  // Doughnut
  if (state.charts.status) state.charts.status.destroy();
  state.charts.status = new Chart($('#tasks-status-chart').getContext('2d'), {
    type: 'doughnut',
    data: {
      labels: ['تکمیل‌شده', 'باقیمانده'],
      datasets: [{
        data: [done, pending],
        backgroundColor: [isDark ? '#34d399' : '#10b981', isDark ? '#fbbf24' : '#f59e0b'],
        borderWidth: 0, hoverOffset: 8,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '72%',
      plugins: {
        legend: { position: 'bottom', labels: { color: textColor, font: { family: 'Vazirmatn', size: 13, weight: 600 }, padding: 20, usePointStyle: true, pointStyleWidth: 10 } },
        tooltip: { titleFont: { family: 'Vazirmatn' }, bodyFont: { family: 'Vazirmatn' } },
      },
    },
  });
}

// ===================== Init =====================
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  initTheme();

  // Splash
  setTimeout(() => {
    $('#splash').classList.add('hidden');
    $('#app').classList.add('visible');
  }, 1400);

  // Default due date
  const dd = new Date();
  dd.setDate(dd.getDate() + 2);
  $('#task-due').value = dd.toISOString().split('T')[0];

  // Nav
  $$('.nav-item').forEach((b) => b.addEventListener('click', () => navigateTo(b.dataset.page)));

  // Mobile sidebar
  $('#mobile-menu-btn').addEventListener('click', openMobileSidebar);
  $('#close-sidebar-btn').addEventListener('click', closeMobileSidebar);
  $('#sidebar-backdrop').addEventListener('click', closeMobileSidebar);

  // Theme
  $('#theme-toggle').addEventListener('click', toggleTheme);
  $('#theme-toggle-mobile').addEventListener('click', toggleTheme);

  // Reset demo
  $('#reset-demo-btn').addEventListener('click', () => {
    const seed = getSeedData();
    state.courses = seed.courses;
    state.tasks = seed.tasks;
    state.sessions = seed.sessions;
    saveState();
    navigateTo(state.currentPage);
    showToast('داده‌های نمونه بازنشانی شدند', '↺');
  });

  // Color picker
  $$('.color-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      $$('.color-dot').forEach((d) => d.classList.remove('active'));
      dot.classList.add('active');
      state.selectedColor = dot.dataset.color;
    });
  });

  // Add course
  $('#course-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#course-name').value.trim();
    const instructor = $('#course-instructor').value.trim();
    if (!name || !instructor) return;
    state.courses.push({ id: 'c_' + Date.now(), name, instructor, color: state.selectedColor });
    saveState();
    e.target.reset();
    renderCoursesPage();
    showToast(`درس «${name}» اضافه شد`);
  });

  // Add task
  $('#task-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = $('#task-title').value.trim();
    const courseId = $('#task-course').value;
    const priority = $('#task-priority').value;
    const dueDate = $('#task-due').value;
    if (!title || !courseId) return;
    state.tasks.unshift({ id: 't_' + Date.now(), title, courseId, priority, dueDate, completed: false });
    saveState();
    $('#task-title').value = '';
    renderCoursesPage();
    showToast('تکلیف جدید ثبت شد ✨');
  });

  // Filter tabs
  $$('.filter-tab').forEach((b) => {
    b.addEventListener('click', () => {
      $$('.filter-tab').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      state.taskFilter = b.dataset.filter;
      renderCoursesPage();
    });
  });

  // Focus select
  $('#focus-task-select').addEventListener('change', updateFocusInfo);

  // Initial render
  renderDashboard();
  updateTimerUI();
});
