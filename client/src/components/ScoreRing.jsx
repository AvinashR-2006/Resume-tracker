export default function ScoreRing({ score = 0, label = "Resume Score", max = 1000 }) {
  const size = 150;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(score, max) / max;
  const dashoffset = circumference * (1 - progress);

  return (
    <div className="relative flex h-44 w-44 items-center justify-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#scoreRing)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={dashoffset}
          className="transition-all duration-1000 ease-out"
        />
        <defs>
          <linearGradient id="scoreRing" x1="0%" x2="100%">
            <stop offset="0%" stopColor="#534AB7" />
            <stop offset="100%" stopColor="#1D9E75" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <div className="text-4xl font-bold">{score}</div>
        <div className="text-xs uppercase tracking-[0.3em] text-slate-300">{label}</div>
      </div>
    </div>
  );
}
