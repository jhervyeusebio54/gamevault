import { Trophy, Pencil, Trash2, Star } from "lucide-react";

export const STATUS_COLOR = {
  "Want to Play": "#f472b6",
  "Currently Playing": "#60a5fa",
  Completed: "#3ddc6b",
  Dropped: "#f87171",
};

function Cover({ game, className }) {
  if (game.cover_url)
    return <img src={game.cover_url} alt={game.title} className={`${className} object-cover`} />;
  return (
    <div className={`${className} grid place-items-center bg-gradient-to-br from-accent/60 to-chip text-2xl font-bold`}>
      {game.title.slice(0, 2).toUpperCase()}
    </div>
  );
}

function Stat({ value, label, hi }) {
  return (
    <div
      className={`min-w-[58px] rounded-md px-2 py-1 text-center border ${
        hi ? "bg-played border-played-line" : "bg-chip border-line"
      }`}
    >
      <div className="text-sm font-semibold leading-tight">{value}</div>
      <div className="text-[11px] text-muted leading-tight">{label}</div>
    </div>
  );
}

export default function GameCard({ game, view, onEdit, onDelete, onOpen }) {
  const dot = (
    <span
      title={game.status}
      className="absolute top-3 right-4 w-2 h-2 rounded-full"
      style={{ background: STATUS_COLOR[game.status] }}
    />
  );

  if (view === "grid") {
    return (
      <div className="group relative rounded-xl overflow-hidden bg-card cursor-pointer" onClick={() => onOpen(game)}>
        <Cover game={game} className="w-full aspect-[3/4]" />
        <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
          <p className="text-sm font-semibold truncate">{game.title}</p>
          <p className="text-xs text-muted">{Number(game.hours_played)} hrs</p>
        </div>
        <span className="absolute top-2 right-2 w-2 h-2 rounded-full" style={{ background: STATUS_COLOR[game.status] }} />
      </div>
    );
  }

  return (
    <article className="relative flex gap-4 p-3 rounded-xl bg-panel cursor-pointer" onClick={() => onOpen(game)}>
      <Cover game={game} className="w-[108px] h-[143px] rounded-md shrink-0" />
    {dot}
      <div className="flex flex-col min-w-0 flex-1">
        <h3 className="font-medium truncate pr-4" title={game.title}>{game.title}</h3>
        <p className="text-xs text-muted truncate">{game.developer || game.genre}</p>
        <p className="text-xs text-muted">{game.release_year || "—"} · {game.platform}</p>
        <p className="text-xs text-muted line-clamp-2" title={game.genre}>{game.genre}</p>
        {game.status === "Completed" && (
          <Trophy size={20} className="mt-2 text-sky-300" />
        )}
      
        <div className="mt-auto flex items-end justify-between gap-2">
          <div className="flex gap-1.5 flex-wrap">
            <Stat hi value={`${Number(game.hours_played)} hrs`} label="Played" />
            <Stat
              value={game.rating ? <span className="inline-flex items-center gap-0.5">{Number(game.rating)}<Star size={11} className="fill-yellow-400 text-yellow-400" /></span> : "—"}
              label="Rating"
            />
          <Stat
          value={game.genre.split(",").length}
          label={game.genre.split(",").length === 1 ? "Genre" : "Genres"}
        />
          </div>
          <div className="flex gap-1 text-muted">
           <button onClick={(e) => { e.stopPropagation(); onEdit(game); }} title="Edit" className="p-1.5 rounded-md hover:bg-chip hover:text-ink"><Pencil size={15} /></button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(game); }} title="Delete" className="p-1.5 rounded-md hover:bg-chip hover:text-red-400"><Trash2 size={15} /></button>
          </div>
        </div>
      </div>
    </article>
  );
}