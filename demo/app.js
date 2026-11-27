// کلیدهای ذخیره‌سازی محلی
const STORAGE_KEYS = {
  COURSES: 'uniflow_courses_v1',
  TASKS: 'uniflow_tasks_v1',
  SESSIONS: 'uniflow_sessions_v1',
  THEME: 'uniflow_theme_v1',
};

const FOCUS_DURATION_SEC = 25 * 60;
const BREAK_DURATION_SEC = 5 * 60;
const RING_CIRCUMFERENCE = 2 * Math.PI * 96; // 603.19

const PERSIAN_DAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];

// داده‌های نمونه پیش‌فرض (Seed Data) برای اولین اجرا
function getSeedData() {
  const today = new Date();
  const addDays = (days) => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  const courses = [
    { id: 'c1', name: 'مهندسی نرم‌افزار', instructor: 'دکتر رضایی', color: '#4f46e5' },
    { id: 'c2', name: 'هوش مصنوعی', instructor: 'دکتر محمدی', color: '#0ea5e9' },
    { id: 'c3', name: 'طراحی الگوریتم', instructor: 'دکتر کریمی', color: '#10b981' },
    { id: 'c4', name: 'پایگاه داده‌ها', instructor: 'دکتر حسینی', color: '#f59e0b' },
  ];

  const tasks = [
    {
      id: 't1',
      title: 'تدوین سند نیازمندی‌ها و نمودار معماری ترمیار',
      courseId: 'c1',
      dueDate: addDays(2),
      priority: 'high',
      completed: false,
    },
    {
      id: 't2',
      title: 'پیاده‌سازی جست‌وجوی *A در پایتون',
      courseId: 'c2',
      dueDate: addDays(4),
      priority: 'high',
      completed: false,
    },
    {
      id: 't3',
      title: 'حل سری تمرین سوم برنامه‌ریزی پویا (DP)',
      courseId: 'c3',
      dueDate: addDays(1),
      priority: 'medium',
      completed: false,
    },
    {
      id: 't4',
      title: 'طراحی نمودار ER پروژه فروشگاه اینترنتی',
      courseId: 'c4',
      dueDate: addDays(-1),
      priority: 'medium',
      completed: true,
    },
    {
      id: 't5',
      title: 'مرور اسلایدهای فصل دوم UML',
      courseId: 'c1',
      dueDate: addDays(-2),
      priority: 'low',
      completed: true,
    },
  ];

  // جلسات مطالعه نمونه در روزهای مختلف هفته (شنبه=0 تا جمعه=6)
  const sessions = [
    { id: 's1', courseId: 'c1', taskId: 't1', minutes: 75, dayIndex: 0, createdAt: addDays(-4) },
    { id: 's2', courseId: 'c2', taskId: 't2', minutes: 50, dayIndex: 1, createdAt: addDays(-3) },
    { id: 's3', courseId: 'c3', taskId: 't3', minutes: 100, dayIndex: 2, createdAt: addDays(-2) },
    { id: 's4', courseId: 'c4', taskId: 't4', minutes: 50, dayIndex: 3, createdAt: addDays(-1) },
    { id: 's5', courseId: 'c1', taskId: 't5', minutes: 60, dayIndex: 4, createdAt: addDays(0) },
  ];

  return { courses, tasks, sessions };
}

// وضعیت برنامه
const state = {
  courses: [],
  tasks: [],
  sessions: [],
  currentPage: 'dashboard',
  taskFilter: 'all',
  selectedColor: '#4f46e5',
  timer: {
    mode: 'focus',
    remainingSec: FOCUS_DURATION_SEC,
    isRunning: false,
    intervalId: null,
  },
  charts: {
    weekly: null,
    status: null,
  },
};

// تبدیل اعداد انگلیسی به فارسی
function toFaNum(val) {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
}

// فرمت تاریخ میلادی به شمسی خوانا با Intl
function formatPersianDate(isoDate) {
  if (!isoDate) return 'بدون تاریخ';
  const date = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('fa-IR', {
    month: 'long',
    day: 'numeric',
  }).format(date);
}

