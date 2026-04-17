export default function StreakBar({ streak = 0 }) {
  const dots = Array.from({ length: 7 }, (_, index) => index < Math.min(streak, 7));
  return (
    <div className="glass rounded-panel p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm uppercase tracking-[0.2em] text-slate-400">Streak</div>
          <div className="text-2xl font-semibold">{streak} days</div>
        </div>
        <div className="flex gap-2">
          {dots.map((active, index) => (
            <span key={index} className={`h-3 w-3 rounded-full ${active ? "bg-streak" : "bg-white/10"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
