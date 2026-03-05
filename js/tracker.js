/**
 * tracker.js — Main tracker view renderer
 */

const Tracker = (() => {

  let _currentDay = State.today();

  // ── Public ────────────────────────────────────────────────────────

  function init() {
    _currentDay = State.today();
    _bindNav();
    render();
  }

  function render(dateKey = _currentDay) {
    _currentDay = dateKey;
    _renderHeader(dateKey);
    _renderWeekStrip();
    _renderTasks(dateKey);
    _renderEodSection(dateKey);
  }

  function getCurrentDay() {
    return _currentDay;
  }

  // ── Header ────────────────────────────────────────────────────────

  function _renderHeader(dateKey) {
    const stats = State.getDayStats(dateKey);
    const isToday = UI.isToday(dateKey);

    document.getElementById('trackerTitle').textContent =
      isToday ? 'Today' : UI.fmtDay(dateKey);
    document.getElementById('trackerSub').textContent =
      UI.fmtDateShort(dateKey).toUpperCase();

    document.getElementById('hsDone').textContent  = stats.done;
    document.getElementById('hsTotal').textContent = stats.total;
    document.getElementById('hsPct').textContent   = stats.pct + '%';

    document.getElementById('globalFill').style.width = stats.pct + '%';
  }

  // ── Week strip ────────────────────────────────────────────────────

  function _renderWeekStrip() {
    const strip = document.getElementById('weekStrip');
    const days  = State.getActiveDays();
    const today = State.today();

    strip.innerHTML = days.map(d => {
      const s = State.getDayStats(d);
      const isActive   = d === _currentDay;
      const isComplete = s.total > 0 && s.done === s.total;
      return `
        <div class="ws-day${isActive ? ' active' : ''}${isComplete ? ' complete' : ''}"
             data-date="${d}">
          <div class="ws-name">${UI.fmtDayShort(d)}</div>
          <div class="ws-pct">${s.pct}%</div>
        </div>`;
    }).join('');

    strip.querySelectorAll('.ws-day').forEach(el => {
      el.addEventListener('click', () => render(el.dataset.date));
    });
  }

  // ── Tasks ─────────────────────────────────────────────────────────

  function _renderTasks(dateKey) {
    const container = document.getElementById('tasksContainer');
    const day = State.getDay(dateKey);
    const tasks = day.tasks || [];

    if (tasks.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          No tasks set up for this day yet.<br>
          ${UI.isToday(dateKey) ? 'Use <strong>+ Add Task</strong> to add one.' : ''}
        </div>`;
      return;
    }

    container.innerHTML = tasks.map((task, idx) => _taskCard(task, dateKey, idx)).join('');

    // Bind click handlers
    container.querySelectorAll('.task-main').forEach(el => {
      el.addEventListener('click', () => {
        const taskId = el.closest('.task-card').dataset.id;
        _handleTaskClick(dateKey, taskId);
      });
    });

    // Bind progress inputs (inline quick-log)
    container.querySelectorAll('.task-quick-log').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const card   = inp.closest('.task-card');
        const taskId = card.dataset.id;
        const val    = parseFloat(inp.value) || 0;
        State.logTaskProgress(dateKey, taskId, val);
        render(dateKey);
      });
      inp.addEventListener('click', e => e.stopPropagation());
    });
  }

  function _taskCard(task, dateKey, idx) {
    const meta      = UI.typeMeta(task.type);
    const isCarried = task.carriedFrom && task.carriedFrom.length > 0;
    const totalTarget = (task.target || 0) + (task.carried || 0);
    const pct       = UI.progressPct(task);
    const carryNote = UI.carryLabel(task);
    const delay     = idx * 0.05;

    let progressHTML = '';
    if ((task.type === 'hour' || task.type === 'count') && totalTarget > 0) {
      const unit = task.type === 'hour' ? 'hrs' : '';
      const logged = task.logged || 0;
      progressHTML = `
        <div class="task-progress-wrap">
          <div class="task-progress-header">
            <span class="task-progress-label">Progress</span>
            <span class="task-progress-val">${logged} / ${totalTarget} ${unit}</span>
          </div>
          <div class="task-prog-track">
            <div class="task-prog-fill" style="width:${pct}%"></div>
          </div>
        </div>`;
    }

    return `
      <div class="task-card${task.done ? ' done' : ''}${isCarried ? ' carried' : ''}"
           data-type="${task.type}"
           data-id="${task.id}"
           style="animation-delay:${delay}s">
        <div class="task-main">
          <div class="task-check">
            <span class="task-check-icon">✓</span>
          </div>
          <div class="task-body">
            <div class="task-name">${task.name}</div>
            <div class="task-meta">
              <span class="task-type-badge">${meta.icon} ${meta.label}</span>
              ${totalTarget > 0
                ? `<span class="task-target-label">Target: ${totalTarget} ${meta.unit}</span>`
                : ''}
              ${carryNote
                ? `<span class="task-carry-note">${carryNote}</span>`
                : ''}
            </div>
          </div>
        </div>
        ${progressHTML}
      </div>`;
  }

  function _handleTaskClick(dateKey, taskId) {
    const day  = State.getDay(dateKey);
    const task = day.tasks.find(t => t.id === taskId);
    if (!task) return;

    State.toggleTask(dateKey, taskId);
    render(dateKey);
  }

  // ── EOD ───────────────────────────────────────────────────────────

  function _renderEodSection(dateKey) {
    const eodSection = document.getElementById('eodSection');
    const day  = State.getDay(dateKey);
    const tasks = (day.tasks || []).filter(t => t.type === 'hour' || t.type === 'count');

    const fields = document.getElementById('eodFields');
    fields.innerHTML = tasks.map(task => {
      const total = (task.target || 0) + (task.carried || 0);
      const unit  = task.type === 'hour' ? 'hrs' : 'items';
      const step  = task.type === 'hour' ? '0.5' : '1';

      return `
        <div class="eod-field" data-task-id="${task.id}">
          <div class="eod-field-label">
            <span class="eod-field-name">${task.name}</span>
            <span class="eod-field-target">Target: ${total} ${unit}</span>
          </div>
          <div class="eod-input-row">
            <input type="number"
                   class="eod-input"
                   data-task-id="${task.id}"
                   data-type="${task.type}"
                   value="${task.logged || ''}"
                   placeholder="0"
                   min="0"
                   step="${step}"
                   max="${total * 3}" />
            <span class="eod-input-unit">${unit} completed</span>
          </div>
        </div>`;
    }).join('');

    // Append cat/check tasks as checkboxes
    const checkTasks = (day.tasks || []).filter(t => t.type === 'cat' || t.type === 'check');
    if (checkTasks.length > 0) {
      fields.innerHTML += checkTasks.map(task => `
        <div class="eod-field">
          <div class="eod-check-row" data-task-id="${task.id}" onclick="Tracker._toggleEodCheck('${dateKey}','${task.id}',this)">
            <div class="eod-checkbox ${task.done ? 'checked' : ''}">
              <span class="eod-checkbox-icon">✓</span>
            </div>
            <span class="eod-field-name">${task.name}</span>
          </div>
        </div>`).join('');
    }

    // Restore note
    document.getElementById('eodNote').value = day.note || '';
  }

  function _toggleEodCheck(dateKey, taskId, row) {
    const day  = State.getDay(dateKey);
    const task = day.tasks.find(t => t.id === taskId);
    if (!task) return;
    State.logCheckTask(dateKey, taskId, !task.done);
    const box = row.querySelector('.eod-checkbox');
    box.classList.toggle('checked');
    render(dateKey);
  }

  function openEod() {
    UI.show(document.getElementById('eodSection'));
    _renderEodSection(_currentDay);
    document.getElementById('eodSection').scrollIntoView({ behavior: 'smooth' });
  }

  function submitEod() {
    const dateKey = _currentDay;

    // Process numeric inputs
    document.querySelectorAll('.eod-input[data-task-id]').forEach(inp => {
      const taskId = inp.dataset.taskId;
      const val    = parseFloat(inp.value) || 0;
      State.logTaskProgress(dateKey, taskId, val);
    });

    // Save note
    const note = document.getElementById('eodNote').value;
    State.closeDay(dateKey, note);

    // Apply carry-overs to tomorrow if today
    if (UI.isToday(dateKey)) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowKey = State.dateStr(tomorrow);
      State.applyCarryOver(dateKey, tomorrowKey);
    }

    UI.hide(document.getElementById('eodSection'));
    render(dateKey);
  }

  // ── Nav bindings ──────────────────────────────────────────────────

  function _bindNav() {
    document.getElementById('openEodBtn').addEventListener('click', openEod);
    document.getElementById('submitEodBtn').addEventListener('click', submitEod);
    document.getElementById('resetDayBtn').addEventListener('click', () => {
      if (confirm('Reset all tasks for this day?')) {
        State.resetDay(_currentDay);
        render(_currentDay);
      }
    });
  }

  return { init, render, getCurrentDay, openEod, submitEod, _toggleEodCheck };
})();