// محاسبه اندیس روز هفته ایرانی (شنبه = 0 ... جمعه = 6)
function getTodayPersianDayIndex() {
  const jsDay = new Date().getDay(); // 0=Sun ... 6=Sat
  return (jsDay + 1) % 7;
}

// ذخیره و بارگذاری از localStorage
function loadState() {
  const rawCourses = localStorage.getItem(STORAGE_KEYS.COURSES);
  const rawTasks = localStorage.getItem(STORAGE_KEYS.TASKS);
  const rawSessions = localStorage.getItem(STORAGE_KEYS.SESSIONS);

  if (!rawCourses || !rawTasks || !rawSessions) {
    const seed = getSeedData();
    state.courses = seed.courses;
    state.tasks = seed.tasks;
    state.sessions = seed.sessions;
    saveState();
  } else {
    state.courses = JSON.parse(rawCourses);
    state.tasks = JSON.parse(rawTasks);
    state.sessions = JSON.parse(rawSessions);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.COURSES, JSON.stringify(state.courses));
  localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(state.tasks));
  localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(state.sessions));
}

// نمایش Toast
let toastTimer = null;
function showToast(message, icon = '✅') {
  const toast = document.getElementById('toast');
  document.getElementById('toast-message').textContent = message;
  document.getElementById('toast-icon').textContent = icon;
  toast.classList.remove('hidden');
  toast.classList.add('flex');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('hidden');
    toast.classList.remove('flex');
  }, 3000);
}

// مدیریت تم روشن / تاریک
function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  applyTheme(saved);
}

function applyTheme(theme) {
  const root = document.documentElement;
  const label = document.getElementById('theme-label');
  if (theme === 'dark') {
    root.classList.add('dark');
    if (label) label.textContent = '🌙 تاریک';
  } else {
    root.classList.remove('dark');
    if (label) label.textContent = '☀️ روشن';
  }
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
  if (state.currentPage === 'analytics') {
    renderAnalytics();
  }
}

function toggleTheme() {
  const isDark = document.documentElement.classList.contains('dark');
  applyTheme(isDark ? 'light' : 'dark');
}

// ناوبری بین ۴ صفحه
function navigateTo(pageName) {
  state.currentPage = pageName;
  document.querySelectorAll('.page-section').forEach((sec) => sec.classList.add('hidden'));
  document.getElementById(`page-${pageName}`).classList.remove('hidden');

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.page === pageName);
  });

  // بستن منوی موبایل در صورت باز بودن
  closeMobileSidebar();

  if (pageName === 'dashboard') renderDashboard();
  if (pageName === 'courses') renderCoursesPage();
  if (pageName === 'focus') renderFocusPage();
  if (pageName === 'analytics') renderAnalytics();
}

function closeMobileSidebar() {
  document.getElementById('sidebar').classList.add('translate-x-full');
  document.getElementById('sidebar-backdrop').classList.add('hidden');
}

