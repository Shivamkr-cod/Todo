import { useState } from "react";
import { RiArrowDownSLine, RiArrowRightSLine } from "react-icons/ri";
import Todoitem from "./todoitem";
import { useTodo } from "../store/todo-context";
import { GROUP_MODES, groupTasks } from "../utils/groupTasks";

const COLLAPSE_FINISHED_KEY = "todo_collapse_finished_v1";

function getInitialCollapsePref() {
  try {
    const val = localStorage.getItem(COLLAPSE_FINISHED_KEY);
    return val === null ? true : val === "true";
  } catch {
    return true;
  }
}

const Todoitems = ({
  todoitems: propItems,
  ondeleteclk,
  ontoggleclk,
  onupdateclk,
  sortBy = "default",
  groupBy = GROUP_MODES.NONE,
  currentFilter = "all",
  canReorder = true,
  selectedTag = null,
  onSelectTag,
  selectedCategory = null,
  onSelectCategory,
  isSelectionMode = false,
  selectedIds = [],
  onToggleSelect,
  searchQuery = "",
  focusedItemId = null,
}) => {
  const context = useTodo();
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [hideFinished, setHideFinished] = useState(getInitialCollapsePref);

  const items = propItems !== undefined ? propItems : context.todoItems;
  const handleDelete = ondeleteclk || context.softDeleteItem || context.deleteItem;
  const handleToggle = ontoggleclk || context.toggleItem;
  const handleUpdate = onupdateclk || context.updateItem;
  const allowReorder =
    canReorder && groupBy === GROUP_MODES.NONE && (sortBy === "manual" || sortBy === "default");

  const toggleHideFinished = () => {
    setHideFinished((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSE_FINISHED_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleDragStart = (id) => {
    if (!allowReorder) return;
    setDraggedId(id);
  };

  const handleDragOver = (e, id) => {
    if (!allowReorder || !draggedId || draggedId === id) return;
    e.preventDefault();
    setDragOverId(id);
  };

  const handleDrop = (targetId) => {
    if (!allowReorder || !draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    if (context.reorderItems) {
      context.reorderItems(draggedId, targetId);
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  const renderCard = (item, index, totalInList) => {
    const itemId = item.id || item.name;
    return (
      <Todoitem
        key={item.id || `${item.name}-${index}`}
        item={item}
        tododate={item.dueDate || item.duedate || ""}
        todoname={item.name}
        ondeleteclk={handleDelete}
        ontoggleclk={handleToggle}
        onupdateclk={handleUpdate}
        canMoveUp={allowReorder && index > 0}
        canMoveDown={allowReorder && index < totalInList - 1}
        allowDrag={allowReorder && totalInList > 1}
        isDragging={draggedId === itemId}
        isDragOver={dragOverId === itemId}
        onDragStart={() => handleDragStart(itemId)}
        onDragOver={(e) => handleDragOver(e, itemId)}
        onDragLeave={() => setDragOverId((prev) => (prev === itemId ? null : prev))}
        onDrop={() => handleDrop(itemId)}
        onDragEnd={handleDragEnd}
        selectedTag={selectedTag}
        onSelectTag={onSelectTag}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        isSelectionMode={isSelectionMode}
        isSelected={selectedIds.includes(itemId)}
        onToggleSelect={() => onToggleSelect && onToggleSelect(itemId)}
        searchQuery={searchQuery}
        isKeyboardFocused={focusedItemId === itemId}
      />
    );
  };

  // In flat "All" view (when not searching), tuck finished tasks neatly into a drawer
  const shouldSplitFinished =
    groupBy === GROUP_MODES.NONE &&
    currentFilter === "all" &&
    !searchQuery.trim() &&
    items.some((t) => t.completed) &&
    items.some((t) => !t.completed);

  if (shouldSplitFinished) {
    const activeItems = items.filter((t) => !t.completed);
    const finishedItems = items.filter((t) => t.completed);

    return (
      <div className="items-container" role="list">
        {activeItems.map((item, idx) => renderCard(item, idx, activeItems.length))}

        <div className="mt-3">
          <button
            type="button"
            className="finished-drawer-toggle"
            onClick={toggleHideFinished}
            aria-expanded={!hideFinished}
          >
            <span className="d-inline-flex align-items-center gap-1">
              {hideFinished ? <RiArrowRightSLine size={16} /> : <RiArrowDownSLine size={16} />}
              <span>Finished</span>
              <span className="badge bg-body-secondary text-muted rounded-pill ms-1">
                {finishedItems.length}
              </span>
            </span>
            <span className="small fw-normal text-muted">
              {hideFinished ? "Show" : "Hide"}
            </span>
          </button>

          {!hideFinished && (
            <div className="mt-1">
              {finishedItems.map((item, idx) => renderCard(item, idx, finishedItems.length))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (groupBy !== GROUP_MODES.NONE) {
    const groups = groupTasks(items, groupBy);
    return (
      <div className="items-container" role="list">
        {groups.map((group) => (
          <section key={group.key} aria-label={group.title}>
            <div className="task-group-header">
              <span>{group.title}</span>
              <span className="badge bg-body-secondary text-muted rounded-pill">
                {group.items.length}
              </span>
            </div>
            {group.items.map((item, idx) => renderCard(item, idx, group.items.length))}
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="items-container" role="list">
      {items.map((item, index) => renderCard(item, index, items.length))}
    </div>
  );
};

export default Todoitems;
