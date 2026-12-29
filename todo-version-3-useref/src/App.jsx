import { useState, useEffect, useMemo } from "react";
import Header from "./component/header";
import Item1 from "./component/item1";
import Todoitems from "./component/todoitems";
import Welcomemess from "./component/welcomemess";
import TaskFilters from "./component/TaskFilters";
import SearchBar from "./component/SearchBar";
import TaskStats from "./component/TaskStats";
import ViewSwitcher from "./component/ViewSwitcher";
import KanbanBoard from "./component/KanbanBoard";
import CalendarView from "./component/CalendarView";
import BulkActionBar from "./component/BulkActionBar";
import TrashView from "./component/TrashView";
import CommandPaletteModal from "./component/CommandPaletteModal";
import KeyboardShortcutsModal from "./component/KeyboardShortcutsModal";
import LeaderboardModal from "./component/LeaderboardModal";
import { TodoItemsContextProvider } from "./store/todo-items-store";
import { useTodo } from "./store/todo-context";
import { DEFAULT_CATEGORIES, TASK_STATUS } from "./models/todo";
import { addDaysToLocalDate, getDueDateStatus, getLocalDateString, isWithinNextDays } from "./utils/dateUtils";
import { GROUP_MODES } from "./utils/groupTasks";
import { getRemainingMinutes } from "./utils/taskStats";
import { filterTasks, sortTasks } from "./utils/taskFilter";
import { ToastProvider } from "./context/ToastContext";
import { ThemeProvider } from "./context/ThemeContext";
import { useTheme } from "./context/theme-context";
import { FocusMusicProvider } from "./context/FocusMusicContext";
import { useFocusMusic } from "./context/focus-music-context";
import { FocusCompetitionProvider } from "./context/FocusCompetitionContext";
import "./App.css";

const FILTER_STORAGE_KEY = "todo_filter_pref_v1";
const SORT_STORAGE_KEY = "todo_sort_pref_v1";
const VIEW_STORAGE_KEY = "todo_view_pref_v1";
const GROUP_STORAGE_KEY = "todo_group_pref_v1";
const VALID_FILTERS = ["all", "active", "completed", "starred", "today", "upcoming", "overdue", "trash"];
const VALID_SORTS = ["default", "manual", "newest", "dueDate", "priority", "name"];
const VALID_VIEWS = ["list", "kanban", "calendar"];
const VALID_GROUPS = Object.values(GROUP_MODES);

function getStoredPref(key, validValues, fallback) {
  try {
    const val = localStorage.getItem(key);
    return validValues.includes(val) ? val : fallback;
  } catch {
    return fallback;
  }
}

