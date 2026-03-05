/**
 * app.js — Main application orchestrator
 * Handles: setup wizard, navigation, add-task modal, screen transitions
 */

const App = (() => {

  // ── State ─────────────────────────────────────────────────────────
  let _wizardTasks  = [];   // tasks being built in wizard
  let _selectedType = 'hour';

  // ── Boot ──────────────────────────────────────────────────────────
  function init() {
    State.init();
    _updateNavDate();

    if (State.isTodaySetup()) {
      _showApp();
    } else {
      _showSetup();
    }
  }

  // ── Screen transitions ────────────────────────────────────────────
  function _showSetup() {
    document.getElementById('setupScreen').style.display = 'flex';
    document.getElementById('wizardScreen').style.display = 'none';
    document.getElementById('appScreen').style.display = 'none';
    document.getElementById('mainNav').style.display = 'none';

    _updateSetupScreen();
  }

  function _showWizard() {
    document.getElementById('setupScreen').style.display = 'none';
    document.getElementById('wizardScreen').style.display = 'flex';
    document.getElementById('appScreen').style.display = 'none';
    document.getElementById('mainNav').style.display = 'none';

    _wizardTasks = [];
    _renderWizardTaskList();
    _updateWizardDay();
  }

  function _showApp() {
    document.getElementById('setupScreen').style.display = 'none';
    document.getElementById('wizardScreen').style.display = 'none';
    document.getElementById('appScreen').style.display = 'block';
    document.getElementById('mainNav').style.display = 'flex';

    Tracker.init();
    UI.showPage('tracker');
  }

  // ── Setup screen ──────────────────────────────────────────────────
  function _updateSetupScreen() {
    const hasData = Object.keys(State._raw().days || {}).length > 0;
    const weekId  = State.getWeekId();
    document.getElementById('setupWeekLabel').textContent = 'Week ' + weekId;

    const continueBtn = document.getElementById('continueBtn');
    if (hasData) {
      continueBtn.style.display = 'block';
    } else {
      continueBtn.style.display = 'none';
    }
  }

  // ── Wizard ────────────────────────────────────────────────────────
  function _updateWizardDay() {
    const today = State.today();
    const d = new Date(today + 'T00:00:00');
    const name = d.toLocaleDateString('en-US', { weekday: 'long' });
    document.getElementById('wizardDayName').textContent = name;
  }

  function _renderWizardTaskList() {
    const list = document.getElementById('taskBuilderList');
    const finishBtn = document.getElementById('finishSetupBtn');

    if (_wizardTasks.length === 0) {
      list.innerHTML = `
        <div style="font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--muted);text-align:center;padding:16px 0">
          No tasks yet. Add your first one below ↓
        </div>`;
      finishBtn.style.display = 'none';
      return;
    }

    finishBtn.style.display = 'block';

    list.innerHTML = _wizardTasks.map((t, i) => {
      const meta = UI.typeMeta(t.type);
      let metaStr = meta.label;
      if (t.type === 'hour')  metaStr += ` · ${t.target} hrs`;
      if (t.type === 'count') metaStr += ` · ${t.target} items`;
      return `
        <div class="task-builder-item" data-index="${i}">
          <div class="tbi-icon">${meta.icon}</div>
          <div class="tbi-info">
            <div class="tbi-name">${t.name}</div>
            <div class="tbi-meta">${metaStr}</div>
          </div>
          <div class="tbi-badge" style="color:${meta.color};border-color:${meta.color}44;background:${meta.color}11">
            ${t.type.toUpperCase()}
          </div>
          <button class="tbi-remove" data-index="${i}">✕</button>
        </div>`;
    }).join('');

    list.querySelectorAll('.tbi-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        _wizardTasks.splice(parseInt(btn.dataset.index), 1);
        _renderWizardTaskList();
      });
    });
  }

  function _addWizardTask() {
    const name = document.getElementById('newTaskName').value.trim();
    if (!name) { document.getElementById('newTaskName').focus(); return; }

    const type   = _selectedType;
    const targetInput = document.getElementById('newTaskTarget');
    const target = (type === 'hour' || type === 'count')
      ? parseFloat(targetInput.value) || 0
      : null;

    if ((type === 'hour' || type === 'count') && !target) {
      targetInput.focus();
      return;
    }

    _wizardTasks.push({ name, type, target });

    // Clear form
    document.getElementById('newTaskName').value = '';
    targetInput.value = '';
    document.getElementById('newTaskName').focus();

    _renderWizardTaskList();
  }

  function _finishWizardSetup() {
    if (_wizardTasks.length === 0) return;
    const today = State.today();
    _wizardTasks.forEach(t => State.addTask(today, t));
    _showApp();
  }

  // ── Add task modal ────────────────────────────────────────────────
  function _openModal() {
    document.getElementById('addTaskModal').style.display = 'flex';
    document.getElementById('modalTaskName').value = '';
    document.getElementById('modalTaskTarget').value = '';
    document.getElementById('modalTaskName').focus();
    _setModalType('hour');
  }

  function _closeModal() {
    document.getElementById('addTaskModal').style.display = 'none';
  }

  function _setModalType(type) {
    _selectedType = type;
    const targetRow  = document.getElementById('modalTargetRow');
    const unitEl     = document.getElementById('modalTargetUnit');
    const targetInp  = document.getElementById('modalTaskTarget');

    if (type === 'hour') {
      targetRow.style.display = 'flex';
      unitEl.textContent = 'hrs';
      targetInp.placeholder = 'e.g. 1.5';
      targetInp.step = '0.5';
    } else if (type === 'count') {
      targetRow.style.display = 'flex';
      unitEl.textContent = 'items';
      targetInp.placeholder = 'e.g. 20';
      targetInp.step = '1';
    } else {
      targetRow.style.display = 'none';
    }
  }

  function _submitModal() {
    const name = document.getElementById('modalTaskName').value.trim();
    if (!name) return;

    const type   = _selectedType;
    const target = (type === 'hour' || type === 'count')
      ? parseFloat(document.getElementById('modalTaskTarget').value) || 0
      : null;

    State.addTask(State.today(), { name, type, target });
    _closeModal();
    Tracker.render(Tracker.getCurrentDay());
  }

  // ── Wizard type form ──────────────────────────────────────────────
  function _bindWizardTypeButtons() {
    document.querySelectorAll('#addTaskForm .type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#addTaskForm .type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        _selectedType = btn.dataset.type;

        const targetRow  = document.getElementById('taskTargetRow');
        const unitEl     = document.getElementById('taskTargetUnit');
        const targetInp  = document.getElementById('newTaskTarget');

        if (_selectedType === 'hour') {
          targetRow.style.display = 'flex';
          unitEl.textContent = 'hrs';
          targetInp.placeholder = 'Target hours (e.g. 1.5)';
          targetInp.step = '0.5';
        } else if (_selectedType === 'count') {
          targetRow.style.display = 'flex';
          unitEl.textContent = 'items';
          targetInp.placeholder = 'Target count (e.g. 20)';
          targetInp.step = '1';
        } else {
          targetRow.style.display = 'none';
        }
      });
    });
  }

  // ── Nav ───────────────────────────────────────────────────────────
  function _bindNav() {
    // Tab navigation
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const page = tab.dataset.page;
        UI.showPage(page);
        if (page === 'analytics') Analytics.render();
        if (page === 'log')       Log.render();
      });
    });

    // Add task button
    document.getElementById('addTaskBtn').addEventListener('click', _openModal);

    // Modal
    document.getElementById('closeModalBtn').addEventListener('click', _closeModal);
    document.getElementById('addTaskModal').addEventListener('click', (e) => {
      if (e.target === document.getElementById('addTaskModal')) _closeModal();
    });
    document.getElementById('modalAddBtn').addEventListener('click', _submitModal);

    // Modal type buttons
    document.querySelectorAll('#addTaskModal .type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#addTaskModal .type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        _setModalType(btn.dataset.type);
      });
    });

    // Enter key in modal
    document.getElementById('modalTaskName').addEventListener('keydown', e => {
      if (e.key === 'Enter') _submitModal();
    });
    document.getElementById('modalTaskTarget').addEventListener('keydown', e => {
      if (e.key === 'Enter') _submitModal();
    });

    // Setup screen buttons
    document.getElementById('startSetupBtn').addEventListener('click', _showWizard);
    document.getElementById('continueBtn').addEventListener('click', _showApp);
    document.getElementById('wizardBackBtn').addEventListener('click', _showSetup);

    // Wizard
    document.getElementById('addTaskToListBtn').addEventListener('click', _addWizardTask);
    document.getElementById('newTaskName').addEventListener('keydown', e => {
      if (e.key === 'Enter') _addWizardTask();
    });
    document.getElementById('finishSetupBtn').addEventListener('click', _finishWizardSetup);
    _bindWizardTypeButtons();
  }

  function _updateNavDate() {
    const el = document.getElementById('mainNav');
    // Set date in page subtitle instead
  }

  // ── Start ─────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    _bindNav();
    init();
  });

  return { init };
})();
