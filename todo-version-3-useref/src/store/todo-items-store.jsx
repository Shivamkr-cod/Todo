import { useReducer, useEffect, useState, useCallback, useMemo } from 'react';
import { todoReducer } from './todo-reducer';
import { TODO_ACTIONS } from './todo-action-types';
import {
  createTodoItem,
  DEFAULT_CATEGORIES,
  PRIORITY_LEVELS,
  RECURRENCE_OPTIONS,
  TASK_STATUS,
} from '../models/todo';
import { useToast } from '../context/toast-context';
import { TodoItemsContext } from './todo-context';
import { addDaysToLocalDate, getLocalDateString, getNextRecurrenceDate } from '../utils/dateUtils';
import {
  createHistoryState,
  pushHistoryState,
  undoHistory,
  redoHistory,
} from '../utils/todoHistory';
import {
  STARTER_TEMPLATES,
  loadCustomGroups,
  saveCustomGroups,
  loadSavedTemplates,
  saveTemplatesList,
  normalizeCustomGroups,
  normalizeTemplate,
} from '../utils/storagePrefs';

const STORAGE_KEY = 'todo_items_storage_v1';

const INITIAL_TODOS = [
  createTodoItem({
    name: 'Review project backlog and prioritize tasks',
    dueDate: getLocalDateString(),
    priority: PRIORITY_LEVELS.HIGH,
    category: 'Work',
    tags: ['React', 'Architecture'],
    estimatedMinutes: 30,
  }),
  createTodoItem({
    name: 'Buy organic milk and groceries',
    dueDate: getLocalDateString(new Date(Date.now() + 86400000)),
    priority: PRIORITY_LEVELS.LOW,
    category: 'Personal',
    tags: ['Shopping'],
    estimatedMinutes: 20,
  }),
];

const getInitialTodos = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to load tasks from localStorage:', err);
  }
  return INITIAL_TODOS;
};

const HISTORY_INTERNAL_ACTIONS = {
  UNDO: '__UNDO__',
  REDO: '__REDO__',
};

const SKIP_HISTORY_ACTIONS = new Set([TODO_ACTIONS.INCREMENT_POMODORO]);

function historyTodoReducer(history, action) {
  if (action.type === HISTORY_INTERNAL_ACTIONS.UNDO) {
    return undoHistory(history);
  }
  if (action.type === HISTORY_INTERNAL_ACTIONS.REDO) {
    return redoHistory(history);
  }
  const nextPresent = todoReducer(history.present, action);
  if (nextPresent === history.present) return history;
  if (SKIP_HISTORY_ACTIONS.has(action.type)) {
    return { ...history, present: nextPresent };
  }
  return pushHistoryState(history, nextPresent);
}

