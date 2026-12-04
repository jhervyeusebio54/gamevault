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
    <div className={`${className} grid place-items-center bg-linear-to-br from-accent/60 to-chip text-2xl font-bold`}>
      {game.title.slice(0, 2).toUpperCase()}
    </div>
  );
}

function Stat({ value, label, hi, className = "" }) {
  return (
    <div
      className={`min-w-12 sm:min-w-14.5 rounded-md px-1.5 sm:px-2 py-1 text-center border ${
        hi ? "bg-played border-played-line" : "bg-chip border-line"
      } ${className}`}
    >
      <div className="text-sm font-semibold leading-tight">{value}</div>
      <div className="text-[11px] text-muted leading-tight">{label}</div>
    </div>
  );
}

// Shown on hover with a mouse, always shown on touch screens
const hoverShow = "opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity";

export default function GameCard({ game, view, onOpen, onEdit, onDelete }) {
  const genreCount = (game.genre || "").split(",").filter(Boolean).length;

  const dot = (
    <span
      title={game.status}
      className="absolute top-3 right-3 sm:right-4 w-2 h-2 rounded-full"
      style={{ background: STATUS_COLOR[game.status] }}
    />
  );

  // Compact cover grid: click = description
  if (view === "grid") {
    return (
      <div className="group relative rounded-xl overflow-hidden bg-card cursor-pointer" onClick={() => onOpen(game)}>
        <Cover game={game} className="w-full aspect-3/4" />
        <div className={`absolute inset-x-0 bottom-0 p-2 bg-linear-to-t from-black/90 to-transparent ${hoverShow}`}>
          <p className="text-sm font-semibold truncate">{game.title}</p>
          <p className="text-xs text-muted">{Number(game.hours_played)} hrs</p>
        </div>
        <span className="absolute top-2 right-2 w-2 h-2 rounded-full" style={{ background: STATUS_COLOR[game.status] }} />
        <div className={`absolute top-2 left-2 flex gap-1 ${hoverShow}`}>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(game); }}
            title="Edit"
            className="p-1.5 rounded-full bg-black/70 hover:bg-black"
          >
            <Pencil size={13} />
          </button>
        </div>
      </div>
    );
  }

  // List and cards view: click card = description, pencil = edit form
  return (
    <article className="relative flex gap-3 sm:gap-4 p-3 rounded-xl bg-panel cursor-pointer" onClick={() => onOpen(game)}>
      <Cover game={game} className="w-20 h-28 sm:w-27 sm:h-35.75 rounded-md shrink-0" />
      {dot}
      <div className="flex flex-col min-w-0 flex-1">
        <h3 className="font-medium truncate pr-4" title={game.title}>{game.title}</h3>
        <p className="text-xs text-muted truncate">{game.developer || game.genre}</p>
        <p className="text-xs text-muted">{game.release_year || "—"} · {game.platform}</p>
        <p className="text-xs text-muted line-clamp-2" title={game.genre}>{game.genre}</p>
        {game.status === "Completed" && <Trophy size={20} className="mt-2 text-sky-300" />}

        <div className="mt-auto pt-2 flex flex-wrap items-end justify-between gap-2">
          <div className="flex gap-1.5 flex-wrap">
            <Stat hi value={`${Number(game.hours_played)} hrs`} label="Played" />
            <Stat
              value={
                game.rating ? (
                  <span className="inline-flex items-center gap-0.5">
                    {Number(game.rating)}
                    <Star size={11} className="fill-yellow-400 text-yellow-400" />
                  </span>
                ) : "—"
              }
              label="Rating"
            />
            <Stat
              className="hidden sm:block"
              value={genreCount}
              label={genreCount === 1 ? "Genre" : "Genres"}
            />
          </div>
          <div className="flex gap-1 text-muted">
            <button
              onClick={(e) => { e.stopPropagation(); onEdit(game); }}
              title="Edit"
              className="p-1.5 rounded-md hover:bg-chip hover:text-ink"
            >
              <Pencil size={15} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(game); }}
              title="Delete"
              className="p-1.5 rounded-md hover:bg-chip hover:text-red-400"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}