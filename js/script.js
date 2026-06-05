// =============================================
//  LIFE DASHBOARD - Script
// =============================================

const STORAGE_KEYS = {
    TODOS:          'lifeDashboard_todos',
    LINKS:          'lifeDashboard_links',
    USERNAME:       'lifeDashboard_username',
    THEME:          'lifeDashboard_theme',
    TIMER_DURATION: 'lifeDashboard_timerDuration'
};

// Timer state
let timerInterval  = null;
let timerSeconds   = 25 * 60;
let timerDuration  = 25 * 60;
let isTimerRunning = false;

// Current sort mode
let currentSort = 'default';

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
    initializeTheme();
    initializeGreeting();
    initializeClock();
    initializeTimer();
    initializeTodos();
    initializeLinks();
    setupEventListeners();
    injectSvgGradient();
});

// ---- SVG gradient for timer ring ----
function injectSvgGradient() {
    const svg = document.querySelector('.timer-ring');
    if (!svg) return;
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
        <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stop-color="#7c6ff7"/>
            <stop offset="100%" stop-color="#f76fa1"/>
        </linearGradient>`;
    svg.prepend(defs);
    document.querySelector('.ring-progress').setAttribute('stroke', 'url(#timerGradient)');
}

// ---- Theme ----
function initializeTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME) || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE_KEYS.THEME, next);
}

// ---- Greeting & Clock ----
function initializeGreeting() {
    const saved = localStorage.getItem(STORAGE_KEYS.USERNAME);
    if (saved) document.getElementById('nameInput').value = saved;
    updateGreeting();
}

function updateGreeting() {
    const hour = new Date().getHours();
    const name = localStorage.getItem(STORAGE_KEYS.USERNAME) || 'Friend';
    const greetings = [
        { range: [5, 12],  text: `Good Morning, ${name}! 🌅` },
        { range: [12, 18], text: `Good Afternoon, ${name}! ☀️` },
        { range: [18, 22], text: `Good Evening, ${name}! 🌆` },
        { range: [22, 24], text: `Good Night, ${name}! 🌙` },
        { range: [0, 5],   text: `Good Night, ${name}! 🌙` }
    ];
    const match = greetings.find(g => hour >= g.range[0] && hour < g.range[1]);
    document.getElementById('greeting').textContent = match ? match.text : `Hey, ${name}!`;
}

function initializeClock() {
    updateClock();
    setInterval(updateClock, 1000);
}

function updateClock() {
    const now = new Date();
    const hh  = String(now.getHours()).padStart(2, '0');
    const mm  = String(now.getMinutes()).padStart(2, '0');
    const ss  = String(now.getSeconds()).padStart(2, '0');
    document.getElementById('timeDisplay').textContent = `${hh}:${mm}:${ss}`;
    document.getElementById('dateDisplay').textContent =
        now.toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
}

function saveName() {
    const name = document.getElementById('nameInput').value.trim();
    if (name) {
        localStorage.setItem(STORAGE_KEYS.USERNAME, name);
        updateGreeting();
    }
}

// ---- Timer ----
const CIRCUMFERENCE = 2 * Math.PI * 88; // r=88

function initializeTimer() {
    const saved = localStorage.getItem(STORAGE_KEYS.TIMER_DURATION);
    if (saved) {
        timerDuration = parseInt(saved);
        timerSeconds  = timerDuration;
        document.getElementById('timerDuration').value = timerDuration / 60;
    }
    updateTimerDisplay();
    updateRingProgress();
}

function updateTimerDisplay() {
    const m = Math.floor(timerSeconds / 60);
    const s = timerSeconds % 60;
    document.getElementById('timerDisplay').textContent =
        `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function updateRingProgress() {
    const ring = document.getElementById('ringProgress');
    if (!ring) return;
    const pct    = timerSeconds / timerDuration;
    const offset = CIRCUMFERENCE * (1 - pct);
    ring.style.strokeDasharray  = CIRCUMFERENCE;
    ring.style.strokeDashoffset = offset;
}

function setTimerDuration() {
    if (isTimerRunning) { showNotice('Stop the timer before changing duration.'); return; }
    const val = parseInt(document.getElementById('timerDuration').value);
    if (val > 0 && val <= 120) {
        timerDuration = val * 60;
        timerSeconds  = timerDuration;
        localStorage.setItem(STORAGE_KEYS.TIMER_DURATION, timerDuration);
        updateTimerDisplay();
        updateRingProgress();
    } else {
        showNotice('Please enter 1–120 minutes.');
    }
}

function startTimer() {
    if (isTimerRunning) return;
    isTimerRunning = true;
    document.querySelector('.timer-section').classList.add('running');
    timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
            timerSeconds--;
            updateTimerDisplay();
            updateRingProgress();
        } else {
            stopTimer();
            showNotice('Timer done! Take a well-earned break 🎉');
        }
    }, 1000);
}

