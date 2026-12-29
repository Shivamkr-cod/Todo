import { formatDuration } from "../utils/dateUtils";

function TaskStats({ total, completed, remainingMinutes = 0, completedToday = 0 }) {
  if (total === 0) return null;

  const percentage = Math.round((completed / total) * 100);
  const label =
    completed === total
      ? `All ${total} ${total === 1 ? "task" : "tasks"} finished!`
      : `${completed} of ${total} ${total === 1 ? "task" : "tasks"} finished`;
  const timeLeftLabel = formatDuration(remainingMinutes);

  return (
    <div className="task-stats-strip my-2 mb-3">
      <div className="d-flex justify-content-between align-items-center mb-1 small flex-wrap gap-1">
        <span className="text-muted fw-medium">
          {label}
          {completedToday > 0 && completed < total && (
            <span className="ms-2 opacity-75">· {completedToday} done today</span>
          )}
          {timeLeftLabel && completed < total && (
            <span className="ms-2 opacity-75">· ~{timeLeftLabel} left</span>
          )}
        </span>
        <span className="text-muted fw-semibold">{percentage}%</span>
      </div>
      <div
        className="progress rounded-pill"
        style={{ height: "6px" }}
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <div
          className={`progress-bar rounded-pill ${percentage === 100 ? "bg-success" : "bg-primary"}`}
          style={{ width: `${percentage}%`, transition: "width 0.3s ease" }}
        />
      </div>
    </div>
  );
}

export default TaskStats;
