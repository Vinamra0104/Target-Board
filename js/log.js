/**
 * log.js — Daily log view
 */

const Log = (() => {

  function render() {
    const container = document.getElementById('logContent');
    const days = State.getActiveDays();

    if (days.length === 0) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">📓</div>No data yet. Start tracking!</div>`;
      return;
    }

    container.innerHTML = days.map(dateKey => {
      const day   = State.getDay(dateKey);
      const stats = State.getDayStats(dateKey);
      const isToday = UI.isToday(dateKey);
      const hasNote = day.note && day.note.trim().length > 0;
      const hasTasks = day.tasks && day.tasks.length > 0;

      const taskRows = (day.tasks || []).map(task => {
        const meta = UI.typeMeta(task.type);
        let doneStr = task.done ? '✓ Done' : '✗ Pending';
        if (task.type === 'hour' && task.logged !== null) {
          doneStr = `${task.logged} / ${(task.target||0)+(task.carried||0)} hrs`;
        } else if (task.type === 'count' && task.logged !== null) {
          doneStr = `${task.logged} / ${(task.target||0)+(task.carried||0)} items`;
        }
        return `
          <div class="log-task-row">
            <div class="log-task-dot" style="background:${meta.color}"></div>
            <span class="log-task-name">${task.name}</span>
            <span class="log-task-done" style="color:${task.done ? 'var(--accent)' : 'var(--muted)'}">${doneStr}</span>
          </div>`;
      }).join('');

      return `
        <div class="log-entry ${hasTasks ? 'has-data' : ''} ${isToday ? 'today' : ''}">
          <div class="log-day-header">
            <div class="log-day-name">
              ${UI.fmtDay(dateKey)}
              ${isToday ? '<span style="font-family:JetBrains Mono,monospace;font-size:9px;background:var(--blue);color:#080808;padding:2px 8px;border-radius:3px;letter-spacing:1px;margin-left:10px">TODAY</span>' : ''}
            </div>
            <div class="log-day-pct">${UI.fmtDateShort(dateKey)} · ${stats.done}/${stats.total} done · ${stats.pct}%</div>
          </div>
          <div class="log-tasks">${taskRows || '<div class="log-no-note">No tasks set up.</div>'}</div>
          ${hasNote
            ? `<div class="log-note">📝 ${day.note}</div>`
            : `<div class="log-no-note">No notes logged yet.</div>`}
        </div>`;
    }).join('');
  }

  return { render };
})();
