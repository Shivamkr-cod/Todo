import { useState } from "react";
import { createPortal } from "react-dom";
import { RiAddLine, RiDeleteBin5Line, RiFolderLine } from "react-icons/ri";
import { DEFAULT_CATEGORIES } from "../models/todo";
import { useEscapeKey } from "../hooks/useEscapeKey";

function CustomGroupsModal({
  isOpen,
  onClose,
  customCategories = [],
  onAddCategory,
  onRemoveCategory,
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEscapeKey(isOpen, onClose);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;

    const allExisting = [...DEFAULT_CATEGORIES, ...customCategories].map((c) => c.toLowerCase());
    if (allExisting.includes(clean.toLowerCase())) {
      setError("You already have a group with that name.");
      return;
    }

    if (onAddCategory) onAddCategory(clean);
    setName("");
    setError("");
  };

  const modalContent = (
    <div
      className="modal show d-block"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.45)", zIndex: 1065 }}
      role="dialog"
      aria-modal="true"
      aria-label="Manage task groups"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow">
          <div className="modal-header">
            <h5 className="modal-title d-flex align-items-center gap-2 mb-0">
              <RiFolderLine className="text-primary" />
              <span>Task Groups</span>
            </h5>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              aria-label="Close"
            />
          </div>

          <div className="modal-body">
            <form onSubmit={handleSubmit} className="mb-3">
              <label htmlFor="new-group-name" className="small text-secondary mb-1 d-block">
                Add a new group
              </label>
              <div className="input-group input-group-sm">
                <input
                  id="new-group-name"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Reading, Bills, Study"
                  maxLength={28}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError("");
                  }}
                />
                <button
                  type="submit"
                  className="btn btn-primary d-inline-flex align-items-center gap-1"
                  disabled={!name.trim()}
                >
                  <RiAddLine size={16} />
                  <span>Add</span>
                </button>
              </div>
              {error && <div className="text-danger small mt-1">{error}</div>}
            </form>

            <div className="mb-3">
              <div className="small fw-semibold text-secondary mb-2">Your custom groups</div>
              {customCategories.length === 0 ? (
                <div className="small text-muted border rounded p-2 text-center">
                  No custom groups yet. Add one above to organize tasks your way.
                </div>
              ) : (
                <ul className="list-group list-group-flush border rounded">
                  {customCategories.map((cat) => (
                    <li
                      key={cat}
                      className="list-group-item d-flex align-items-center justify-content-between py-2 px-3"
                    >
                      <span className="small fw-medium">{cat}</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-link text-danger p-0"
                        onClick={() => onRemoveCategory && onRemoveCategory(cat)}
                        aria-label={`Remove group ${cat}`}
                        title={`Remove ${cat}`}
                      >
                        <RiDeleteBin5Line size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="small fw-semibold text-secondary mb-2">Built-in groups</div>
              <div className="d-flex flex-wrap gap-1">
                {DEFAULT_CATEGORIES.map((cat) => (
                  <span key={cat} className="badge bg-body-secondary text-secondary fw-normal px-2 py-1">
                    {cat}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-sm btn-secondary px-3" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modalContent, document.body) : modalContent;
}

export default CustomGroupsModal;
