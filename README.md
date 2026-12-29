# My To-Do List

[![CI](https://github.com/Shivamku19/Todo/actions/workflows/ci.yml/badge.svg)](https://github.com/Shivamku19/Todo/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

A clean, everyday to-do app built with **React 19**, **Vite**, and **Bootstrap 5**. Your tasks stay right in your browser—no login needed.

## Features

### Everyday task planning
- **Simple task box with smart shortcuts:** Just type a task normally, or mix in quick hints like `Call Sam tomorrow 5pm !high @work #client ~30m weekly`. A small preview shows what will be added, and you can switch to plain text anytime.
- **Friendly dates & time left:** Due dates read like **Today**, **Tomorrow**, **Yesterday**, or **Mon, Jan 4**. Add optional time estimates (`15m`, `30m`, `1h`, `2h`) to see roughly how much work is left.
- **Three views:** Switch between **List**, **Columns** (drag between To Do, Working On, and Finished, or add directly in each column), and **Calendar** (with a drawer to schedule tasks that don't have a date yet).
- **Calm, uncluttered list:** Finished tasks tuck neatly into a collapsible drawer when viewing All. Group your list by due date, group name, or importance whenever you need more structure.
- **Upcoming & quick reschedule:** Filter by **Today**, **Next 7 days**, **Overdue**, **Starred**, or **Finished**. Move overdue tasks to today in one click, or reschedule any task from its menu.
- **Custom groups & reusable templates:** Add your own task groups and save checklists as templates (plus a few built-in starter templates).
- **Multi-select & Trash:** Pick several tasks at once to mark done, change importance, change group, move dates, or send to **Deleted**. Search deleted tasks and put them back individually or all at once.
- **Undo & redo:** Made a mistake? Hit `Ctrl+Z` (or `Ctrl+Shift+Z` to redo) or use the buttons in Tools.

### Focus, progress, and backup
- **Focus timer:** Built-in Pomodoro timer with quick presets (`15m`, `25m`, `45m`, `60m`), short/long breaks, and optional auto-play background music.
- **Background music:** Offline Web Audio tracks (`Music`, `Nature`, and `Brainwaves`), an optional second background layer, and a sleep timer (`15m`/`30m`/`60m`).
- **Focus Leaderboard:** Track daily focus streaks, compare consistency on the monthly leaderboard, and manage payout preferences.
- **Weekly summary:** See finished tasks across the last 7 days, your completion streak, tasks done today, and estimated time left.
- **Export & restore:** Download a full JSON backup, export a CSV spreadsheet or Markdown checklist, copy your list as plain text, or print a clean checklist.
- **Light & dark mode:** Smooth theme switching with keyboard-friendly focus outlines and reduced-motion support.

## Keyboard shortcuts

| Shortcut | What it does |
| :--- | :--- |
| `Ctrl+K` | Open Quick Jump menu |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / redo your last change |
| `N` | Jump to the task input box |
| `/` | Find a task |
| `J` / `K` | Move down / up in the task list |
| `Space` or `X` | Mark the selected task done |
| `S` | Star or unstar the selected task |
| `T` | Move the selected task to today |
| `D` | Move the selected task to deleted |
| `M` | Play or pause background music |
| `L` | Open Focus Leaderboard |
| `?` | Show keyboard help |
| `Esc` | Close open menus or popups |

## Run it locally

You'll need Node.js 18 or newer.

```bash
cd todo-version-3-useref
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Tests, lint, and build

```bash
cd todo-version-3-useref
npm test
npm run lint
npm run build
```

## License

Released under the [MIT License](LICENSE).
