/**
 * ui.js — Shared UI utilities
 */

const UI = (() => {

  const TYPE_META = {
    hour:  { icon: '⏱', label: 'Hour-based', color: 'var(--blue)',   unit: 'hrs' },
    count: { icon: '🔢', label: 'Count-based', color: 'var(--yellow)', unit: '' },
    cat:   { icon: '📚', label: 'CAT / Study', color: 'var(--accent)', unit: '' },
    check: { icon: '✅', label: 'Simple Check', color: 'var(--purple)', unit: '' },
  };

  function typeMeta(type) {
    return TYPE_META[type] || TYPE_META.check;
  }

  function fmtDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  }

  function fmtDateShort(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function fmtDay(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'long' });
  }

  function fmtDayShort(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  }

  function isToday(dateStr) {
    return dateStr === State.today();
  }

  // Show/hide helpers
  function show(el) { if (el) el.style.display = ''; }
  function hide(el) { if (el) el.style.display = 'none'; }
  function showFlex(el) { if (el) el.style.display = 'flex'; }
  function showBlock(el) { if (el) el.style.display = 'block'; }

  function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    const page = document.getElementById('page-' + pageId);
    const tab  = document.querySelector(`.nav-tab[data-page="${pageId}"]`);
    if (page) page.classList.add('active');
    if (tab)  tab.classList.add('active');
  }

  // Type button groups
  function bindTypeButtons(container, onChange) {
    container.querySelectorAll('.type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (onChange) onChange(btn.dataset.type);
      });
    });
  }

  function getActiveType(container) {
    const active = container.querySelector('.type-btn.active');
    return active ? active.dataset.type : 'hour';
  }

  function setActiveType(container, type) {
    container.querySelectorAll('.type-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.type === type);
    });
  }

  // Carried-over label
  function carryLabel(task) {
    if (!task.carriedFrom || task.carriedFrom.length === 0) return '';
    const days = task.carriedFrom.map(d => fmtDayShort(d));
    if (task.type === 'hour' || task.type === 'count') {
      const unit = task.type === 'hour' ? 'hr' : '';
      return `↑ +${task.carried}${unit} carried from ${days.join(', ')}`;
    }
    return `↑ carried from ${days.join(', ')}`;
  }

  // Target display
  function targetLabel(task) {
    const base = task.target || 0;
    const carried = task.carried || 0;
    const total = base + carried;
    if (task.type === 'hour')  return `${total} hrs`;
    if (task.type === 'count') return `${total} items`;
    return '';
  }

  // Progress display
  function progressLabel(task) {
    const logged = task.logged || 0;
    const total  = (task.target || 0) + (task.carried || 0);
    if (task.type === 'hour')  return `${logged} / ${total} hrs`;
    if (task.type === 'count') return `${logged} / ${total}`;
    return '';
  }

  function progressPct(task) {
    const logged = task.logged || 0;
    const total  = (task.target || 0) + (task.carried || 0);
    if (!total) return task.done ? 100 : 0;
    return Math.min(100, Math.round(logged / total * 100));
  }

  return {
    typeMeta, fmtDate, fmtDateShort, fmtDay, fmtDayShort, isToday,
    show, hide, showFlex, showBlock, showPage,
    bindTypeButtons, getActiveType, setActiveType,
    carryLabel, targetLabel, progressLabel, progressPct,
  };
})();
