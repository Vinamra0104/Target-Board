/**
 * analytics.js — Charts and stats view
 */

const Analytics = (() => {
  let _charts = {};

  function _destroy(id) {
    if (_charts[id]) { _charts[id].destroy(); delete _charts[id]; }
  }

  Chart.defaults.color = '#555';
  Chart.defaults.font.family = 'JetBrains Mono';
  Chart.defaults.font.size = 10;

  function render() {
    const grid = document.getElementById('analyticsGrid');
    grid.innerHTML = `
      <div class="chart-card">
        <div class="chart-title">Daily Completion</div>
        <div class="chart-heading">Tasks Hit Per Day</div>
        <div class="chart-wrap"><canvas id="chartDaily"></canvas></div>
      </div>
      <div class="chart-card">
        <div class="chart-title">Task Type Breakdown</div>
        <div class="chart-heading">By Category</div>
        <div class="chart-wrap"><canvas id="chartCat"></canvas></div>
        <div id="catLegend" style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;"></div>
      </div>
      <div class="chart-card">
        <div class="chart-title">Cumulative Progress</div>
        <div class="chart-heading">Actual vs Ideal Pace</div>
        <div class="chart-wrap tall"><canvas id="chartLine"></canvas></div>
      </div>
      <div class="chart-card">
        <div class="chart-title">Streak Tracker</div>
        <div class="chart-heading">Perfect Days</div>
        <div class="streak-row" id="streakRow"></div>
        <div class="streak-count" id="streakCount">0</div>
        <div class="streak-count-lbl">Perfect Days This Week</div>
      </div>
      <div class="chart-card" style="grid-column:1/-1">
        <div class="chart-title">At a Glance</div>
        <div class="chart-heading">Week Stats</div>
        <div class="stat-pills" id="statPills"></div>
      </div>
    `;

    const days     = State.getActiveDays();
    const dayNames = days.map(d => UI.fmtDayShort(d));
    const dayStats = days.map(d => State.getDayStats(d));
    const dayDone  = dayStats.map(s => s.done);
    const dayTotal = dayStats.map(s => s.total);
    const wStats   = State.getWeekStats();

    // ── Daily bar ──
    _destroy('daily');
    _charts.daily = new Chart(document.getElementById('chartDaily'), {
      type: 'bar',
      data: {
        labels: dayNames,
        datasets: [{
          data: dayDone,
          backgroundColor: dayDone.map((d, i) =>
            d === dayTotal[i] && d > 0
              ? '#c8f135'
              : d > 0
                ? 'rgba(200,241,53,.35)'
                : 'rgba(255,255,255,.06)'
          ),
          borderRadius: 6,
          borderSkipped: false,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => `${ctx.raw} / ${dayTotal[ctx.dataIndex]} tasks` } }
        },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,.04)' }, ticks: { color: '#555' } },
          y: { grid: { color: 'rgba(255,255,255,.04)' }, ticks: { color: '#555', stepSize: 1 }, min: 0 }
        }
      }
    });

    // ── Category donut ──
    const TYPE_COLORS = { hour: '#35c8f1', count: '#f1c535', cat: '#c8f135', check: '#b87fff' };
    const TYPE_LABELS = { hour: 'Hour-based', count: 'Count-based', cat: 'CAT/Study', check: 'Check' };
    const catDone = { hour: 0, count: 0, cat: 0, check: 0 };

    days.forEach(d => {
      const day = State.getDay(d);
      (day.tasks || []).forEach(t => {
        if (t.done && catDone[t.type] !== undefined) catDone[t.type]++;
      });
    });

    _destroy('cat');
    _charts.cat = new Chart(document.getElementById('chartCat'), {
      type: 'doughnut',
      data: {
        labels: Object.keys(catDone).map(c => TYPE_LABELS[c]),
        datasets: [{
          data: Object.values(catDone).map(v => v || 0.001),
          backgroundColor: Object.keys(catDone).map(c => TYPE_COLORS[c]),
          borderColor: '#101010', borderWidth: 3,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '68%',
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => `${ctx.label}: ${Math.round(ctx.raw)} done` } }
        }
      }
    });

    document.getElementById('catLegend').innerHTML = Object.entries(TYPE_LABELS).map(([k, v]) => `
      <div style="display:flex;align-items:center;gap:7px;font-family:'JetBrains Mono',monospace;font-size:10px;color:var(--muted2)">
        <div style="width:10px;height:10px;border-radius:2px;background:${TYPE_COLORS[k]};flex-shrink:0"></div>
        ${v} — ${catDone[k]}
      </div>`).join('');

    // ── Cumulative line ──
    let cum = 0;
    const cumData = dayDone.map(v => { cum += v; return cum; });
    const idealData = days.map((_, i) => (i + 1) * (dayTotal[i] || 0));

    _destroy('line');
    _charts.line = new Chart(document.getElementById('chartLine'), {
      type: 'line',
      data: {
        labels: dayNames,
        datasets: [
          {
            label: 'Actual',
            data: cumData,
            borderColor: '#c8f135', backgroundColor: 'rgba(200,241,53,.07)',
            borderWidth: 2, pointRadius: 5, pointBackgroundColor: '#c8f135',
            fill: true, tension: .35,
          },
          {
            label: 'Ideal',
            data: idealData,
            borderColor: 'rgba(255,255,255,.1)', borderDash: [5, 5],
            borderWidth: 1, pointRadius: 0, fill: false,
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#444', boxWidth: 10 } } },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,.04)' }, ticks: { color: '#555' } },
          y: { grid: { color: 'rgba(255,255,255,.04)' }, ticks: { color: '#555' }, min: 0 }
        }
      }
    });

    // ── Streak ──
    const perfectDays = dayStats.filter((s, i) => s.total > 0 && s.done === s.total).length;
    document.getElementById('streakRow').innerHTML = days.map((d, i) => {
      const s = dayStats[i];
      const cls = s.total > 0 && s.done === s.total ? 'perfect'
                : s.done > 0 ? 'partial' : 'empty';
      const pct = s.pct;
      return `
        <div class="streak-dot-wrap">
          <div class="streak-dot ${cls}">${pct > 0 ? pct + '%' : '—'}</div>
          <div class="streak-dot-name">${UI.fmtDayShort(d)}</div>
        </div>`;
    }).join('');
    document.getElementById('streakCount').textContent = perfectDays;

    // ── Stat pills ──
    const best = Math.max(...dayDone, 0);
    document.getElementById('statPills').innerHTML = [
      { val: wStats.pct + '%',         lbl: 'Week Rate',     color: 'var(--accent)' },
      { val: wStats.doneTasks,          lbl: 'Tasks Done',    color: 'var(--blue)' },
      { val: wStats.totalTasks - wStats.doneTasks, lbl: 'Remaining', color: 'var(--muted2)' },
      { val: perfectDays,               lbl: 'Perfect Days',  color: 'var(--purple)' },
      { val: best,                      lbl: 'Best Day',      color: 'var(--yellow)' },
      { val: (wStats.doneTasks / Math.max(wStats.days,1)).toFixed(1), lbl: 'Avg / Day', color: 'var(--orange)' },
    ].map(s => `
      <div class="stat-pill">
        <div class="sp-val" style="color:${s.color}">${s.val}</div>
        <div class="sp-lbl">${s.lbl}</div>
      </div>`).join('');
  }

  return { render };
})();