function stopTimer() {
    isTimerRunning = false;
    document.querySelector('.timer-section').classList.remove('running');
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
}

function resetTimer() {
    stopTimer();
    timerSeconds = timerDuration;
    updateTimerDisplay();
    updateRingProgress();
}

// ---- Todos ----
function initializeTodos() { renderTodos(); }

function getTodos() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.TODOS)) || []; }
    catch { return []; }
}
function saveTodos(todos) { localStorage.setItem(STORAGE_KEYS.TODOS, JSON.stringify(todos)); }

function addTodo() {
    const input = document.getElementById('todoInput');
    const text  = input.value.trim();
    if (!text) { showNotice('Please enter a task.'); return; }
    const todos = getTodos();
    if (todos.some(t => t.text.toLowerCase() === text.toLowerCase())) {
        showNotice('This task already exists!'); return;
    }
    todos.push({ id: Date.now(), text, completed: false });
    saveTodos(todos);
    renderTodos();
    input.value = '';
}

function toggleTodo(id) {
    const todos = getTodos();
    const t = todos.find(t => t.id === id);
    if (t) { t.completed = !t.completed; saveTodos(todos); renderTodos(); }
}

function deleteTodo(id) {
    saveTodos(getTodos().filter(t => t.id !== id));
    renderTodos();
}

function editTodo(id) {
    const li      = document.querySelector(`[data-id="${id}"]`);
    const span    = li.querySelector('.todo-text');
    const editBtn = li.querySelector('.btn-todo-edit');
    if (editBtn.textContent === 'Edit') {
        span.contentEditable = true;
        span.classList.add('editing');
        span.focus();
        editBtn.textContent = 'Save';
    } else {
        const newText = span.textContent.trim();
        if (!newText) { showNotice('Task cannot be empty.'); return; }
        const todos = getTodos();
        const t = todos.find(t => t.id === id);
        if (t) { t.text = newText; saveTodos(todos); }
        span.contentEditable = false;
        span.classList.remove('editing');
        editBtn.textContent = 'Edit';
    }
}

function setSort(mode) {
    currentSort = mode;
    document.querySelectorAll('.sort-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.sort === mode);
    });
    renderTodos();
}

function renderTodos() {
    const list  = document.getElementById('todoList');
    const stats = document.getElementById('todoStats');
    let todos   = getTodos();

    if (currentSort === 'completed') todos = todos.filter(t => t.completed);
    else if (currentSort === 'pending') todos = todos.filter(t => !t.completed);

    const all       = getTodos();
    const doneCount = all.filter(t => t.completed).length;
    stats.textContent = `${doneCount}/${all.length} done`;

    list.innerHTML = '';

    if (todos.length === 0) {
        list.innerHTML = `<div class="empty-state">
            <div class="empty-icon">${currentSort === 'completed' ? '🎉' : '📝'}</div>
            <p>${currentSort === 'completed' ? 'No completed tasks yet!' : currentSort === 'pending' ? 'All tasks done!' : 'Add your first task above.'}</p>
        </div>`;
        return;
    }

    todos.forEach(todo => {
        const li = document.createElement('li');
        li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
        li.setAttribute('data-id', todo.id);
        li.innerHTML = `
            <input type="checkbox" class="todo-checkbox" id="chk-${todo.id}" ${todo.completed ? 'checked' : ''}>
            <label class="todo-checkbox-label" for="chk-${todo.id}">${todo.completed ? '✓' : ''}</label>
            <span class="todo-text">${todo.text}</span>
            <div class="todo-actions">
                <button class="btn-todo-edit">Edit</button>
                <button class="btn-todo-delete">Delete</button>
            </div>`;
        li.querySelector('.todo-checkbox').addEventListener('change', () => toggleTodo(todo.id));
        li.querySelector('.btn-todo-edit').addEventListener('click',   () => editTodo(todo.id));
        li.querySelector('.btn-todo-delete').addEventListener('click', () => deleteTodo(todo.id));
        list.appendChild(li);
    });
}

