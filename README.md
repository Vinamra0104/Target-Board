# 🎯 TargetBoard

> **Target-bound. Not time-bound.**

A clean, offline-first daily task tracker built with vanilla HTML, CSS, and JavaScript. No frameworks. No build tools. No accounts. Just open and go.

---

## ✨ Features

- **Custom task setup** — Add your own tasks each day. Not a rigid template.
- **3 task types:**
  - ⏱ **Hour-based** — set a target in hours (e.g. 2 hrs of project work)
  - 🔢 **Count-based** — set a numeric target (e.g. 20 job applications)
  - 📚 **CAT / Study** — simple completion toggle for lectures, DPPs
  - ✅ **Simple Check** — done or not done
- **Smart carry-over** — Miss a task? It rolls over to the next day. Hour-based tasks accumulate (miss 1.5 hrs → next day shows 3 hrs). Count tasks stack too.
- **End of Day check-in** — Log exactly how much you completed. This powers accurate carry-overs.
- **Analytics dashboard** — Daily bar chart, category donut, cumulative progress line, streak tracker, week stats.
- **Daily Log** — Read-only journal of every day's tasks and your notes.
- **Zero dependencies** — Chart.js via CDN is the only external library.
- **Offline-first** — Everything stored in `localStorage`. Works without internet after first load.

---

## 🚀 Getting Started

### Option 1 — Just open it
```bash
git clone https://github.com/yourusername/targetboard.git
cd targetboard
# open index.html in your browser
```
Double-click `index.html` or drag it into Chrome/Edge/Firefox.

### Option 2 — Live Server (VS Code)
1. Install the **Live Server** extension by Ritwick Dey
2. Right-click `index.html` → **Open with Live Server**

### Option 3 — Local HTTP server
```bash
# Python
python -m http.server 3000

# Node
npx serve .
```

---

## 📁 Project Structure

```
targetboard/
├── index.html          # Entry point + HTML structure
├── css/
│   └── styles.css      # All styles (CSS variables, components, responsive)
├── js/
│   ├── storage.js      # localStorage abstraction
│   ├── state.js        # App state + business logic (carry-overs, stats)
│   ├── ui.js           # Shared UI utilities + helpers
│   ├── tracker.js      # Main tracker view renderer
│   ├── analytics.js    # Charts and analytics view (Chart.js)
│   ├── log.js          # Daily log view
│   └── app.js          # App orchestrator (routing, wizard, modal)
└── README.md
```

---

## 🧠 How It Works

### State Shape
All data is stored in a single `localStorage` key (`targetboard_v1`) with this structure:

```json
{
  "weekId": "2026-W10",
  "days": {
    "2026-03-05": {
      "tasks": [
        {
          "id": "abc123",
          "name": "LeetCode",
          "type": "hour",
          "target": 1.5,
          "carried": 0,
          "carriedFrom": [],
          "done": false,
          "logged": null
        }
      ],
      "note": "Solved 3 medium problems today.",
      "closedAt": 1741200000000
    }
  }
}
```

### Carry-over Logic
When you submit an **End of Day check-in**:
1. Each incomplete task is evaluated
2. For `hour`/`count` tasks: the missed amount (`target - logged`) is added to the next day's `carried` field
3. For `cat`/`check` tasks: they're simply copied forward
4. The next day's task shows: `↑ +1.5h carried from Thu`

### Week Reset
The app auto-detects the ISO week. When a new week starts, data resets fresh.

---

## 🎨 Design

- **Font:** Bebas Neue (headings) + JetBrains Mono (data/labels) + Syne (body)
- **Theme:** Dark, terminal-inspired with lime green (`#c8f135`) as primary accent
- **Colour coding:**
  - 🟢 `#c8f135` — CAT / Study tasks
  - 🔵 `#35c8f1` — Hour-based tasks
  - 🟡 `#f1c535` — Count-based tasks
  - 🟣 `#b87fff` — Simple checks + streaks
  - 🟠 `#ff9f43` — Carry-overs

---

## 🤝 Contributing

PRs welcome. Ideas for future features:
- [ ] Weekly template presets
- [ ] Export to CSV / JSON
- [ ] PWA / installable offline app
- [ ] Multi-week history
- [ ] Pomodoro timer integration

---

## 📄 License

MIT — do whatever you want with it.
