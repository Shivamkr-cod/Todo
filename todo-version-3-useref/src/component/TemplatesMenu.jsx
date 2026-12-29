import { useState, useRef, useEffect } from "react";
import { RiFileList3Line, RiDeleteBin5Line, RiAddLine } from "react-icons/ri";
import { formatDuration } from "../utils/dateUtils";

function TemplatesMenu({ templates = [], onUseTemplate, onDeleteTemplate }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  if (templates.length === 0) return null;

  return (
    <div className="position-relative" ref={menuRef}>
      <button
        type="button"
        className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1 rounded-pill px-2 py-2"
        onClick={() => setOpen((prev) => !prev)}
        title="Add from a saved template"
        aria-label="Add from template"
        aria-expanded={open}
      >
        <RiFileList3Line size={16} />
        <span className="d-none d-md-inline small">Templates</span>
      </button>

      {open && (
        <div
          className="dropdown-menu show dropdown-menu-end shadow p-1 mt-1"
          style={{ minWidth: "260px", position: "absolute", right: 0, top: "100%", zIndex: 1040 }}
        >
          <div className="px-2 py-1 small fw-semibold text-muted border-bottom mb-1">
            Quick templates
          </div>
          {templates.map((tpl) => {
            const subCount = Array.isArray(tpl.subtasks) ? tpl.subtasks.length : 0;
            const estLabel = formatDuration(tpl.estimatedMinutes);
            return (
              <div
                key={tpl.id}
                className="d-flex align-items-center justify-content-between gap-1 px-1 py-1 rounded dropdown-item-row"
              >
                <button
                  type="button"
                  className="dropdown-item rounded d-flex align-items-start gap-2 py-1 px-2 flex-grow-1 text-start"
                  onClick={() => {
                    if (onUseTemplate) onUseTemplate(tpl);
                    setOpen(false);
                  }}
                >
                  <RiAddLine size={15} className="text-primary mt-1 flex-shrink-0" />
                  <span className="min-w-0">
                    <span className="d-block small fw-medium text-truncate">{tpl.name}</span>
                    <span className="d-block text-muted" style={{ fontSize: "0.72rem" }}>
                      {tpl.category}
                      {subCount > 0 ? ` · ${subCount} steps` : ""}
                      {estLabel ? ` · ~${estLabel}` : ""}
                    </span>
                  </span>
                </button>
                {!tpl.isBuiltIn && onDeleteTemplate && (
                  <button
                    type="button"
                    className="btn btn-sm btn-link text-danger p-1 flex-shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTemplate(tpl.id);
                    }}
                    title="Delete template"
                    aria-label={`Delete template ${tpl.name}`}
                  >
                    <RiDeleteBin5Line size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default TemplatesMenu;
