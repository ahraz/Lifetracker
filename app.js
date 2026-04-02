const STORAGE_KEY = 'reset-v1-hosted';
const defaultRules = [
  'No phone first hour after waking',
  'Start the hardest task first',
  'Reels only after important work',
  'Move body every day',
  'Plan tomorrow before sleeping'
];
const checklistItems = [
  { key: 'noPhone', title: 'No phone first hour', desc: 'Protected your morning.' },
  { key: 'hardFirst', title: 'Hardest task first', desc: 'Started the thing you avoid.' },
  { key: 'taskDone', title: 'Main task done', desc: 'Finished the important thing.' },
  { key: 'bodyDone', title: 'Body done', desc: 'Walk, stretch, or workout done.' },
  { key: 'reelsControlled', title: 'Reels controlled', desc: 'No random dopamine spiral.' },
  { key: 'sleptOnTime', title: 'Slept on time', desc: 'Protected tomorrow.' }
];
const dailyLines = [
  'Start ugly, but start.',
  'I do not negotiate with laziness.',
  'My mood does not control my actions.',
  'Small wins are fixing my life.',
  'Starting matters more than feeling ready.',
  'I can feel discomfort without escaping.',
  'One week of discipline is better than years of guilt.',
  'I am becoming reliable to myself.',
  'Reels are stealing my life; I take it back.',
  'Focus is my new advantage.',
  'I finish what I start.',
  'I do not need dopamine, I need direction.',
  'Discipline is making me stronger.',
  'I proved I can change.'
];

function blankDay(day) {
  return {
    day,
    date: '', energy: '', mainTask: '', bodyTask: '', lifeTask: '',
    noPhone: false, hardFirst: false, taskDone: false, bodyDone: false,
    reelsControlled: false, sleptOnTime: false,
    friction: '', fixTomorrow: ''
  };
}

function getInitialData() {
  const days = {};
  for (let i = 1; i <= 14; i++) days[i] = blankDay(i);
  return { rules: [...defaultRules], days };
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialData();
    const parsed = JSON.parse(raw);
    const seed = getInitialData();
    return {
      rules: Array.isArray(parsed.rules) ? parsed.rules : seed.rules,
      days: Object.fromEntries(Array.from({ length: 14 }, (_, i) => {
        const d = i + 1;
        return [d, { ...seed.days[d], ...(parsed.days?.[d] || {}) }];
      }))
    };
  } catch {
    return getInitialData();
  }
}

let state = loadData();
let currentDay = 1;

const els = {
  tabs: document.querySelectorAll('.tab'),
  panels: document.querySelectorAll('.panel'),
  daySelect: document.getElementById('daySelect'),
  entryDate: document.getElementById('entryDate'),
  energy: document.getElementById('energy'),
  mainTask: document.getElementById('mainTask'),
  bodyTask: document.getElementById('bodyTask'),
  lifeTask: document.getElementById('lifeTask'),
  friction: document.getElementById('friction'),
  fixTomorrow: document.getElementById('fixTomorrow'),
  checklist: document.getElementById('checklist'),
  dailyLine: document.getElementById('dailyLine'),
  currentDayBadge: document.getElementById('currentDayBadge'),
  totalScore: document.getElementById('totalScore'),
  bestStreak: document.getElementById('bestStreak'),
  todayStatus: document.getElementById('todayStatus'),
  daysCompleted: document.getElementById('daysCompleted'),
  averageScore: document.getElementById('averageScore'),
  winDays: document.getElementById('winDays'),
  phoneWins: document.getElementById('phoneWins'),
  dayCards: document.getElementById('dayCards'),
  ruleList: document.getElementById('ruleList'),
  newRule: document.getElementById('newRule'),
  addRuleBtn: document.getElementById('addRuleBtn'),
  exportBtn: document.getElementById('exportBtn'),
  importFile: document.getElementById('importFile'),
  resetDayBtn: document.getElementById('resetDayBtn')
};

function scoreDay(dayData) {
  return checklistItems.reduce((sum, item) => sum + (dayData[item.key] ? 1 : 0), 0);
}

function statusForScore(score) {
  if (score >= 5) return 'WIN';
  if (score >= 3) return 'OK';
  return 'FIX';
}

function cssStatus(score) {
  if (score >= 5) return 'win';
  if (score >= 3) return 'ok';
  return 'fix';
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  renderAll();
}

function renderDayOptions() {
  els.daySelect.innerHTML = '';
  for (let i = 1; i <= 14; i++) {
    const opt = document.createElement('option');
    opt.value = String(i);
    opt.textContent = `Day ${i}`;
    els.daySelect.appendChild(opt);
  }
}