function AppContent() {
  const {
    todoItems,
    categories = DEFAULT_CATEGORIES,
    undo,
    redo,
    clearAll,
    clearCompleted,
    toggleAllCompleted,
    toggleItem,
    togglePinItem,
    softDeleteItem,
    updateItem,
    rescheduleOverdueToToday,
    bulkComplete,
    bulkDelete,
    bulkUpdatePriority,
    bulkUpdateCategory,
    bulkReschedule,
  } = useTodo();
  const { toggleTheme } = useTheme();
  const {
    togglePlay: toggleFocusMusic,
    nextTrack: nextFocusTrack,
    toggleLayer: toggleFocusLayer,
  } = useFocusMusic();
  const [filter, setFilter] = useState(() => getStoredPref(FILTER_STORAGE_KEY, VALID_FILTERS, "all"));
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState(() => getStoredPref(SORT_STORAGE_KEY, VALID_SORTS, "default"));
  const [groupBy, setGroupBy] = useState(() => getStoredPref(GROUP_STORAGE_KEY, VALID_GROUPS, GROUP_MODES.NONE));
  const [viewMode, setViewMode] = useState(() => getStoredPref(VIEW_STORAGE_KEY, VALID_VIEWS, "list"));
  const [selectedTag, setSelectedTag] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedPriority, setSelectedPriority] = useState("all");
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [focusedItemId, setFocusedItemId] = useState(null);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(FILTER_STORAGE_KEY, filter);
    } catch {
      // ignore storage errors
    }
  }, [filter]);

  useEffect(() => {
    try {
      localStorage.setItem(SORT_STORAGE_KEY, sortBy);
    } catch {
      // ignore storage errors
    }
  }, [sortBy]);

  useEffect(() => {
    try {
      localStorage.setItem(GROUP_STORAGE_KEY, groupBy);
    } catch {
      // ignore storage errors
    }
  }, [groupBy]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, viewMode);
    } catch {
      // ignore storage errors
    }
  }, [viewMode]);

  const nonTrashedItems = todoItems.filter((t) => !t.trashed);
  const trashedItems = todoItems.filter((t) => t.trashed);

  const allTags = Array.from(
    new Set(nonTrashedItems.flatMap((item) => (Array.isArray(item.tags) ? item.tags : [])))
  ).filter(Boolean);

  const allCategories = Array.from(
    new Set(nonTrashedItems.map((item) => item.category).filter(Boolean))
  );

  const todayStr = getLocalDateString();
  const completedToday = nonTrashedItems.filter((item) => {
    if (!item.completed || !item.completedAt) return false;
    const dt = new Date(item.completedAt);
    return !Number.isNaN(dt.getTime()) && getLocalDateString(dt) === todayStr;
  }).length;
  const remainingMinutes = getRemainingMinutes(nonTrashedItems);

  const counts = {
    all: nonTrashedItems.length,
    active: nonTrashedItems.filter((t) => !t.completed).length,
    completed: nonTrashedItems.filter((t) => t.completed).length,
    starred: nonTrashedItems.filter((t) => t.isPinned).length,
    today: nonTrashedItems.filter((t) => getDueDateStatus(t.dueDate, t.completed, t.dueTime)?.type === "today").length,
    upcoming: nonTrashedItems.filter((t) => !t.completed && isWithinNextDays(t.dueDate, 7)).length,
    overdue: nonTrashedItems.filter((t) => getDueDateStatus(t.dueDate, t.completed, t.dueTime)?.type === "overdue").length,
    trash: trashedItems.length,
  };

  useEffect(() => {
    const pendingCount = counts.active;
    document.title = pendingCount > 0 ? `(${pendingCount}) My To-Do List` : "My To-Do List";
  }, [counts.active]);

  const filteredItems = useMemo(
    () =>
      filterTasks(nonTrashedItems, {
        filter,
        selectedCategory,
        selectedPriority,
        selectedTag,
        searchQuery,
      }),
    [nonTrashedItems, filter, selectedCategory, selectedPriority, selectedTag, searchQuery]
  );

  const sortedItems = useMemo(() => sortTasks(filteredItems, sortBy), [filteredItems, sortBy]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
      const isInput = activeTag === "input" || activeTag === "textarea" || activeTag === "select";

      if ((e.ctrlKey || e.metaKey) && key === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !isInput && key === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          if (redo) redo();
        } else if (undo) {
          undo();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !isInput && key === "y") {
        e.preventDefault();
        if (redo) redo();
        return;
      }

      if (e.key === "?" && !isInput) {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
      } else if (e.key === "/" && !isInput) {
        e.preventDefault();
        const searchInput = document.querySelector('input[aria-label="Find a task"], input[placeholder*="Find"]');
        searchInput?.focus();
      } else if (key === "n" && !isInput) {
        e.preventDefault();
        const taskInput = document.querySelector("input.todo");
        taskInput?.focus();
      } else if (key === "m" && !isInput) {
        e.preventDefault();
        toggleFocusMusic();
      } else if (key === "l" && !isInput) {
        e.preventDefault();
        setIsLeaderboardOpen((prev) => !prev);
      } else if (
        !isInput &&
        viewMode === "list" &&
        filter !== "trash" &&
        sortedItems.length > 0 &&
        (key === "j" || key === "k")
      ) {
        e.preventDefault();
        const ids = sortedItems.map((it) => it.id || it.name);
        const currentIdx = ids.indexOf(focusedItemId);
        if (key === "j") {
          const nextIdx = currentIdx < ids.length - 1 ? currentIdx + 1 : 0;
          setFocusedItemId(ids[nextIdx]);
        } else {
          const prevIdx = currentIdx > 0 ? currentIdx - 1 : ids.length - 1;
          setFocusedItemId(ids[prevIdx]);
        }
      } else if (!isInput && focusedItemId && viewMode === "list" && filter !== "trash") {
        if (e.key === " " || key === "x") {
          e.preventDefault();
          toggleItem(focusedItemId);
        } else if (key === "s") {
          e.preventDefault();
          togglePinItem(focusedItemId);
        } else if (key === "d") {
          e.preventDefault();
          softDeleteItem(focusedItemId);
          setFocusedItemId(null);
        } else if (key === "t") {
          e.preventDefault();
          updateItem(focusedItemId, { dueDate: addDaysToLocalDate(0) });
        }
      } else if (e.key === "Escape") {
        setIsShortcutsOpen(false);
        setIsCommandPaletteOpen(false);
        setIsLeaderboardOpen(false);
        setFocusedItemId(null);
        if (isInput && document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    toggleFocusMusic,
    undo,
    redo,
    viewMode,
    filter,
    sortedItems,
    focusedItemId,
    toggleItem,
    togglePinItem,
    softDeleteItem,
    updateItem,
  ]);

  const hasActiveFilters =
    filter !== "all" ||
    Boolean(searchQuery.trim()) ||
    Boolean(selectedTag) ||
    Boolean(selectedCategory) ||
    selectedPriority !== "all";

  const handleResetFilters = () => {
    setFilter("all");
    setSearchQuery("");
    setSelectedTag(null);
    setSelectedCategory(null);
    setSelectedPriority("all");
  };

  const validSelectedIds = selectedIds.filter((id) =>
    sortedItems.some((item) => (item.id || item.name) === id)
  );

  const handleToggleSelectId = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectionMode = () => {
    setIsSelectionMode((prev) => {
      if (prev) setSelectedIds([]);
      return !prev;
    });
  };

  const commands = [
    { id: "new-task", label: "Add a New Task", category: "Task", action: () => document.querySelector("input.todo")?.focus() },
    { id: "search", label: "Find a Task", category: "Search", action: () => document.querySelector('input[placeholder*="Find"]')?.focus() },
    { id: "undo", label: "Undo Last Change", category: "Edit", action: undo },
    { id: "redo", label: "Redo Change", category: "Edit", action: redo },
    { id: "view-list", label: "Show as List", category: "View", action: () => setViewMode("list") },
    { id: "view-kanban", label: "Show as Columns", category: "View", action: () => setViewMode("kanban") },
    { id: "view-calendar", label: "Show as Calendar", category: "View", action: () => setViewMode("calendar") },
    { id: "group-none", label: "Ungroup List", category: "View", action: () => { setViewMode("list"); setGroupBy(GROUP_MODES.NONE); } },
    { id: "group-date", label: "Group by Due Date", category: "View", action: () => { setViewMode("list"); setGroupBy(GROUP_MODES.DUE_DATE); } },
    { id: "group-cat", label: "Group by Group Name", category: "View", action: () => { setViewMode("list"); setGroupBy(GROUP_MODES.CATEGORY); } },
    { id: "group-pri", label: "Group by Importance", category: "View", action: () => { setViewMode("list"); setGroupBy(GROUP_MODES.PRIORITY); } },
    { id: "filter-all", label: "Show All Tasks", category: "Filter", action: () => setFilter("all") },
    { id: "filter-active", label: "Show To-Do Tasks", category: "Filter", action: () => setFilter("active") },
    { id: "filter-today", label: "Show Tasks Due Today", category: "Filter", action: () => setFilter("today") },
    { id: "filter-upcoming", label: "Show Next 7 Days", category: "Filter", action: () => setFilter("upcoming") },
    { id: "filter-overdue", label: "Show Overdue Tasks", category: "Filter", action: () => setFilter("overdue") },
    { id: "filter-starred", label: "Show Starred Tasks", category: "Filter", action: () => setFilter("starred") },
    { id: "reschedule-overdue", label: "Move Overdue Tasks to Today", category: "Actions", action: rescheduleOverdueToToday },
    { id: "reset-filters", label: "Show Everything (Clear Filters)", category: "Filter", action: handleResetFilters },
    { id: "toggle-select", label: "Pick Multiple Tasks", category: "Actions", action: () => { setViewMode("list"); handleToggleSelectionMode(); } },
    { id: "open-leaderboard", label: "Open Focus Leaderboard", category: "Tools", action: () => setIsLeaderboardOpen(true) },
    { id: "toggle-music", label: "Play or Pause Music", category: "Music", action: toggleFocusMusic },
    { id: "next-track", label: "Next Music Track", category: "Music", action: nextFocusTrack },
    { id: "toggle-layer", label: "Toggle Extra Background Sound", category: "Music", action: toggleFocusLayer },
    { id: "toggle-theme", label: "Switch Light / Dark Mode", category: "Look", action: toggleTheme },
    { id: "shortcuts", label: "Show Keyboard Help", category: "Help", action: () => setIsShortcutsOpen(true) },
  ];

  const inProgressTasks = nonTrashedItems.filter(
    (t) => !t.completed && t.status === TASK_STATUS.IN_PROGRESS
  );
  const focusTask =
    inProgressTasks[0] ||
    nonTrashedItems.find((t) => !t.completed && t.isPinned) ||
    nonTrashedItems.find((t) => !t.completed) ||
    null;

  return (
    <div className={`todo-container container-fluid ${viewMode !== "list" ? "todo-container-wide" : ""}`}>
      <Header
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
        focusTask={focusTask}
        activeCount={counts.active}
      />
      <Item1 />
      <TaskStats
        total={counts.all}
        completed={counts.completed}
        remainingMinutes={remainingMinutes}
        completedToday={completedToday}
      />
      {(counts.all > 0 || counts.trash > 0) && (
        <>
          <div className="d-flex align-items-center justify-content-between gap-2 my-2 flex-wrap">
            <div className="flex-grow-1" style={{ minWidth: "180px" }}>
              <SearchBar searchQuery={searchQuery} onSearchChange={setSearchQuery} />
            </div>
            <ViewSwitcher viewMode={viewMode} onViewChange={setViewMode} />
          </div>
          <TaskFilters
            currentFilter={filter}
            onFilterChange={setFilter}
            counts={counts}
            visibleCount={sortedItems.length}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
            onClearCompleted={clearCompleted}
            onClearAll={clearAll}
            onToggleAll={toggleAllCompleted}
            sortBy={sortBy}
            onSortChange={setSortBy}
            groupBy={viewMode === "list" ? groupBy : GROUP_MODES.NONE}
            onGroupChange={viewMode === "list" ? setGroupBy : undefined}
            allTags={allTags}
            selectedTag={selectedTag}
            onSelectTag={setSelectedTag}
            allCategories={allCategories}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            selectedPriority={selectedPriority}
            onSelectPriority={setSelectedPriority}
            isSelectionMode={isSelectionMode}
            onToggleSelectionMode={viewMode === "list" ? handleToggleSelectionMode : undefined}
            onRescheduleOverdue={rescheduleOverdueToToday}
            onOpenShortcuts={() => setIsShortcutsOpen(true)}
          />
        </>
      )}
      {viewMode === "list" && isSelectionMode && (
        <BulkActionBar
          selectedCount={validSelectedIds.length}
          totalVisibleCount={sortedItems.length}
          categories={categories}
          onSelectAll={() => setSelectedIds(sortedItems.map((item) => item.id || item.name))}
          onDeselectAll={() => setSelectedIds([])}
          onBulkComplete={() => {
            bulkComplete(validSelectedIds);
            setSelectedIds([]);
          }}
          onBulkDelete={() => {
            bulkDelete(validSelectedIds);
            setSelectedIds([]);
          }}
          onBulkPriority={(priority) => {
            bulkUpdatePriority(validSelectedIds, priority);
          }}
          onBulkCategory={(cat) => {
            bulkUpdateCategory(validSelectedIds, cat);
          }}
          onBulkReschedule={(target) => {
            bulkReschedule(validSelectedIds, target);
          }}
          onExitSelection={() => {
            setIsSelectionMode(false);
            setSelectedIds([]);
          }}
        />
      )}
      <div className="app-workspace-content">
      {filter === "trash" ? (
        <TrashView trashedItems={trashedItems} />
      ) : (
        <>
          {viewMode !== "calendar" && (
            <Welcomemess
              todoitems={sortedItems}
              hasActiveFilters={hasActiveFilters}
              onResetFilters={handleResetFilters}
            />
          )}
          {viewMode === "calendar" ? (
            <CalendarView todoitems={sortedItems} />
          ) : (
            sortedItems.length > 0 && (
              viewMode === "kanban" ? (
                <KanbanBoard todoitems={sortedItems} searchQuery={searchQuery} />
              ) : (
                <Todoitems
                  todoitems={sortedItems}
                  sortBy={sortBy}
                  groupBy={groupBy}
                  currentFilter={filter}
                  canReorder={!hasActiveFilters}
                  selectedTag={selectedTag}
                  onSelectTag={(tag) => setSelectedTag((prev) => (prev === tag ? null : tag))}
                  selectedCategory={selectedCategory}
                  onSelectCategory={(cat) => setSelectedCategory((prev) => (prev === cat ? null : cat))}
                  isSelectionMode={isSelectionMode}
                  selectedIds={validSelectedIds}
                  onToggleSelect={handleToggleSelectId}
                  searchQuery={searchQuery}
                  focusedItemId={focusedItemId}
                />
              )
            )
          )}
        </>
      )}
      </div>
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        commands={commands}
      />
      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />
      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
      />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <FocusMusicProvider>
          <FocusCompetitionProvider>
            <TodoItemsContextProvider>
              <AppContent />
            </TodoItemsContextProvider>
          </FocusCompetitionProvider>
        </FocusMusicProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