export const TodoItemsContextProvider = ({ children }) => {
  const [history, dispatch] = useReducer(
    historyTodoReducer,
    undefined,
    () => createHistoryState(getInitialTodos())
  );
  const todoItems = history.present;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  const [customCategories, setCustomCategories] = useState(() => loadCustomGroups());
  const [savedTemplates, setSavedTemplates] = useState(() => loadSavedTemplates());
  const { showToast } = useToast();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todoItems));
    } catch (err) {
      console.error('Failed to persist tasks to localStorage:', err);
    }
  }, [todoItems]);

  useEffect(() => {
    saveCustomGroups(customCategories);
  }, [customCategories]);

  useEffect(() => {
    saveTemplatesList(savedTemplates);
  }, [savedTemplates]);

  const categories = useMemo(
    () => [...DEFAULT_CATEGORIES, ...customCategories],
    [customCategories]
  );

  const templates = useMemo(
    () => [...savedTemplates, ...STARTER_TEMPLATES],
    [savedTemplates]
  );

  const undo = useCallback(() => {
    if (!canUndo) return;
    dispatch({ type: HISTORY_INTERNAL_ACTIONS.UNDO });
    if (showToast) showToast('Undid last change', 'info', 2500);
  }, [canUndo, showToast]);

  const redo = useCallback(() => {
    if (!canRedo) return;
    dispatch({ type: HISTORY_INTERNAL_ACTIONS.REDO });
    if (showToast) showToast('Redid change', 'info', 2500);
  }, [canRedo, showToast]);

  const addNewItem = (itemData) => {
    dispatch({
      type: TODO_ACTIONS.ADD_ITEM,
      payload: itemData,
    });
    if (showToast) {
      showToast(`Added "${itemData.name}"`, 'success', 2500);
    }
  };

  const restoreItem = (item, index) => {
    if (!item) return;
    dispatch({
      type: TODO_ACTIONS.RESTORE_ITEM,
      payload: { item, index },
    });
    if (showToast) {
      showToast(`Put back "${item.name}"`, 'success');
    }
  };

  const deleteItem = (idOrName) => {
    const targetId = typeof idOrName === 'string' ? idOrName : idOrName?.id || idOrName?.name;
    const itemIndex = todoItems.findIndex((it) => (it.id ? it.id === targetId : it.name === targetId));
    const targetItem = itemIndex !== -1 ? todoItems[itemIndex] : null;

    dispatch({
      type: TODO_ACTIONS.DELETE_ITEM,
      payload: typeof idOrName === 'string' ? { id: idOrName, name: idOrName } : idOrName,
    });

    if (showToast) {
      if (targetItem) {
        showToast(
          `Removed "${targetItem.name}" forever`,
          'info',
          5000,
          {
            label: 'Undo',
            onClick: () => restoreItem(targetItem, itemIndex),
          }
        );
      } else {
        showToast('Task removed', 'info');
      }
    }
  };

  const restoreFromTrash = (idOrName) => {
    const targetId = typeof idOrName === 'string' ? idOrName : idOrName?.id || idOrName?.name;
    const targetItem = todoItems.find((it) => (it.id ? it.id === targetId : it.name === targetId));

    dispatch({
      type: TODO_ACTIONS.RESTORE_FROM_TRASH,
      payload: typeof idOrName === 'string' ? { id: idOrName, name: idOrName } : idOrName,
    });
    if (showToast && targetItem) {
      showToast(`Put "${targetItem.name}" back on your list`, 'success');
    }
  };

  const restoreAllTrash = () => {
    const count = todoItems.filter((it) => it.trashed).length;
    if (count === 0) return;
    dispatch({ type: TODO_ACTIONS.RESTORE_ALL_TRASH });
    if (showToast) {
      showToast(`Put ${count} ${count === 1 ? 'task' : 'tasks'} back on your list`, 'success');
    }
  };

  const softDeleteItem = (idOrName) => {
    const targetId = typeof idOrName === 'string' ? idOrName : idOrName?.id || idOrName?.name;
    const targetItem = todoItems.find((it) => (it.id ? it.id === targetId : it.name === targetId));

    dispatch({
      type: TODO_ACTIONS.SOFT_DELETE_ITEM,
      payload: typeof idOrName === 'string' ? { id: idOrName, name: idOrName } : idOrName,
    });

    if (showToast) {
      if (targetItem) {
        showToast(
          `Moved "${targetItem.name}" to Deleted`,
          'info',
          5000,
          {
            label: 'Undo',
            onClick: () => restoreFromTrash(targetId),
          }
        );
      } else {
        showToast('Moved task to Deleted', 'info');
      }
    }
  };

  const emptyTrash = () => {
    const trashedCount = todoItems.filter((it) => it.trashed).length;
    dispatch({ type: TODO_ACTIONS.EMPTY_TRASH });
    if (showToast) {
      showToast(
        trashedCount > 0
          ? `Removed ${trashedCount} deleted ${trashedCount === 1 ? 'task' : 'tasks'} forever`
          : 'Deleted list is empty',
        'info'
      );
    }
  };

  const toggleItem = (idOrName) => {
    const targetId = typeof idOrName === 'string' ? idOrName : idOrName?.id || idOrName?.name;
    const targetItem = todoItems.find((it) => (it.id ? it.id === targetId : it.name === targetId));

    dispatch({
      type: TODO_ACTIONS.TOGGLE_ITEM,
      payload: typeof idOrName === 'string' ? { id: idOrName, name: idOrName } : idOrName,
    });

    if (
      showToast &&
      targetItem &&
      !targetItem.completed &&
      targetItem.recurrence &&
      targetItem.recurrence !== RECURRENCE_OPTIONS.NONE &&
      !targetItem.recurrenceSpawned
    ) {
      const nextDate = getNextRecurrenceDate(targetItem.dueDate, targetItem.recurrence);
      showToast(`Done! Next copy of "${targetItem.name}" set for ${nextDate}`, 'info', 4000);
    }
  };

  const setTaskStatus = (idOrName, status) => {
    const targetId = typeof idOrName === 'string' ? idOrName : idOrName?.id || idOrName?.name;
    const targetItem = todoItems.find((it) => (it.id ? it.id === targetId : it.name === targetId));

    dispatch({
      type: TODO_ACTIONS.SET_TASK_STATUS,
      payload: typeof idOrName === 'string' ? { id: idOrName, name: idOrName, status } : { ...idOrName, status },
    });

    if (
      showToast &&
      status === TASK_STATUS.DONE &&
      targetItem &&
      !targetItem.completed &&
      targetItem.recurrence &&
      targetItem.recurrence !== RECURRENCE_OPTIONS.NONE &&
      !targetItem.recurrenceSpawned
    ) {
      const nextDate = getNextRecurrenceDate(targetItem.dueDate, targetItem.recurrence);
      showToast(`Done! Next copy of "${targetItem.name}" set for ${nextDate}`, 'info', 4000);
    }
  };

  const togglePinItem = (idOrName) => {
    dispatch({
      type: TODO_ACTIONS.TOGGLE_PIN_ITEM,
      payload: typeof idOrName === 'string' ? { id: idOrName, name: idOrName } : idOrName,
    });
  };

  const moveItemUp = (idOrName) => {
    dispatch({
      type: TODO_ACTIONS.MOVE_ITEM_UP,
      payload: typeof idOrName === 'string' ? { id: idOrName, name: idOrName } : idOrName,
    });
  };

  const moveItemDown = (idOrName) => {
    dispatch({
      type: TODO_ACTIONS.MOVE_ITEM_DOWN,
      payload: typeof idOrName === 'string' ? { id: idOrName, name: idOrName } : idOrName,
    });
  };

  const reorderItems = (sourceId, targetId) => {
    dispatch({
      type: TODO_ACTIONS.REORDER_ITEMS,
      payload: { sourceId, targetId },
    });
  };

  const duplicateItem = (idOrName) => {
    dispatch({
      type: TODO_ACTIONS.DUPLICATE_ITEM,
      payload: typeof idOrName === 'string' ? { id: idOrName, name: idOrName } : idOrName,
    });
    if (showToast) {
      showToast('Made a copy of that task', 'success');
    }
  };

  const incrementPomodoro = (idOrName) => {
    dispatch({
      type: TODO_ACTIONS.INCREMENT_POMODORO,
      payload: typeof idOrName === 'string' ? { id: idOrName, name: idOrName } : idOrName,
    });
  };

  const updateItem = (id, updates) => {
    dispatch({
      type: TODO_ACTIONS.UPDATE_ITEM,
      payload: { id, updates },
    });
  };

  const rescheduleOverdueToToday = () => {
    dispatch({ type: TODO_ACTIONS.RESCHEDULE_OVERDUE_TO_TODAY });
    if (showToast) {
      showToast('Moved overdue tasks to today', 'success');
    }
  };

  const bulkReschedule = (ids, target) => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    let dueDate = '';
    if (target === 'today') dueDate = addDaysToLocalDate(0);
    else if (target === 'tomorrow') dueDate = addDaysToLocalDate(1);
    else if (target === 'next_week') dueDate = addDaysToLocalDate(7);
    else if (typeof target === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(target)) dueDate = target;

    dispatch({
      type: TODO_ACTIONS.RESCHEDULE_TASKS,
      payload: { ids, dueDate },
    });
    if (showToast) {
      showToast(
        dueDate
          ? `Moved ${ids.length} ${ids.length === 1 ? 'task' : 'tasks'} to ${target === 'today' ? 'today' : target === 'tomorrow' ? 'tomorrow' : target === 'next_week' ? 'next week' : dueDate}`
          : `Cleared dates on ${ids.length} ${ids.length === 1 ? 'task' : 'tasks'}`,
        'info'
      );
    }
  };

  const clearAll = () => {
    const previousItems = [...todoItems];
    dispatch({ type: TODO_ACTIONS.CLEAR_ALL });
    if (showToast) {
      if (previousItems.length > 0) {
        showToast(
          `Cleared all ${previousItems.length} tasks`,
          'info',
          5000,
          {
            label: 'Undo',
            onClick: () => {
              dispatch({ type: TODO_ACTIONS.SET_ITEMS, payload: previousItems });
              showToast('Brought your tasks back', 'success');
            },
          }
        );
      } else {
        showToast('List is already empty', 'info');
      }
    }
  };

  const clearCompleted = () => {
    const previousItems = [...todoItems];
    const removedCount = previousItems.filter((item) => !item.trashed && item.completed).length;
    dispatch({ type: TODO_ACTIONS.CLEAR_COMPLETED });
    if (showToast) {
      if (removedCount > 0) {
        showToast(
          `Removed ${removedCount} finished ${removedCount === 1 ? 'task' : 'tasks'}`,
          'info',
          5000,
          {
            label: 'Undo',
            onClick: () => {
              dispatch({ type: TODO_ACTIONS.SET_ITEMS, payload: previousItems });
              showToast('Put finished tasks back', 'success');
            },
          }
        );
      } else {
        showToast('No finished tasks to remove', 'info');
      }
    }
  };

  const toggleAllCompleted = () => {
    dispatch({ type: TODO_ACTIONS.MARK_ALL_COMPLETED });
  };

  const bulkComplete = (ids) => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    dispatch({
      type: TODO_ACTIONS.BULK_COMPLETE,
      payload: { ids },
    });
    if (showToast) {
      showToast(`Finished ${ids.length} ${ids.length === 1 ? 'task' : 'tasks'}`, 'success');
    }
  };

  const bulkDelete = (ids) => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    const previousItems = [...todoItems];
    dispatch({
      type: TODO_ACTIONS.BULK_SOFT_DELETE,
      payload: { ids },
    });
    if (showToast) {
      showToast(
        `Moved ${ids.length} ${ids.length === 1 ? 'task' : 'tasks'} to Deleted`,
        'info',
        5000,
        {
          label: 'Undo',
          onClick: () => {
            dispatch({ type: TODO_ACTIONS.SET_ITEMS, payload: previousItems });
            showToast('Put those tasks back', 'success');
          },
        }
      );
    }
  };

  const bulkUpdatePriority = (ids, priority) => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    dispatch({
      type: TODO_ACTIONS.BULK_UPDATE_PRIORITY,
      payload: { ids, priority },
    });
    if (showToast) {
      showToast(`Updated importance for ${ids.length} ${ids.length === 1 ? 'task' : 'tasks'}`, 'info');
    }
  };

  const bulkUpdateCategory = (ids, category) => {
    if (!Array.isArray(ids) || ids.length === 0 || !category) return;
    dispatch({
      type: TODO_ACTIONS.BULK_UPDATE_CATEGORY,
      payload: { ids, category },
    });
    if (showToast) {
      showToast(`Moved ${ids.length} ${ids.length === 1 ? 'task' : 'tasks'} to ${category}`, 'info');
    }
  };

  const addSubtask = (todoId, title) => {
    if (!title || !title.trim()) return;
    dispatch({
      type: TODO_ACTIONS.ADD_SUBTASK,
      payload: { todoId, title: title.trim() },
    });
  };

  const toggleSubtask = (todoId, subtaskId) => {
    dispatch({
      type: TODO_ACTIONS.TOGGLE_SUBTASK,
      payload: { todoId, subtaskId },
    });
  };

  const deleteSubtask = (todoId, subtaskId) => {
    dispatch({
      type: TODO_ACTIONS.DELETE_SUBTASK,
      payload: { todoId, subtaskId },
    });
  };

  const updateSubtask = (todoId, subtaskId, title) => {
    if (!title || !title.trim()) return;
    dispatch({
      type: TODO_ACTIONS.UPDATE_SUBTASK,
      payload: { todoId, subtaskId, title: title.trim() },
    });
  };

  const clearCompletedSubtasks = (todoId) => {
    dispatch({
      type: TODO_ACTIONS.CLEAR_COMPLETED_SUBTASKS,
      payload: { todoId },
    });
  };

  const addCustomCategory = (name) => {
    setCustomCategories((prev) => normalizeCustomGroups([...prev, name]));
    if (showToast) showToast(`Added group "${name.trim()}"`, 'success', 2500);
  };

  const removeCustomCategory = (name) => {
    setCustomCategories((prev) => prev.filter((c) => c.toLowerCase() !== String(name).toLowerCase()));
    if (showToast) showToast(`Removed group "${name}"`, 'info', 2500);
  };

  const saveTemplate = (task) => {
    const tpl = normalizeTemplate({
      name: task?.name,
      category: task?.category,
      priority: task?.priority,
      estimatedMinutes: task?.estimatedMinutes,
      recurrence: task?.recurrence,
      description: task?.description,
      tags: task?.tags,
      subtasks: task?.subtasks,
    });
    if (!tpl) return;
    setSavedTemplates((prev) => [tpl, ...prev]);
    if (showToast) showToast(`Saved "${tpl.name}" as a template`, 'success');
  };

  const deleteTemplate = (templateId) => {
    setSavedTemplates((prev) => prev.filter((t) => t.id !== templateId));
    if (showToast) showToast('Template removed', 'info', 2500);
  };

  const addFromTemplate = (tpl) => {
    if (!tpl) return;
    addNewItem({
      name: tpl.name,
      category: tpl.category,
      priority: tpl.priority,
      estimatedMinutes: tpl.estimatedMinutes || 0,
      recurrence: tpl.recurrence || RECURRENCE_OPTIONS.NONE,
      description: tpl.description || '',
      tags: Array.isArray(tpl.tags) ? tpl.tags : [],
      subtasks: Array.isArray(tpl.subtasks)
        ? tpl.subtasks.map((s) => ({ title: s.title, completed: false }))
        : [],
    });
  };

  const importTodos = (importedList, replace = false) => {
    if (!Array.isArray(importedList)) return;
    const validItems = importedList
      .filter((item) => item && typeof item.name === 'string' && item.name.trim())
      .map((item) => createTodoItem(item));

    if (validItems.length === 0) {
      if (showToast) showToast('No usable tasks found in that file', 'danger');
      return;
    }

    const merged = replace ? validItems : [...validItems, ...todoItems];
    dispatch({ type: TODO_ACTIONS.SET_ITEMS, payload: merged });
    if (showToast) {
      showToast(`Loaded ${validItems.length} ${validItems.length === 1 ? 'task' : 'tasks'}`, 'success');
    }
  };

  return (
    <TodoItemsContext.Provider
      value={{
        todoItems,
        canUndo,
        canRedo,
        undo,
        redo,
        categories,
        customCategories,
        addCustomCategory,
        removeCustomCategory,
        templates,
        saveTemplate,
        deleteTemplate,
        addFromTemplate,
        addNewItem,
        deleteItem,
        softDeleteItem,
        restoreFromTrash,
        restoreAllTrash,
        emptyTrash,
        restoreItem,
        moveItemUp,
        moveItemDown,
        reorderItems,
        toggleItem,
        setTaskStatus,
        togglePinItem,
        duplicateItem,
        incrementPomodoro,
        updateItem,
        rescheduleOverdueToToday,
        bulkReschedule,
        clearAll,
        clearCompleted,
        toggleAllCompleted,
        bulkComplete,
        bulkDelete,
        bulkUpdatePriority,
        bulkUpdateCategory,
        addSubtask,
        toggleSubtask,
        updateSubtask,
        deleteSubtask,
        clearCompletedSubtasks,
        importTodos,
      }}
    >
      {children}
    </TodoItemsContext.Provider>
  );
};
