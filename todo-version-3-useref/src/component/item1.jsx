import { useRef, useEffect, useState, useMemo } from "react";
import { RiAddLine, RiArrowDownSLine, RiArrowUpSLine, RiSparklingLine } from "react-icons/ri";
import { useTodo } from "../store/todo-context";
import {
  PRIORITY_LEVELS,
  DEFAULT_CATEGORIES,
  RECURRENCE_OPTIONS,
  TIME_ESTIMATE_OPTIONS,
} from "../models/todo";
import {
  addDaysToLocalDate,
  formatDuration,
  formatFriendlyDate,
  formatTime12Hour,
} from "../utils/dateUtils";
import { parseTaskInput } from "../utils/parseTaskInput";
import TemplatesMenu from "./TemplatesMenu";

const PRIORITY_LABELS = {
  low: "Low",
  medium: "Normal",
  high: "Important",
  urgent: "Urgent",
};

function Item1({ onnewitem }) {
  const context = useTodo();
  const categories = context.categories || DEFAULT_CATEGORIES;
  const templates = context.templates || [];
  const todonameelement = useRef();
  const duedateelement = useRef();
  const duetimeelement = useRef();

  const [draftTitle, setDraftTitle] = useState("");
  const [useSmartParse, setUseSmartParse] = useState(true);
  const [showOptions, setShowOptions] = useState(false);
  const [priority, setPriority] = useState(PRIORITY_LEVELS.MEDIUM);
  const [category, setCategory] = useState("General");
  const [recurrence, setRecurrence] = useState(RECURRENCE_OPTIONS.NONE);
  const [estimatedMinutes, setEstimatedMinutes] = useState(0);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    todonameelement.current?.focus();
  }, []);

  const parsedPreview = useMemo(() => {
    if (!useSmartParse || !draftTitle.trim()) return null;
    const result = parseTaskInput(draftTitle, { categories });
    return result.hasMatches ? result : null;
  }, [draftTitle, useSmartParse, categories]);

  const handleAddTag = (e) => {
    if (e) e.preventDefault();
    const clean = tagInput.trim().replace(/^#/, "");
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const setQuickDueDate = (days) => {
    if (duedateelement.current) {
      duedateelement.current.value = days === null ? "" : addDaysToLocalDate(days);
    }
  };

  const handlebuttonclk = (event) => {
    if (event) event.preventDefault();
    const rawName = (todonameelement.current ? todonameelement.current.value : draftTitle).trim();
    const manualDate = duedateelement.current ? duedateelement.current.value : "";
    const manualTime = duetimeelement.current ? duetimeelement.current.value : "";

    if (!rawName) return;

    const parsed = useSmartParse ? parseTaskInput(rawName, { categories }) : null;
    const finalName = parsed?.hasMatches ? parsed.name : rawName;
    const finalDate = manualDate || parsed?.dueDate || "";
    const finalTime = manualTime || parsed?.dueTime || "";
    const finalPriority =
      priority !== PRIORITY_LEVELS.MEDIUM ? priority : parsed?.priority || PRIORITY_LEVELS.MEDIUM;
    const finalCategory = category !== "General" ? category : parsed?.category || "General";
    const finalRecurrence =
      recurrence !== RECURRENCE_OPTIONS.NONE
        ? recurrence
        : parsed?.recurrence || RECURRENCE_OPTIONS.NONE;
    const finalEstimate = estimatedMinutes > 0 ? estimatedMinutes : parsed?.estimatedMinutes || 0;
    const mergedTags = Array.from(new Set([...tags, ...(parsed?.tags || [])]));

    if (todonameelement.current) todonameelement.current.value = "";
    if (duedateelement.current) duedateelement.current.value = "";
    if (duetimeelement.current) duetimeelement.current.value = "";

    const newItemData = {
      name: finalName,
      dueDate: finalDate,
      dueTime: finalTime,
      priority: finalPriority,
      category: finalCategory,
      recurrence: finalRecurrence,
      estimatedMinutes: finalEstimate,
      tags: mergedTags,
      description: description.trim(),
    };

    if (onnewitem) {
      onnewitem(newItemData);
    } else {
      context.addNewItem(newItemData);
    }

    setDraftTitle("");
    setUseSmartParse(true);
    setPriority(PRIORITY_LEVELS.MEDIUM);
    setCategory("General");
    setRecurrence(RECURRENCE_OPTIONS.NONE);
    setEstimatedMinutes(0);
    setTags([]);
    setTagInput("");
    setDescription("");
    setShowOptions(false);
  };

  const hasCustomOptions =
    priority !== PRIORITY_LEVELS.MEDIUM ||
    category !== "General" ||
    recurrence !== RECURRENCE_OPTIONS.NONE ||
    estimatedMinutes > 0 ||
    tags.length > 0 ||
    Boolean(description.trim());

  return (
    <div className="container-fluid px-0 mb-3">
      <form onSubmit={handlebuttonclk} className="task-input-form p-2 p-sm-3 rounded-3 border bg-body">
        <div className="d-flex gap-2 align-items-center flex-wrap flex-sm-nowrap">
          <input
            type="text"
            className="todo form-control border-0 bg-transparent shadow-none flex-grow-1 fs-6 px-2"
            placeholder="Add a task (try: Call Sam tomorrow 5pm !high)"
            ref={todonameelement}
            onChange={(e) => setDraftTitle(e.target.value)}
            aria-label="New task title"
          />
          <div className="d-flex align-items-center gap-2 ms-auto">
            {templates.length > 0 && !onnewitem && (
              <TemplatesMenu
                templates={templates}
                onUseTemplate={context.addFromTemplate}
                onDeleteTemplate={context.deleteTemplate}
              />
            )}
            <button
              type="button"
              className={`btn btn-sm d-inline-flex align-items-center gap-1 rounded-pill px-3 py-2 ${
                showOptions || hasCustomOptions ? "btn-outline-primary" : "btn-outline-secondary"
              }`}
              onClick={() => setShowOptions((prev) => !prev)}
              title="Add due date, importance, group, time estimate, or notes"
              aria-label="Add extra details"
              aria-expanded={showOptions}
            >
              {showOptions ? <RiArrowUpSLine size={16} /> : <RiArrowDownSLine size={16} />}
              <span>{showOptions ? "Less" : "Details"}</span>
            </button>
            <button
              type="submit"
              className="btn btn-primary d-inline-flex align-items-center gap-1 px-3 py-2 rounded-3 fw-semibold"
              title="Add Task"
            >
              <RiAddLine size={18} />
              <span>Add Task</span>
            </button>
          </div>
        </div>

        {parsedPreview && (
          <div className="quick-add-preview mt-2 pt-2 border-top px-1 small">
            <span className="text-primary d-inline-flex align-items-center gap-1 fw-medium me-1">
              <RiSparklingLine size={14} />
              <span>Will add:</span>
            </span>
            {parsedPreview.dueDate && (
              <span className="badge bg-primary-subtle text-primary-emphasis fw-normal">
                {formatFriendlyDate(parsedPreview.dueDate)}
              </span>
            )}
            {parsedPreview.dueTime && (
              <span className="badge bg-primary-subtle text-primary-emphasis fw-normal">
                {formatTime12Hour(parsedPreview.dueTime)}
              </span>
            )}
            {parsedPreview.priority && (
              <span className="badge bg-warning-subtle text-warning-emphasis fw-normal">
                {PRIORITY_LABELS[parsedPreview.priority] || parsedPreview.priority}
              </span>
            )}
            {parsedPreview.category && (
              <span className="badge bg-info-subtle text-info-emphasis fw-normal">
                {parsedPreview.category}
              </span>
            )}
            {parsedPreview.recurrence && (
              <span className="badge bg-secondary-subtle text-secondary-emphasis fw-normal">
                Every {parsedPreview.recurrence === "daily" ? "day" : parsedPreview.recurrence === "weekly" ? "week" : "month"}
              </span>
            )}
            {parsedPreview.estimatedMinutes > 0 && (
              <span className="badge bg-body-secondary text-body fw-normal">
                ~{formatDuration(parsedPreview.estimatedMinutes)}
              </span>
            )}
            {parsedPreview.tags.map((tag) => (
              <span key={tag} className="badge bg-body-secondary text-body-secondary fw-normal">
                #{tag}
              </span>
            ))}
            <button
              type="button"
              className="btn btn-link btn-sm py-0 px-1 text-decoration-none ms-auto"
              onClick={() => setUseSmartParse(false)}
            >
              Keep plain text
            </button>
          </div>
        )}

        {!useSmartParse && draftTitle.trim() && (
          <div className="mt-2 pt-2 border-top px-1 small d-flex justify-content-between align-items-center">
            <span className="text-muted">Keeping text exactly as typed.</span>
            <button
              type="button"
              className="btn btn-link btn-sm py-0 px-1 text-decoration-none"
              onClick={() => setUseSmartParse(true)}
            >
              Turn smart dates back on
            </button>
          </div>
        )}

        {showOptions && (
          <div className="mt-3 pt-3 border-top px-1">
            <div className="mb-3">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-1">
                <label className="small fw-medium text-secondary mb-0">When is it due?</label>
                <div className="d-flex align-items-center gap-1 flex-wrap">
                  <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-2 rounded-pill" onClick={() => setQuickDueDate(0)}>
                    Today
                  </button>
                  <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-2 rounded-pill" onClick={() => setQuickDueDate(1)}>
                    Tomorrow
                  </button>
                  <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-2 rounded-pill" onClick={() => setQuickDueDate(7)}>
                    Next week
                  </button>
                  <button type="button" className="btn btn-sm btn-link text-muted py-0 px-1 text-decoration-none" onClick={() => setQuickDueDate(null)}>
                    Clear
                  </button>
                </div>
              </div>
              <div className="row g-2">
                <div className="col-7 col-sm-6">
                  <input
                    type="date"
                    className="inputdate form-control form-control-sm"
                    ref={duedateelement}
                    title="Due date"
                    aria-label="Due date"
                  />
                </div>
                <div className="col-5 col-sm-6">
                  <input
                    type="time"
                    className="form-control form-control-sm"
                    ref={duetimeelement}
                    title="Optional time"
                    aria-label="Due time"
                  />
                </div>
              </div>
            </div>

            <div className="row g-2 mb-3">
              <div className="col-6 col-sm-3">
                <label className="small fw-medium text-secondary mb-1 d-block">Importance</label>
                <select
                  className="form-select form-select-sm"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  aria-label="Importance"
                >
                  <option value={PRIORITY_LEVELS.LOW}>Low</option>
                  <option value={PRIORITY_LEVELS.MEDIUM}>Normal</option>
                  <option value={PRIORITY_LEVELS.HIGH}>Important</option>
                  <option value={PRIORITY_LEVELS.URGENT}>Urgent</option>
                </select>
              </div>
              <div className="col-6 col-sm-3">
                <label className="small fw-medium text-secondary mb-1 d-block">Group</label>
                <select
                  className="form-select form-select-sm"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label="Group"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-6 col-sm-3">
                <label className="small fw-medium text-secondary mb-1 d-block">Repeat</label>
                <select
                  className="form-select form-select-sm"
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value)}
                  aria-label="Repeat frequency"
                >
                  <option value={RECURRENCE_OPTIONS.NONE}>Never</option>
                  <option value={RECURRENCE_OPTIONS.DAILY}>Every day</option>
                  <option value={RECURRENCE_OPTIONS.WEEKLY}>Every week</option>
                  <option value={RECURRENCE_OPTIONS.MONTHLY}>Every month</option>
                </select>
              </div>
              <div className="col-6 col-sm-3">
                <label className="small fw-medium text-secondary mb-1 d-block">Time needed</label>
                <select
                  className="form-select form-select-sm"
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  aria-label="Time estimate"
                >
                  {TIME_ESTIMATE_OPTIONS.map((mins) => (
                    <option key={mins} value={mins}>
                      {mins === 0 ? "No estimate" : formatDuration(mins)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-3">
              <label className="small fw-medium text-secondary mb-1 d-block">Notes (optional)</label>
              <textarea
                className="form-control form-control-sm"
                rows="2"
                placeholder="Write any extra details or reminders..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <label className="small fw-medium text-secondary mb-1 d-block">Labels (optional)</label>
              <div className="input-group input-group-sm" style={{ maxWidth: "280px" }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. home, bills, phone call"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={handleAddTag}
                  disabled={!tagInput.trim()}
                >
                  Add
                </button>
              </div>
              {tags.length > 0 && (
                <div className="mt-2 d-flex align-items-center gap-1 flex-wrap">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="badge bg-secondary-subtle text-secondary border d-inline-flex align-items-center gap-1"
                    >
                      {t}
                      <button
                        type="button"
                        className="btn-close"
                        style={{ fontSize: "0.55rem" }}
                        onClick={() => handleRemoveTag(t)}
                        aria-label={`Remove label ${t}`}
                      />
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

export default Item1;
