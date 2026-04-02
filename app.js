const STORAGE_KEY = 'reset-os-v3';
const CHECKS = [
  { key: 'noPhone', label: 'No phone first hour' },
  { key: 'hardFirst', label: 'Hardest task started first' },
  { key: 'taskDone', label: 'Main task done' },
  { key: 'bodyDone', label: 'Body task done' },
  { key: 'reelsControlled', label: 'Reels controlled' },
  { key: 'sleptOnTime', label: 'Slept on time' }
];

const defaultState = () => ({
  settings: {
    userName: '',
    accentTheme: 'blue',
    resetLength: 14
  },
  anchors: {
    morning: 'Today I will choose action over escape.',
    night: 'Did I respect myself today?',
    antiScroll: 'Scrolling will make me hate myself more. Action will calm me down.'
  },
  rules: [
    'No reels/short videos in the morning',
    'No phone for the first 1 hour after waking',
    'Write my top task and start it early',
    'Move my body daily',
    'Sleep at a fixed time'
  ],
  days: Array.from({ length: 14 }, (_, i) => ({
    day: i + 1,
    date: '',
    mode: 'Normal',
    mainTask: '',
    bodyTask: 'Walk',
    lifeTask: 'Clean room',
    note: '',
    checks: Object.fromEntries(CHECKS.map(c => [c.key, false]))
  }))
});

let state = loadState();
let saveTimer = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return deepMerge(defaultState(), parsed);
  } catch {
    return defaultState();
  }
}

function deepMerge(base, incoming) {
  if (Array.isArray(base)) return incoming || base;
  const out = { ...base };
  for (const key of Object.keys(incoming || {})) {
    if (base[key] && typeof base[key] === 'object' && !Array.isArray(base[key])) {
      out[key] = deepMerge(base[key], incoming[key]);
    } else {
      out[key] = incoming[key];
    }
  }
  return out;
}

function setSaveStatus(text, cls = '') {
  const el = document.getElementById('saveStatus');
  el.textContent = text;
  el.className = `save-status ${cls}`.trim();
}

function saveState(manual = false) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    setSaveStatus(manual ? 'Saved just now' : 'Saved');
  } catch {
    setSaveStatus('Save failed', 'error');
  }
}

function scheduleSave() {
  setSaveStatus('Saving...', 'saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveState(false), 250);
}

function resultLabel(score) {
  if (score >= 5) return 'WIN';
  if (score >= 3) return 'OK';
  return 'FIX';
}

function dayScore(day) {
  return CHECKS.reduce((sum, item) => sum + (day.checks[item.key] ? 1 : 0), 0);
}

function totalScore() {
  return state.days.reduce((s, d) => s + dayScore(d), 0);
}

function usedDays() {
  return state.days.filter(d => d.date || d.mainTask || Object.values(d.checks).some(Boolean));
}

function computeStreaks() {
  let streak = 0, best = 0;
  for (const day of state.days) {
    const active = dayScore(day) >= 5;
    if (active) {
      streak += 1;
      best = Math.max(best, streak);
    } else if (day.date || day.mainTask || Object.values(day.checks).some(Boolean)) {
      streak = 0;
    }
  }
  return { current: streak, best };
}

function todayIndex() {
  const used = usedDays().length;
  return Math.min(used, state.days.length - 1);
}

function bindNav() {
  document.querySelectorAll('.nav-item, .jump').forEach(btn => {
    btn.addEventListener('click', () => showScreen(btn.dataset.screen));
  });
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.screen === id));
  const titles = {
    dashboard: ['Dashboard', 'Your reset, in one clean system.'],
    today: ['Today', 'Fast daily entry with almost no friction.'],
    quicklog: ['Quick Log', 'See the whole reset in one table.'],
    rules: ['Rules', 'Edit your standards and anchor lines.'],
    settings: ['Settings', 'Theme, save, import, and safe reset controls.']
  };
  document.getElementById('screenTitle').textContent = titles[id][0];
  document.getElementById('screenSubtitle').textContent = titles[id][1];
}

function applyTheme() {
  const map = {
    blue: '#5b8cff',
    emerald: '#21c58e',
    violet: '#8b6dff',
    crimson: '#ff5f7a'
  };
  document.documentElement.style.setProperty('--accent', map[state.settings.accentTheme] || map.blue);
  document.documentElement.style.setProperty('--accent-soft', `${hexToRgba(map[state.settings.accentTheme] || map.blue, 0.16)}`);
}