function renderChecklist() {
  els.checklist.innerHTML = '';
  const day = state.days[currentDay];
  checklistItems.forEach(item => {
    const row = document.createElement('label');
    row.className = 'check-item';
    row.innerHTML = `
      <div class="check-copy">
        <strong>${item.title}</strong>
        <span>${item.desc}</span>
      </div>
      <input class="switch" type="checkbox" ${day[item.key] ? 'checked' : ''} data-key="${item.key}" />
    `;
    els.checklist.appendChild(row);
  });
  els.checklist.querySelectorAll('.switch').forEach(sw => {
    sw.addEventListener('change', (e) => {
      state.days[currentDay][e.target.dataset.key] = e.target.checked;
      save();
    });
  });
}

function renderToday() {
  const day = state.days[currentDay];
  els.daySelect.value = String(currentDay);
  els.entryDate.value = day.date;
  els.energy.value = day.energy;
  els.mainTask.value = day.mainTask;
  els.bodyTask.value = day.bodyTask;
  els.lifeTask.value = day.lifeTask;
  els.friction.value = day.friction;
  els.fixTomorrow.value = day.fixTomorrow;
  els.dailyLine.textContent = dailyLines[currentDay - 1] || dailyLines[0];
  els.currentDayBadge.textContent = `Day ${currentDay}`;
  const score = scoreDay(day);
  els.todayStatus.textContent = `Day status: ${statusForScore(score)} · Score ${score}/6`;
  renderChecklist();
}

function renderRules() {
  els.ruleList.innerHTML = '';
  state.rules.forEach((rule, index) => {
    const row = document.createElement('div');
    row.className = 'rule-row';
    row.innerHTML = `<span>${rule}</span><button data-index="${index}">Delete</button>`;
    row.querySelector('button').addEventListener('click', () => {
      state.rules.splice(index, 1);
      save();
    });
    els.ruleList.appendChild(row);
  });
}

function renderDashboard() {
  const days = Object.values(state.days);
  const scores = days.map(scoreDay);
  const completed = days.filter(d => d.date || d.mainTask || d.bodyTask || d.lifeTask || scoreDay(d) > 0).length;
  const total = scores.reduce((a, b) => a + b, 0);
  let streak = 0, best = 0;
  scores.forEach(score => {
    if (score >= 5) { streak++; best = Math.max(best, streak); }
    else streak = 0;
  });
  els.totalScore.textContent = total;
  els.bestStreak.textContent = best;
  els.daysCompleted.textContent = completed;
  els.averageScore.textContent = completed ? (total / completed).toFixed(1) : '0.0';
  els.winDays.textContent = scores.filter(s => s >= 5).length;
  els.phoneWins.textContent = days.filter(d => d.noPhone).length;

  els.dayCards.innerHTML = '';
  days.forEach(day => {
    const score = scoreDay(day);
    const card = document.createElement('div');
    const cls = cssStatus(score);
    card.className = `day-card ${cls}`;
    card.innerHTML = `
      <div class="top">
        <strong>Day ${day.day}</strong>
        <span class="badge ${cls}">${statusForScore(score)}</span>
      </div>
      <div class="subtle">Score: ${score}/6</div>
      <div style="margin-top:8px;font-size:.95rem;">${day.mainTask || 'No main task yet'}</div>
    `;
    card.addEventListener('click', () => {
      currentDay = day.day;
      renderAll();
      switchTab('today');
    });
    els.dayCards.appendChild(card);
  });
}

function renderAll() {
  renderToday();
  renderRules();
  renderDashboard();
}

function switchTab(tabId) {
  els.tabs.forEach(tab => tab.classList.toggle('active', tab.dataset.tab === tabId));
  els.panels.forEach(panel => panel.classList.toggle('active', panel.id === tabId));
}

['entryDate','energy','mainTask','bodyTask','lifeTask','friction','fixTomorrow'].forEach(id => {
  els[id].addEventListener('input', e => {
    const keyMap = {
      entryDate: 'date', energy: 'energy', mainTask: 'mainTask', bodyTask: 'bodyTask',
      lifeTask: 'lifeTask', friction: 'friction', fixTomorrow: 'fixTomorrow'
    };
    state.days[currentDay][keyMap[id]] = e.target.value;
    save();
  });
});

els.daySelect.addEventListener('change', e => {
  currentDay = Number(e.target.value);
  renderToday();
});

els.tabs.forEach(tab => tab.addEventListener('click', () => switchTab(tab.dataset.tab)));

els.addRuleBtn.addEventListener('click', () => {
  const value = els.newRule.value.trim();
  if (!value) return;
  state.rules.push(value);
  els.newRule.value = '';
  save();
});

els.exportBtn.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = '14-day-reset-backup.json';
  a.click();
  URL.revokeObjectURL(url);
});

els.importFile.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    state = loadData();
    renderAll();
    alert('Backup imported.');
  } catch {
    alert('Could not import that backup file.');
  }
  e.target.value = '';
});

els.resetDayBtn.addEventListener('click', () => {
  state.days[currentDay] = blankDay(currentDay);
  save();
});

renderDayOptions();
renderAll();
switchTab('today');