// ---- Links ----
function initializeLinks() { renderLinks(); }

function getLinks() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.LINKS)) || []; }
    catch { return []; }
}
function saveLinks(links) { localStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(links)); }

function addLink() {
    const nameEl = document.getElementById('linkName');
    const urlEl  = document.getElementById('linkUrl');
    const name   = nameEl.value.trim();
    const url    = urlEl.value.trim();
    if (!name || !url) { showNotice('Please enter both name and URL.'); return; }
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        showNotice('URL must start with http:// or https://'); return;
    }
    const links = getLinks();
    links.push({ id: Date.now(), name, url });
    saveLinks(links);
    renderLinks();
    nameEl.value = '';
    urlEl.value  = '';
}

function deleteLink(id) {
    saveLinks(getLinks().filter(l => l.id !== id));
    renderLinks();
}

function renderLinks() {
    const container = document.getElementById('linksContainer');
    const links     = getLinks();
    container.innerHTML = '';
    if (links.length === 0) {
        container.innerHTML = `<div class="empty-state">
            <div class="empty-icon">🔗</div>
            <p>No quick links yet. Add one above!</p></div>`;
        return;
    }
    links.forEach(link => {
        const div = document.createElement('div');
        div.className = 'link-item';
        div.innerHTML = `
            <a href="${link.url}" target="_blank" rel="noopener noreferrer" class="link-button">${link.name}</a>
            <button class="link-delete" title="Remove link" aria-label="Remove ${link.name}">×</button>`;
        div.querySelector('.link-delete').addEventListener('click', () => deleteLink(link.id));
        container.appendChild(div);
    });
}

// ---- Toast notification (replaces alert) ----
function showNotice(msg) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    toast.style.cssText = `
        position:fixed; bottom:30px; left:50%; transform:translateX(-50%) translateY(20px);
        background:rgba(30,30,50,0.95); color:#fff; padding:12px 24px; border-radius:50px;
        font-size:0.9rem; font-family:'Inter',sans-serif; z-index:9999;
        box-shadow:0 8px 32px rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.12);
        opacity:0; transition:all 0.3s ease; pointer-events:none;`;
    document.body.appendChild(toast);
    requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(-50%) translateY(0)';
    });
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(20px)';
        setTimeout(() => toast.remove(), 300);
    }, 2800);
}

// ---- Event Listeners ----
function setupEventListeners() {
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    const nameInput = document.getElementById('nameInput');
    nameInput.addEventListener('blur',  saveName);
    nameInput.addEventListener('keypress', e => { if (e.key === 'Enter') { saveName(); nameInput.blur(); } });

    document.getElementById('setDuration').addEventListener('click', setTimerDuration);
    document.getElementById('startTimer').addEventListener('click',  startTimer);
    document.getElementById('stopTimer').addEventListener('click',   stopTimer);
    document.getElementById('resetTimer').addEventListener('click',  resetTimer);
    document.getElementById('timerDuration').addEventListener('keypress', e => { if (e.key === 'Enter') setTimerDuration(); });

    document.getElementById('addTodo').addEventListener('click', addTodo);
    document.getElementById('todoInput').addEventListener('keypress', e => { if (e.key === 'Enter') addTodo(); });

    document.querySelectorAll('.sort-btn').forEach(btn => {
        btn.addEventListener('click', () => setSort(btn.dataset.sort));
    });

    document.getElementById('addLink').addEventListener('click', addLink);
    document.getElementById('linkUrl').addEventListener('keypress', e => { if (e.key === 'Enter') addLink(); });
}