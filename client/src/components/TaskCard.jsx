export default function TaskCard({ task, onComplete, onDelete, onClick, actionLabel = "Complete" }) {
  const border =
    task.source === "ai"
      ? "border-brand/60"
      : task.source === "manual"
        ? "border-slate-500"
        : "border-streak/50";

  return (
    <div onClick={onClick} className={`glass rounded-panel border ${border} p-4 shadow-glow ${onClick ? "cursor-pointer" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-base font-semibold">{task.taskName || task.task_name}</div>
          <div className="mt-1 text-sm text-slate-300">{task.description}</div>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">{task.points} pts</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-300">
        <span className="rounded-full bg-white/5 px-2 py-1 capitalize">{task.category}</span>
        {task.metadata?.estimatedTime && <span>{task.metadata.estimatedTime}</span>}
        {task.completedToday && <span className="text-emerald-300">Done today</span>}
      </div>
      {task.metadata?.why && <div className="mt-3 text-sm text-slate-300">{task.metadata.why}</div>}
      <div className="mt-4 flex gap-2">
        {onComplete && (
          <button onClick={(event) => { event.stopPropagation(); onComplete(); }} className="flex-1 rounded-2xl bg-streak px-4 py-3 text-sm font-semibold text-white">
            {actionLabel}
          </button>
        )}
        {onDelete && (
          <button onClick={(event) => { event.stopPropagation(); onDelete(); }} className="rounded-2xl border border-red-400/50 px-4 py-3 text-sm font-semibold text-red-200">
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
