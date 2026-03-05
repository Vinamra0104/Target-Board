/**
 * state.js — Application state management
 *
 * State shape:
 * {
 *   weekId: "2026-W10",          // ISO week identifier
 *   days: {
 *     "2026-03-05": {
 *       tasks: [
 *         {
 *           id: "uuid",
 *           name: "LeetCode",
 *           type: "hour" | "count" | "cat" | "check",
 *           target: 1.5,          // hrs or count (null for cat/check)
 *           carried: 0,           // extra carried over from previous days
 *           carriedFrom: [],      // array of dateStrings
 *           done: false,          // boolean for cat/check
 *           logged: null,         // actual value logged at EOD (hrs or count)
 *         }
 *       ],
 *       note: "",                 // EOD note
 *       closedAt: null,           // timestamp when day was closed
 *     }
 *   }
 * }
 */

const State = (() => {
  let _data = {};

  // ── Helpers ──────────────────────────────────────────────────────
  function getWeekId(date = new Date()) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 4 - (d.getDay() || 7));
    const yearStart = new Date(d.getFullYear(), 0, 1);
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  function dateStr(date = new Date()) {
    return date.toISOString().split('T')[0];
  }

  function today() {
    return dateStr(new Date());
  }

  function uuid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  // ── Init ─────────────────────────────────────────────────────────
  function init() {
    _data = Storage.load();
    const currentWeek = getWeekId();

    // New week → reset
    if (_data.weekId && _data.weekId !== currentWeek) {
      // Archive previous week data before resetting (optional)
      _data = { weekId: currentWeek, days: {} };
      Storage.save(_data);
    }

    if (!_data.weekId) {
      _data.weekId = currentWeek;
      _data.days = {};
      Storage.save(_data);
    }

    return _data;
  }

  // ── Week utilities ────────────────────────────────────────────────
  function getWeekDays() {
    // Returns the Mon–Sun (or configured range) of the current week
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0=Sun
    // Start from Wednesday of the current week (or adjust as needed)
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      const diff = i - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Mon offset
      d.setDate(now.getDate() + diff + (i === 0 ? 0 : i) - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      days.push(dateStr(d));
    }
    return days;
  }

  // Returns ordered list of unique days that have data, plus today
  function getActiveDays() {
    const todayKey = today();
    const existing = Object.keys(_data.days || {}).sort();
    if (!existing.includes(todayKey)) existing.push(todayKey);
    return existing;
  }

  // ── Day data ──────────────────────────────────────────────────────
  function getDay(dateKey = today()) {
    if (!_data.days) _data.days = {};
    if (!_data.days[dateKey]) {
      _data.days[dateKey] = { tasks: [], note: '', closedAt: null };
    }
    return _data.days[dateKey];
  }

  function hasDay(dateKey) {
    return !!(_data.days && _data.days[dateKey]);
  }

  function isTodaySetup() {
    const d = getDay();
    return d.tasks && d.tasks.length > 0;
  }

  // ── Task CRUD ─────────────────────────────────────────────────────
  function addTask(dateKey, { name, type, target }) {
    const day = getDay(dateKey);
    const task = {
      id: uuid(),
      name: name.trim(),
      type,                        // "hour" | "count" | "cat" | "check"
      target: target || null,      // number or null
      carried: 0,
      carriedFrom: [],
      done: false,
      logged: null,
    };
    day.tasks.push(task);
    _persist();
    return task;
  }

  function removeTask(dateKey, taskId) {
    const day = getDay(dateKey);
    day.tasks = day.tasks.filter(t => t.id !== taskId);
    _persist();
  }

  function toggleTask(dateKey, taskId) {
    const day = getDay(dateKey);
    const task = day.tasks.find(t => t.id === taskId);
    if (!task) return;

    if (task.type === 'cat' || task.type === 'check') {
      task.done = !task.done;
    } else {
      // For hour/count tasks, toggling marks as done (full target)
      task.done = !task.done;
      if (task.done && task.logged === null) {
        task.logged = task.target + (task.carried || 0); // assume full if just ticked
      } else if (!task.done) {
        task.logged = null;
      }
    }
    _persist();
  }

  function logTaskProgress(dateKey, taskId, value) {
    const day = getDay(dateKey);
    const task = day.tasks.find(t => t.id === taskId);
    if (!task) return;
    task.logged = value;
    const total = (task.target || 0) + (task.carried || 0);
    task.done = value >= total;
    _persist();
    return task;
  }

  function logCheckTask(dateKey, taskId, done) {
    const day = getDay(dateKey);
    const task = day.tasks.find(t => t.id === taskId);
    if (!task) return;
    task.done = done;
    _persist();
    return task;
  }

  // ── Carry-over ────────────────────────────────────────────────────
  /**
   * Computes carry-overs from previousDateKey → currentDateKey.
   * Incomplete tasks get copied to the next day with accumulated carry.
   */
  function applyCarryOver(fromDateKey, toDateKey) {
    const fromDay = getDay(fromDateKey);
    const toDay   = getDay(toDateKey);

    fromDay.tasks.forEach(task => {
      if (task.done) return; // completed — no carry needed

      // Check if task already exists in toDay (avoid duplicates)
      const existing = toDay.tasks.find(t => t.name === task.name && t.type === task.type);

      if (task.type === 'hour' || task.type === 'count') {
        const missed = task.type === 'hour'
          ? (task.target + (task.carried || 0)) - (task.logged || 0)
          : (task.target + (task.carried || 0)) - (task.logged || 0);

        if (existing) {
          existing.carried  = (existing.carried || 0) + missed;
          existing.carriedFrom = [...(existing.carriedFrom || []), fromDateKey];
        } else {
          toDay.tasks.push({
            id: uuid(),
            name: task.name,
            type: task.type,
            target: task.target,
            carried: missed,
            carriedFrom: [...(task.carriedFrom || []), fromDateKey],
            done: false,
            logged: null,
          });
        }
      } else {
        // cat / check — just copy forward if not existing
        if (!existing) {
          toDay.tasks.push({
            id: uuid(),
            name: task.name,
            type: task.type,
            target: null,
            carried: 0,
            carriedFrom: [...(task.carriedFrom || []), fromDateKey],
            done: false,
            logged: null,
          });
        }
      }
    });

    _persist();
  }

  // ── EOD ───────────────────────────────────────────────────────────
  function closeDay(dateKey, note) {
    const day = getDay(dateKey);
    day.note = note;
    day.closedAt = Date.now();
    _persist();
  }

  // ── Stats ─────────────────────────────────────────────────────────
  function getDayStats(dateKey) {
    const day = getDay(dateKey);
    const tasks = day.tasks || [];
    const total = tasks.length;
    const done  = tasks.filter(t => t.done).length;
    return { total, done, pct: total > 0 ? Math.round(done / total * 100) : 0 };
  }

  function getWeekStats() {
    const days = getActiveDays();
    let totalTasks = 0, doneTasks = 0, perfectDays = 0;

    days.forEach(d => {
      const s = getDayStats(d);
      totalTasks += s.total;
      doneTasks  += s.done;
      if (s.total > 0 && s.done === s.total) perfectDays++;
    });

    return {
      totalTasks,
      doneTasks,
      perfectDays,
      days: days.length,
      pct: totalTasks > 0 ? Math.round(doneTasks / totalTasks * 100) : 0,
    };
  }

  // ── Private ───────────────────────────────────────────────────────
  function _persist() {
    Storage.save(_data);
  }

  function _raw() {
    return _data;
  }

  function reset() {
    _data = { weekId: getWeekId(), days: {} };
    Storage.save(_data);
  }

  function resetDay(dateKey = today()) {
    if (_data.days) delete _data.days[dateKey];
    _persist();
  }

  return {
    init, today, dateStr, getWeekId,
    getActiveDays, getDay, hasDay, isTodaySetup,
    addTask, removeTask, toggleTask, logTaskProgress, logCheckTask,
    applyCarryOver, closeDay,
    getDayStats, getWeekStats,
    reset, resetDay, _raw,
  };
})();