function hexToRgba(hex, alpha) {
  const h = hex.replace('#', '');
  const bigint = parseInt(h, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function renderDashboard() {
  const used = usedDays();
  const total = totalScore();
  const avg = used.length ? (total / used.length) : 0;
  const pct = Math.min(100, Math.round((avg / CHECKS.length) * 100));
  document.getElementById('scorePercent').textContent = `${pct}%`;
  document.getElementById('scoreRing').style.background = `conic-gradient(var(--accent) ${pct * 3.6}deg, rgba(255,255,255,0.08) 0deg)`;
  document.getElementById('totalScore').textContent = total;
  document.getElementById('avgScore').textContent = avg.toFixed(1);
  document.getElementById('goodDays').textContent = state.days.filter(d => dayScore(d) >= 5).length;
  const { current, best } = computeStreaks();
  document.getElementById('sidebarStreak').textContent = `${current} days`;
  document.getElementById('streakStat').textContent = `${current} days`;
  document.getElementById('bestStreak').textContent = `${best} days`;
  const last = used[used.length - 1];
  document.getElementById('lastResult').textContent = last ? resultLabel(dayScore(last)) : 'No data';
  const idx = todayIndex();
  document.getElementById('todayDayBadge').textContent = `Day ${idx + 1}`;
  document.getElementById('heroGreeting').textContent = state.settings.userName
    ? `${state.settings.userName}, today you choose action over escape.`
    : 'Today you choose action over escape.';

  const mini = document.getElementById('todayMiniChecklist');
  mini.innerHTML = '';
  CHECKS.forEach(item => {
    const el = document.getElementById('checkItemTemplate').content.firstElementChild.cloneNode(true);
    const currentDay = state.days[idx];
    el.classList.toggle('active', currentDay.checks[item.key]);
    el.querySelector('.check-text').textContent = item.label;
    mini.appendChild(el);
  });
}

function renderToday() {
  const select = document.getElementById('todayDay');
  select.innerHTML = '';
  const length = Number(state.settings.resetLength);
  while (state.days.length < length) {
    state.days.push({
      day: state.days.length + 1, date: '', mode: 'Normal', mainTask: '', bodyTask: 'Walk', lifeTask: 'Clean room', note: '',
      checks: Object.fromEntries(CHECKS.map(c => [c.key, false]))
    });
  }
  if (state.days.length > length) state.days = state.days.slice(0, length);
  state.days.forEach((d, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = `Day ${i + 1}`;
    select.appendChild(opt);
  });
  select.value = String(todayIndex());
  loadTodayFromDay(Number(select.value));
  document.getElementById('todayDatePill').textContent = new Date().toLocaleDateString();
}

function loadTodayFromDay(index) {
  const day = state.days[index];
  document.getElementById('todayDay').value = index;
  document.getElementById('todayMode').value = day.mode;
  document.getElementById('todayMainTask').value = day.mainTask;
  document.getElementById('todayBodyTask').value = day.bodyTask;
  document.getElementById('todayLifeTask').value = day.lifeTask;
  document.getElementById('todayNote').value = day.note;
  renderTodayChecklist(index);
}

function renderTodayChecklist(index) {
  const wrap = document.getElementById('todayChecklist');
  wrap.innerHTML = '';
  const day = state.days[index];
  CHECKS.forEach(item => {
    const el = document.getElementById('checkItemTemplate').content.firstElementChild.cloneNode(true);
    el.classList.toggle('active', day.checks[item.key]);
    el.querySelector('.check-text').textContent = item.label;
    el.addEventListener('click', () => {
      day.checks[item.key] = !day.checks[item.key];
      el.classList.toggle('active', day.checks[item.key]);
      updateTodayScore(index);
      renderQuickLog();
      renderDashboard();
      scheduleSave();
    });
    wrap.appendChild(el);
  });
  updateTodayScore(index);
}

function updateTodayScore(index) {
  const score = dayScore(state.days[index]);
  document.getElementById('todayScore').textContent = `${score} / ${CHECKS.length}`;
  document.getElementById('todayResult').textContent = resultLabel(score);
}

function bindTodayInputs() {
  document.getElementById('todayDay').addEventListener('change', e => loadTodayFromDay(Number(e.target.value)));
  [['todayMode','mode'],['todayMainTask','mainTask'],['todayBodyTask','bodyTask'],['todayLifeTask','lifeTask'],['todayNote','note']].forEach(([id,key]) => {
    document.getElementById(id).addEventListener('input', e => {
      const i = Number(document.getElementById('todayDay').value);
      state.days[i][key] = e.target.value;
      if (!state.days[i].date) state.days[i].date = new Date().toISOString().slice(0,10);
      renderQuickLog();
      renderDashboard();
      scheduleSave();
    });
  });
}

function renderQuickLog() {
  const body = document.getElementById('logTableBody');
  body.innerHTML = '';
  state.days.forEach((day, index) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${index + 1}</td>
      <td><input class="small-input" type="date" value="${day.date}" data-field="date" data-index="${index}"></td>
      <td><input class="small-input" type="text" value="${escapeHtml(day.mainTask)}" data-field="mainTask" data-index="${index}" maxlength="70"></td>
      <td>
        <select class="small-input" data-field="bodyTask" data-index="${index}">
          ${['Walk','Workout','Stretch','Rest'].map(v => `<option ${day.bodyTask===v?'selected':''}>${v}</option>`).join('')}
        </select>
      </td>
      <td>
        <select class="small-input" data-field="lifeTask" data-index="${index}">
          ${['Clean room','Organize desk','Reply important message','Plan tomorrow','Pay / admin task'].map(v => `<option ${day.lifeTask===v?'selected':''}>${v}</option>`).join('')}
        </select>
      </td>
      ${CHECKS.map(c => `<td><input class="cell-check" type="checkbox" data-check="${c.key}" data-index="${index}" ${day.checks[c.key] ? 'checked' : ''}></td>`).join('')}
      <td><span class="score-badge ${scoreClass(dayScore(day))}">${dayScore(day)}</span></td>`;
    body.appendChild(tr);
  });

  body.querySelectorAll('input[data-field], select[data-field]').forEach(el => {
    el.addEventListener('input', e => {
      const i = Number(e.target.dataset.index);
      state.days[i][e.target.dataset.field] = e.target.value;
      if (!state.days[i].date) state.days[i].date = new Date().toISOString().slice(0,10);
      scheduleSave();
      renderDashboard();
      if (Number(document.getElementById('todayDay').value) === i) loadTodayFromDay(i);
    });
  });
  body.querySelectorAll('input[data-check]').forEach(el => {
    el.addEventListener('change', e => {
      const i = Number(e.target.dataset.index);
      state.days[i].checks[e.target.dataset.check] = e.target.checked;
      renderQuickLog();
      renderDashboard();
      if (Number(document.getElementById('todayDay').value) === i) updateTodayScore(i), renderTodayChecklist(i);
      scheduleSave();
    });
  });
}

function scoreClass(score) {
  if (score >= 5) return 'score-good';
  if (score >= 3) return 'score-mid';
  return 'score-low';
}

function escapeHtml(s='') {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"','&quot;');
}

function renderRules() {
  const wrap = document.getElementById('rulesList');
  wrap.innerHTML = '';
  state.rules.forEach((rule, i) => {
    const row = document.createElement('div');
    row.className = 'rule-row';
    row.innerHTML = `<input type="text" value="${escapeHtml(rule)}" maxlength="120" data-index="${i}"><button class="icon-btn" data-remove="${i}">✕</button>`;
    wrap.appendChild(row);
  });
  wrap.querySelectorAll('input').forEach(el => {
    el.addEventListener('input', e => {
      state.rules[Number(e.target.dataset.index)] = e.target.value;
      scheduleSave();
    });
  });
  wrap.querySelectorAll('[data-remove]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.rules.splice(Number(btn.dataset.remove), 1);
      renderRules();
      scheduleSave();
    });
  });
  document.getElementById('morningLine').value = state.anchors.morning;
  document.getElementById('nightLine').value = state.anchors.night;
  document.getElementById('antiScrollLine').value = state.anchors.antiScroll;
}

function bindRules() {
  document.getElementById('addRuleBtn').addEventListener('click', () => {
    state.rules.push('');
    renderRules();
    scheduleSave();
  });
  document.getElementById('morningLine').addEventListener('input', e => { state.anchors.morning = e.target.value; scheduleSave(); });
  document.getElementById('nightLine').addEventListener('input', e => { state.anchors.night = e.target.value; scheduleSave(); });
  document.getElementById('antiScrollLine').addEventListener('input', e => { state.anchors.antiScroll = e.target.value; scheduleSave(); });
}

function renderSettings() {
  document.getElementById('userName').value = state.settings.userName;
  document.getElementById('accentTheme').value = state.settings.accentTheme;
  document.getElementById('resetLength').value = String(state.settings.resetLength);
}

function bindSettings() {
  document.getElementById('userName').addEventListener('input', e => { state.settings.userName = e.target.value; renderDashboard(); scheduleSave(); });
  document.getElementById('accentTheme').addEventListener('change', e => { state.settings.accentTheme = e.target.value; applyTheme(); scheduleSave(); });
  document.getElementById('resetLength').addEventListener('change', e => {
    state.settings.resetLength = Number(e.target.value);
    renderToday(); renderQuickLog(); renderDashboard(); scheduleSave();
  });
  document.getElementById('resetTodayBtn').addEventListener('click', () => {
    const i = Number(document.getElementById('todayDay').value);
    const fresh = defaultState().days[0];
    state.days[i] = { ...fresh, day: i + 1, checks: { ...fresh.checks } };
    loadTodayFromDay(i); renderQuickLog(); renderDashboard(); scheduleSave();
  });
  document.getElementById('resetAllBtn').addEventListener('click', () => {
    if (!confirm('Reset all app data? Export backup first.')) return;
    state = defaultState();
    applyTheme(); renderAll(); saveState(true);
  });
}

function bindBackups() {
  document.getElementById('saveBtn').addEventListener('click', () => saveState(true));
  document.getElementById('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reset-os-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });
  document.getElementById('importFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      state = deepMerge(defaultState(), parsed);
      applyTheme(); renderAll(); saveState(true);
      alert('Backup imported.');
    } catch {
      alert('Import failed. Please choose a valid backup JSON file.');
    } finally {
      e.target.value = '';
    }
  });
}

function renderAll() {
  renderToday();
  renderQuickLog();
  renderRules();
  renderSettings();
  renderDashboard();
}

function init() {
  bindNav();
  bindTodayInputs();
  bindRules();
  bindSettings();
  bindBackups();
  applyTheme();
  renderAll();
  showScreen('dashboard');
}

init();
