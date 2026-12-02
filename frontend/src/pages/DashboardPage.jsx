import { useEffect, useState } from "react";
import { Gamepad2, Trophy, Play, Clock, Star } from "lucide-react";
import { gamesApi } from "../services/api";
import { STATUS_COLOR } from "../components/GameCard";

function Tile({ icon: Icon, label, value, color }) {
  return (
    <div className="rounded-2xl bg-panel p-5 flex items-center gap-4">
      <span className="grid place-items-center w-12 h-12 rounded-xl bg-chip" style={{ color }}>
        <Icon size={24} />
      </span>
      <div>
        <div className="text-2xl font-bold leading-tight">{value}</div>
        <div className="text-sm text-muted">{label}</div>
      </div>
    </div>
  );
}

function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="rounded-2xl bg-panel p-5">
      <h2 className="font-semibold mb-4">{title}</h2>
      {rows.length === 0 && <p className="text-sm text-muted">Nothing here yet.</p>}
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.name}>
            <div className="flex justify-between text-sm mb-1">
              <span>{r.name}</span>
              <span className="text-muted">{r.count}</span>
            </div>
            <div className="h-2 rounded-full bg-chip overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2" style={{ width: `${(r.count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function DashboardPage() {
  const [s, setS] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    gamesApi.stats().then((r) => setS(r.data)).catch(() => setError("Could not load stats."));
  }, []);

  if (error) return <p className="p-6 text-red-400">{error}</p>;
  if (!s) return <p className="p-6 text-muted">Loading dashboard…</p>;

  const total = Number(s.total) || 0;
  const statuses = [
    ["Want to Play", s.wanted],
    ["Currently Playing", s.playing],
    ["Completed", s.completed],
    ["Dropped", s.dropped],
  ];

  return (
    <div className="max-w-[1200px] mx-auto p-4 space-y-5">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Tile icon={Gamepad2} label="Total games" value={total} color="#8b7cf6" />
        <Tile icon={Trophy} label="Completed" value={Number(s.completed)} color="#3ddc6b" />
        <Tile icon={Play} label="Currently playing" value={Number(s.playing)} color="#60a5fa" />
        <Tile icon={Clock} label="Hours played" value={Number(s.hours).toLocaleString()} color="#fbbf24" />
      </div>

      <section className="rounded-2xl bg-panel p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Progress</h2>
          {s.avg_rating && (
            <span className="flex items-center gap-1 text-sm text-muted">
              <Star size={14} className="fill-yellow-400 text-yellow-400" /> Average rating {s.avg_rating}/10
            </span>
          )}
        </div>
        <div className="flex h-4 rounded-full overflow-hidden bg-chip">
          {statuses.map(([name, n]) => (
            <div key={name} title={`${name}: ${n}`} style={{ width: `${total ? (n / total) * 100 : 0}%`, background: STATUS_COLOR[name] }} />
          ))}
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 mt-4 text-sm">
          {statuses.map(([name, n]) => (
            <li key={name} className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: STATUS_COLOR[name] }} />
              {name} <span className="text-muted">{n}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid md:grid-cols-2 gap-4">
        <Bars title="Games by genre" rows={s.byGenre} />
        <Bars title="Games by platform" rows={s.byPlatform} />
      </div>
    </div>
  );
}