// برچسب اولویت
function getPriorityBadge(priority) {
  const map = {
    high: { text: 'فوری', cls: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400' },
    medium: { text: 'متوسط', cls: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400' },
    low: { text: 'عادی', cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' },
  };
  return map[priority] || map.medium;
}

function getCourseById(id) {
  return state.courses.find((c) => c.id === id) || { name: 'عمومی', color: '#64748b', instructor: '' };
}

// ۱. رندر داشبورد
function renderDashboard() {
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((t) => t.completed).length;
  const pendingTasks = totalTasks - completedTasks;
  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const totalMinutes = state.sessions.reduce((sum, s) => sum + s.minutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  document.getElementById('stat-courses-count').textContent = toFaNum(state.courses.length);
  document.getElementById('stat-pending-count').textContent = toFaNum(pendingTasks);
  document.getElementById('stat-progress-percent').textContent = `${toFaNum(progressPct)}٪`;
  document.getElementById('stat-progress-bar').style.width = `${progressPct}%`;
  document.getElementById('stat-study-hours').textContent = `${toFaNum(totalHours)} ساعت`;
  document.getElementById('stat-sessions-count').textContent = `${toFaNum(state.sessions.length)} جلسه تمرکز ثبت‌شده`;

  // نمایش ۴ تکلیف نزدیک به ددلاین (انجام‌نشده‌ها در اولویت)
  const upcoming = [...state.tasks]
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return (a.dueDate || '').localeCompare(b.dueDate || '');
    })
    .slice(0, 5);

  const listEl = document.getElementById('dashboard-upcoming-list');
  if (upcoming.length === 0) {
    listEl.innerHTML = `<div class="text-center py-8 text-sm text-slate-400">هنوز تکلیفی ثبت نشده است. از بخش دروس و تکالیف اضافه کنید.</div>`;
    return;
  }

  listEl.innerHTML = upcoming
    .map((task) => {
      const course = getCourseById(task.courseId);
      const prio = getPriorityBadge(task.priority);
      return `
        <div class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-indigo-200 dark:hover:border-indigo-800 transition-colors">
          <div class="flex items-center gap-3 min-w-0">
            <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTask('${task.id}')" class="w-4 h-4 accent-indigo-600 rounded cursor-pointer shrink-0" />
            <div class="min-w-0">
              <div class="text-sm font-semibold truncate ${task.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'}">${escapeHtml(task.title)}</div>
              <div class="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
                <span class="inline-flex items-center gap-1">
                  <span class="w-2 h-2 rounded-full" style="background:${course.color}"></span>
                  ${escapeHtml(course.name)}
                </span>
                <span>•</span>
                <span>مهلت: ${formatPersianDate(task.dueDate)}</span>
              </div>
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${prio.cls}">${prio.text}</span>
        </div>
      `;
    })
    .join('');
}

// ۲. رندر صفحه دروس و تکالیف
function renderCoursesPage() {
  // لیست دروس
  const coursesEl = document.getElementById('courses-list');
  if (state.courses.length === 0) {
    coursesEl.innerHTML = `<div class="text-xs text-slate-400 py-3">هنوز درسی اضافه نشده است.</div>`;
  } else {
    coursesEl.innerHTML = state.courses
      .map(
        (c) => `
        <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-3 h-3 rounded-full shrink-0" style="background:${c.color}"></span>
            <div class="min-w-0">
              <div class="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">${escapeHtml(c.name)}</div>
              <div class="text-xs text-slate-500 dark:text-slate-400 truncate">${escapeHtml(c.instructor)}</div>
            </div>
          </div>
          <button type="button" onclick="deleteCourse('${c.id}')" class="text-xs text-slate-400 hover:text-rose-500 px-2 py-1" title="حذف درس">🗑️</button>
        </div>
      `
      )
      .join('');
  }

  // پر کردن select درس در فرم تکلیف
  const courseSelect = document.getElementById('task-course');
  courseSelect.innerHTML = state.courses
    .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
    .join('');

  // فیلتر کردن تکالیف
  const filteredTasks = state.tasks.filter((t) => {
    if (state.taskFilter === 'pending') return !t.completed;
    if (state.taskFilter === 'completed') return t.completed;
    return true;
  });

  const tasksEl = document.getElementById('tasks-list');
  if (filteredTasks.length === 0) {
    tasksEl.innerHTML = `<div class="text-center py-8 text-sm text-slate-400">تکلیفی با این فیلتر وجود ندارد.</div>`;
    return;
  }

  tasksEl.innerHTML = filteredTasks
    .map((task) => {
      const course = getCourseById(task.courseId);
      const prio = getPriorityBadge(task.priority);
      return `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
          <div class="flex items-start gap-3 min-w-0">
            <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTask('${task.id}')" class="mt-1 w-4 h-4 accent-indigo-600 rounded cursor-pointer shrink-0" />
            <div class="min-w-0">
              <div class="text-sm font-bold ${task.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'}">${escapeHtml(task.title)}</div>
              <div class="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span class="inline-flex items-center gap-1 font-medium">
                  <span class="w-2 h-2 rounded-full" style="background:${course.color}"></span>
                  ${escapeHtml(course.name)}
                </span>
                <span>•</span>
                <span>ددلاین: ${formatPersianDate(task.dueDate)}</span>
                <span class="px-2 py-0.5 rounded-md text-[11px] font-bold ${prio.cls}">${prio.text}</span>
              </div>
            </div>
          </div>
          <div class="flex items-center gap-2 self-end sm:self-center shrink-0">
            ${
              !task.completed
                ? `<button type="button" onclick="focusOnTask('${task.id}')" class="px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 text-xs font-semibold">⏱️ تمرکز</button>`
                : ''
            }
            <button type="button" onclick="deleteTask('${task.id}')" class="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold">حذف</button>
          </div>
        </div>
      `;
    })
    .join('');
}

// عملیات CRUD دروس و تکالیف
function toggleTask(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;
  task.completed = !task.completed;
  saveState();
  if (state.currentPage === 'dashboard') renderDashboard();
  if (state.currentPage === 'courses') renderCoursesPage();
  showToast(task.completed ? 'آفرین! تکلیف انجام شد' : 'تکلیف به حالت در انتظار برگشت');
}

function deleteTask(taskId) {
  state.tasks = state.tasks.filter((t) => t.id !== taskId);
  saveState();
  renderCoursesPage();
  showToast('تکلیف حذف شد', '🗑️');
}

function deleteCourse(courseId) {
  state.courses = state.courses.filter((c) => c.id !== courseId);
  state.tasks = state.tasks.filter((t) => t.courseId !== courseId);
  saveState();
  renderCoursesPage();
  showToast('درس و تکالیف مرتبط حذف شدند', '🗑️');
}

function focusOnTask(taskId) {
  navigateTo('focus');
  const select = document.getElementById('focus-task-select');
  if (select) {
    select.value = taskId;
    updateSelectedFocusInfo();
  }
}

function quickStartFocus() {
  navigateTo('focus');
  startTimer();
}

// ۳. صفحه اتاق تمرکز (پومودورو)
function renderFocusPage() {
  const select = document.getElementById('focus-task-select');
  const prevVal = select.value;
  const pending = state.tasks.filter((t) => !t.completed);

  if (pending.length === 0) {
    select.innerHTML = `<option value="">مطالعه آزاد (بدون تکلیف مشخص)</option>`;
  } else {
    select.innerHTML =
      pending
        .map((t) => {
          const course = getCourseById(t.courseId);
          return `<option value="${t.id}">${escapeHtml(t.title)} — (${escapeHtml(course.name)})</option>`;
        })
        .join('') + `<option value="">مطالعه آزاد</option>`;
  }

  if (prevVal && [...select.options].some((o) => o.value === prevVal)) {
    select.value = prevVal;
  }

  updateSelectedFocusInfo();
  renderRecentSessions();
  updateTimerUI();
}

function updateSelectedFocusInfo() {
  const taskId = document.getElementById('focus-task-select').value;
  const infoEl = document.getElementById('focus-selected-info');
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) {
    infoEl.textContent = 'حالت مطالعه آزاد انتخاب شده است.';
    return;
  }
  const course = getCourseById(task.courseId);
  infoEl.innerHTML = `درس مرتبط: <strong style="color:${course.color}">${escapeHtml(course.name)}</strong> • ددلاین: ${formatPersianDate(task.dueDate)}`;
}

function renderRecentSessions() {
  const el = document.getElementById('recent-sessions-list');
  const recent = [...state.sessions].reverse().slice(0, 6);
  if (recent.length === 0) {
    el.innerHTML = `<div class="text-xs text-slate-400">هنوز جلسه‌ای ثبت نشده است.</div>`;
    return;
  }
  el.innerHTML = recent
    .map((s) => {
      const course = getCourseById(s.courseId);
      const task = state.tasks.find((t) => t.id === s.taskId);
      return `
        <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
          <div class="min-w-0">
            <div class="font-bold text-slate-700 dark:text-slate-200 truncate">${escapeHtml(task ? task.title : course.name)}</div>
            <div class="text-slate-400 mt-0.5">${escapeHtml(course.name)} • ${PERSIAN_DAYS[s.dayIndex] || 'امروز'}</div>
          </div>
          <span class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 font-bold shrink-0">${toFaNum(s.minutes)} دقیقه</span>
        </div>
      `;
    })
    .join('');
}

function formatTimer(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateTimerUI() {
  const totalSec = state.timer.mode === 'focus' ? FOCUS_DURATION_SEC : BREAK_DURATION_SEC;
  const formatted = formatTimer(state.timer.remainingSec);

  document.getElementById('timer-display').textContent = formatted;
  document.getElementById('dashboard-timer-preview').textContent = formatted;
  document.getElementById('timer-mode-label').textContent =
    state.timer.mode === 'focus' ? 'زمان تمرکز' : 'زمان استراحت';

  const progress = (totalSec - state.timer.remainingSec) / totalSec;
  const offset = RING_CIRCUMFERENCE * progress;
  document.getElementById('timer-progress-ring').style.strokeDashoffset = offset;

  const startBtn = document.getElementById('timer-start-btn');
  const pauseBtn = document.getElementById('timer-pause-btn');
  const badge = document.getElementById('sidebar-timer-badge');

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

  const focusBtn = document.getElementById('mode-focus-btn');
  const breakBtn = document.getElementById('mode-break-btn');
  const activeCls = 'px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm transition-all';
  const idleCls = 'px-5 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 transition-all';

  focusBtn.className = mode === 'focus' ? activeCls : idleCls;
  breakBtn.className = mode === 'break' ? activeCls : idleCls;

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
        recordStudySession(25);
        showToast('چای یا استراحت کوتاه! ۲۵ دقیقه تمرکز ثبت شد 🎉', '🍅');
        switchTimerMode('break');
      } else {
        showToast('زمان استراحت تمام شد! آماده دور بعدی هستید؟', '⏰');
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

function recordStudySession(minutes) {
  const select = document.getElementById('focus-task-select');
  const taskId = select ? select.value : '';
  const task = state.tasks.find((t) => t.id === taskId);
  const courseId = task ? task.courseId : state.courses[0]?.id || 'c1';

  state.sessions.push({
    id: 's_' + Date.now(),
    courseId,
    taskId: task ? task.id : null,
    minutes,
    dayIndex: getTodayPersianDayIndex(),
    createdAt: new Date().toISOString().split('T')[0],
  });
  saveState();
  renderRecentSessions();
}

function logManualSession() {
  recordStudySession(25);
  showToast('۲۵ دقیقه مطالعه با موفقیت در آمار شما ثبت شد ✅');
}

// ۴. صفحه گزارش و آمار (Chart.js)
function renderAnalytics() {
  const total = state.tasks.length;
  const completed = state.tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  document.getElementById('analytics-completion-badge').textContent = `${toFaNum(pct)}٪`;

  const emojiEl = document.getElementById('motivational-emoji');
  const titleEl = document.getElementById('motivational-title');
  const textEl = document.getElementById('motivational-text');

  if (pct >= 75) {
    emojiEl.textContent = '🏆';
    titleEl.textContent = 'فوق‌العاده عمل کردید!';
    textEl.textContent = `شما ${toFaNum(pct)}٪ تکالیف ترم را با موفقیت انجام داده‌اید. با همین ریتم، پایان ترم بدون استرسی خواهید داشت!`;
  } else if (pct >= 40) {
    emojiEl.textContent = '🚀';
    titleEl.textContent = 'در مسیر درستی هستید!';
    textEl.textContent = `تا اینجا ${toFaNum(pct)}٪ از تکالیف را تمام کرده‌اید. یک جلسه پومودورو دیگر شما را به هدف نزدیک‌تر می‌کند.`;
  } else {
    emojiEl.textContent = '🌱';
    titleEl.textContent = 'شروع قدرتمند بسازید!';
    textEl.textContent = 'هر کار بزرگ با یک چرخه ۲۵ دقیقه‌ای شروع می‌شود. همین حالا یکی از تکالیف فوری را انتخاب کنید.';
  }

  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.2)';

  // محاسبه ساعات مطالعه در ۷ روز هفته
  const weeklyHours = [0, 0, 0, 0, 0, 0, 0];
  state.sessions.forEach((s) => {
    const idx = typeof s.dayIndex === 'number' ? s.dayIndex : 0;
    weeklyHours[idx] += s.minutes / 60;
  });

  if (state.charts.weekly) state.charts.weekly.destroy();
  const weeklyCtx = document.getElementById('weekly-hours-chart').getContext('2d');
  state.charts.weekly = new Chart(weeklyCtx, {
    type: 'bar',
    data: {
      labels: PERSIAN_DAYS,
      datasets: [
        {
          label: 'ساعت مطالعه',
          data: weeklyHours.map((h) => Number(h.toFixed(2))),
          backgroundColor: '#4f46e5',
          borderRadius: 8,
          maxBarThickness: 36,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        x: {
          ticks: { color: textColor, font: { family: 'Vazirmatn' } },
          grid: { display: false },
        },
        y: {
          beginAtZero: true,
          ticks: { color: textColor, font: { family: 'Vazirmatn' } },
          grid: { color: gridColor },
        },
      },
    },
  });

  if (state.charts.status) state.charts.status.destroy();
  const statusCtx = document.getElementById('tasks-status-chart').getContext('2d');
  state.charts.status = new Chart(statusCtx, {
    type: 'doughnut',
    data: {
      labels: ['تکمیل‌شده', 'باقیمانده'],
      datasets: [
        {
          data: [completed, pending],
          backgroundColor: ['#10b981', '#f59e0b'],
          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: textColor,
            font: { family: 'Vazirmatn', size: 13 },
            padding: 16,
          },
        },
      },
    },
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// راه‌اندازی رویدادها هنگام بارگذاری صفحه
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  initTheme();

  // تنظیم تاریخ پیش‌فرض فرم تکلیف روی ۲ روز آینده
  const defaultDue = new Date();
  defaultDue.setDate(defaultDue.getDate() + 2);
  document.getElementById('task-due').value = defaultDue.toISOString().split('T')[0];

  // رویدادهای منو
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.page));
  });

  // منوی موبایل
  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('translate-x-full');
    document.getElementById('sidebar-backdrop').classList.remove('hidden');
  });
  document.getElementById('close-sidebar-btn').addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

  // تغییر تم
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  document.getElementById('theme-toggle-mobile').addEventListener('click', toggleTheme);

  // بازنشانی داده‌های نمونه
  document.getElementById('reset-demo-btn').addEventListener('click', () => {
    const seed = getSeedData();
    state.courses = seed.courses;
    state.tasks = seed.tasks;
    state.sessions = seed.sessions;
    saveState();
    navigateTo(state.currentPage);
    showToast('داده‌های نمونه با موفقیت بازنشانی شدند', '↺');
  });

  // انتخاب رنگ درس
  document.querySelectorAll('.color-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('.color-dot').forEach((d) => d.classList.remove('active'));
      dot.classList.add('active');
      state.selectedColor = dot.dataset.color;
    });
  });

  // ثبت درس جدید
  document.getElementById('course-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('course-name').value.trim();
    const instructor = document.getElementById('course-instructor').value.trim();
    if (!name || !instructor) return;

    state.courses.push({
      id: 'c_' + Date.now(),
      name,
      instructor,
      color: state.selectedColor,
    });
    saveState();
    e.target.reset();
    renderCoursesPage();
    showToast(`درس «${name}» اضافه شد`);
  });

  // ثبت تکلیف جدید
  document.getElementById('task-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('task-title').value.trim();
    const courseId = document.getElementById('task-course').value;
    const priority = document.getElementById('task-priority').value;
    const dueDate = document.getElementById('task-due').value;
    if (!title || !courseId) return;

    state.tasks.unshift({
      id: 't_' + Date.now(),
      title,
      courseId,
      priority,
      dueDate,
      completed: false,
    });
    saveState();
    document.getElementById('task-title').value = '';
    renderCoursesPage();
    showToast('تکلیف جدید ثبت شد');
  });

  // فیلتر تکالیف
  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.taskFilter = btn.dataset.filter;
      renderCoursesPage();
    });
  });

  // تغییر تکلیف انتخاب‌شده در اتاق تمرکز
  document.getElementById('focus-task-select').addEventListener('change', updateSelectedFocusInfo);

  // رندر اولیه
  renderDashboard();
  updateTimerUI();
});
