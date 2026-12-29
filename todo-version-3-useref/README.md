# My To-Do List

A simple, fast to-do app built with **React 19**, **Vite**, and **Bootstrap 5**. Everything saves in your browser so you can use it right away without signing up.

## What it can do

- **Simple everyday task box:** Type normally, or add quick details right in the line — like `Buy milk tomorrow 5pm !high @shopping #home ~30m weekly`.
- **Friendly dates & estimates:** Tasks show labels like **Today**, **Tomorrow**, and **Mon, Jan 4**, plus optional time estimates so you know how much work is left.
- **Three views:** Switch between **List**, **Columns** (drag between To Do, Working On, and Finished), and **Calendar** (with a drawer for tasks that have no date yet).
- **Stay calm & organized:** Tuck finished tasks into a collapsible drawer, or group your list by due date, group name, or importance.
- **Custom groups & templates:** Create your own groups and reuse starter or saved task checklists in one click.
- **Undo / Redo & Trash:** Press `Ctrl+Z` / `Ctrl+Shift+Z` to undo or redo changes. Deleted tasks wait in **Deleted** where you can restore them anytime.
- **Quick Jump & keyboard support:** Press `Ctrl+K` to jump anywhere, `J`/`K` to move through tasks, `Space` to finish, `S` to star, `T` to move to today, and `D` to delete.
- **Focus timer & background music:** Built-in Pomodoro timer (15 / 25 / 45 / 60 min presets) and gentle offline background tracks with a sleep timer.
- **Backup & sharing:** Save a JSON backup, download a CSV spreadsheet or Markdown checklist, or copy your list as plain text.
- **Weekly summary:** See how many tasks you finished over the last 7 days, your current streak, and estimated time left.

## Run locally

```bash
npm install
npm run dev
```

## Checks

```bash
npm test
npm run lint
npm run build
```

## Shortcuts

| Key | What it does |
| :--- | :--- |
| `Ctrl+K` | Open Quick Jump menu |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / redo last change |
| `N` | Jump to the new task box |
| `/` | Search your tasks |
| `J` / `K` | Move down / up in the list |
| `Space` | Mark the selected task done |
| `S` | Star or unstar the selected task |
| `T` | Move the selected task to today |
| `D` | Move the selected task to deleted |
| `M` | Play or pause music |
| `L` | Open Focus Leaderboard |
| `?` | Show shortcuts help |
| `Esc` | Close open menus or popups |
