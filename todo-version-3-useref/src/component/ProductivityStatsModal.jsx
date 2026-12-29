import {
  RiCloseLine,
  RiBarChartBoxLine,
  RiCheckDoubleLine,
  RiAlarmWarningLine,
  RiListCheck2,
  RiTrophyLine,
} from "react-icons/ri";
import { formatDuration } from "../utils/dateUtils";
import { getTaskHealthSummary } from "../utils/taskStats";
import { useEscapeKey } from "../hooks/useEscapeKey";
import { useFocusCompetition } from "../context/focus-competition-context";

function ProductivityStatsModal({ isOpen, onClose, todoItems = [] }) {
  useEscapeKey(isOpen, onClose);
  const { userStats, userRank, totalParticipants, payoutSummary } = useFocusCompetition();

  if (!isOpen) return null;

  const summary = getTaskHealthSummary(todoItems);
  const { total, completed, active, completionRate, completedToday, overdue, dueToday, remainingMinutes, streakDays, recentDays } = summary;
  const maxDayCount = Math.max(1, ...recentDays.map((d) => d.count));

  // Pomodoro stats
  const totalPomodoros = todoItems.reduce((acc, t) => acc + (Number(t.pomodoros) || 0), 0);
  const totalFocusMinutes = totalPomodoros * 25;
  const focusHours = (totalFocusMinutes / 60).toFixed(1);

  // Subtask metrics
  const allSubtasks = todoItems.flatMap((t) => (Array.isArray(t.subtasks) ? t.subtasks : []));
  const completedSubtasks = allSubtasks.filter((s) => s.completed).length;
  const subtaskRate = allSubtasks.length > 0 ? Math.round((completedSubtasks / allSubtasks.length) * 100) : 0;

  // Priority counts
  const priorities = {
    urgent: todoItems.filter((t) => t.priority?.toLowerCase() === "urgent").length,
    high: todoItems.filter((t) => t.priority?.toLowerCase() === "high").length,
    medium: todoItems.filter((t) => t.priority?.toLowerCase() === "medium").length,
    low: todoItems.filter((t) => t.priority?.toLowerCase() === "low").length,
  };

  const overdueCount = overdue;
  const dueTodayCount = dueToday;
  const pinnedCount = todoItems.filter((t) => t.isPinned).length;
  const remainingLabel = formatDuration(remainingMinutes);

  const categoryStats = Object.entries(
    todoItems.reduce((acc, item) => {
      const cat = item.category || "General";
      if (!acc[cat]) acc[cat] = { total: 0, completed: 0 };
      acc[cat].total += 1;
      if (item.completed) acc[cat].completed += 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1].total - a[1].total);

  return (
    <div
      className="modal show d-block"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.5)", zIndex: 1060 }}
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content border-0 shadow-lg">
          <div className="modal-header border-0 pb-0 justify-content-between">
            <div className="d-flex align-items-center gap-2">
              <RiBarChartBoxLine size={24} className="text-primary" />
              <h5 className="modal-title fw-bold mb-0">Your Progress Summary</h5>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-link text-muted p-0"
              onClick={onClose}
              aria-label="Close"
            >
              <RiCloseLine size={24} />
            </button>
          </div>

          <div className="modal-body p-4">
            {/* Top Stat Cards */}
            <div className="row g-3 mb-4">
              <div className="col-md-3 col-6">
                <div className="p-3 rounded bg-body-tertiary border text-center h-100">
                  <div className="text-muted small">Tasks Finished</div>
                  <div className="fs-3 fw-bold text-success my-1">{completionRate}%</div>
                  <div className="small text-muted">{completed} of {total} done · {active} left</div>
                </div>
              </div>

              <div className="col-md-3 col-6">
                <div className="p-3 rounded bg-body-tertiary border text-center h-100">
                  <div className="text-muted small">Focus Sessions</div>
                  <div className="fs-3 fw-bold text-danger my-1">{totalPomodoros}</div>
                  <div className="small text-muted">~{focusHours} hrs ({totalFocusMinutes}m)</div>
                </div>
              </div>

              <div className="col-md-3 col-6">
                <div className="p-3 rounded bg-body-tertiary border text-center h-100">
                  <div className="text-muted small">Steps Finished</div>
                  <div className="fs-3 fw-bold text-primary my-1">{subtaskRate}%</div>
                  <div className="small text-muted">{completedSubtasks} of {allSubtasks.length} steps</div>
                </div>
              </div>

              <div className="col-md-3 col-6">
                <div className="p-3 rounded bg-body-tertiary border text-center h-100">
                  <div className="text-muted small">Starred &amp; Time Left</div>
                  <div className="fs-3 fw-bold text-warning my-1">{pinnedCount}</div>
                  <div className="small text-muted">
                    {remainingLabel ? `~${remainingLabel} left to do` : "No estimates set"}
                  </div>
                </div>
              </div>
            </div>

            {/* Last 7 Days Activity */}
            <div className="card border-0 bg-body-tertiary p-3 mb-3">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <h6 className="fw-bold mb-0">Last 7 Days</h6>
                <div className="small text-muted">
                  <strong>{completedToday}</strong> done today
                  {streakDays > 0 && (
                    <span className="ms-2">
                      · <strong>{streakDays}</strong> day streak
                    </span>
                  )}
                </div>
              </div>
              <div className="row g-2 text-center">
                {recentDays.map((day) => {
                  const pct = day.count > 0 ? Math.max(16, Math.round((day.count / maxDayCount) * 100)) : 6;
                  return (
                    <div key={day.dateStr} className="col">
                      <div className="small text-muted mb-1" style={{ fontSize: "0.7rem" }}>
                        {day.count > 0 ? day.count : ""}
                      </div>
                      <div className="stats-bar-track">
                        <div
                          className={`stats-bar-fill ${
                            day.count === 0
                              ? "stats-bar-fill-empty"
                              : day.isToday
                                ? "stats-bar-fill-today"
                                : ""
                          }`}
                          style={{ height: `${pct}%` }}
                          title={`${day.label}: ${day.count} finished`}
                        />
                      </div>
                      <div
                        className={`small mt-1 ${day.isToday ? "fw-bold text-primary" : "text-muted"}`}
                        style={{ fontSize: "0.7rem" }}
                      >
                        {day.isToday ? "Today" : day.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Task Health Alert Summary */}
            <div className="alert alert-info d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 py-2">
              <span className="small d-flex align-items-center gap-2">
                <RiTrophyLine size={18} className="text-warning flex-shrink-0" />
                <span>
                  <strong>National Consistency Standing:</strong> Rank{" "}
                  <strong>#{userRank || "-"}</strong> of {totalParticipants} ·{" "}
                  {userStats.monthlyHours}h this month · {userStats.currentStreak}d streak (
                  {userStats.consistencyScore} pts)
                </span>
              </span>
              <span
                className={`badge ${
                  payoutSummary?.hasConfiguredMethod
                    ? "bg-success text-white"
                    : "bg-secondary-subtle text-secondary-emphasis"
                }`}
              >
                {payoutSummary?.hasConfiguredMethod
                  ? `Payout: ${payoutSummary.methodMeta?.shortLabel}`
                  : "Payout Not Set"}
              </span>
            </div>

            {(overdueCount > 0 || dueTodayCount > 0) && (
              <div className="alert alert-warning d-flex align-items-center gap-2 mb-4 py-2">
                <RiAlarmWarningLine size={20} className="flex-shrink-0 text-warning" />
                <span className="small">
                  <strong>Attention needed:</strong> You have {overdueCount > 0 && <span className="text-danger fw-bold">{overdueCount} overdue</span>}
                  {overdueCount > 0 && dueTodayCount > 0 && " and "}
                  {dueTodayCount > 0 && <span className="fw-bold">{dueTodayCount} due today</span>}.
                </span>
              </div>
            )}

            {/* Priority Distribution */}
            <div className="card border-0 bg-body-tertiary p-3 mb-3">
              <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                <RiCheckDoubleLine size={18} className="text-primary" />
                By Importance
              </h6>
              <div className="d-flex flex-column gap-2">
                <div>
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="text-danger fw-semibold">Urgent</span>
                    <span>{priorities.urgent} tasks</span>
                  </div>
                  <div className="progress" style={{ height: "6px" }}>
                    <div
                      className="progress-bar bg-danger"
                      style={{ width: `${total > 0 ? (priorities.urgent / total) * 100 : 0}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="text-warning fw-semibold">High</span>
                    <span>{priorities.high} tasks</span>
                  </div>
                  <div className="progress" style={{ height: "6px" }}>
                    <div
                      className="progress-bar bg-warning"
                      style={{ width: `${total > 0 ? (priorities.high / total) * 100 : 0}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="text-primary fw-semibold">Medium</span>
                    <span>{priorities.medium} tasks</span>
                  </div>
                  <div className="progress" style={{ height: "6px" }}>
                    <div
                      className="progress-bar bg-primary"
                      style={{ width: `${total > 0 ? (priorities.medium / total) * 100 : 0}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="text-secondary fw-semibold">Low</span>
                    <span>{priorities.low} tasks</span>
                  </div>
                  <div className="progress" style={{ height: "6px" }}>
                    <div
                      className="progress-bar bg-secondary"
                      style={{ width: `${total > 0 ? (priorities.low / total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Category Breakdown */}
            {categoryStats.length > 0 && (
              <div className="card border-0 bg-body-tertiary p-3">
                <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                  <RiListCheck2 size={18} className="text-primary" />
                  By Group
                </h6>
                <div className="d-flex flex-column gap-2">
                  {categoryStats.map(([cat, stats]) => {
                    const catPct = Math.round((stats.completed / stats.total) * 100);
                    return (
                      <div key={cat}>
                        <div className="d-flex justify-content-between small mb-1">
                          <span className="fw-semibold">{cat}</span>
                          <span className="text-muted">
                            {stats.completed}/{stats.total} done ({catPct}%)
                          </span>
                        </div>
                        <div className="progress" style={{ height: "6px" }}>
                          <div
                            className="progress-bar bg-success"
                            style={{ width: `${catPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer border-0 pt-0">
            <button type="button" className="btn btn-sm btn-secondary px-4" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductivityStatsModal;
