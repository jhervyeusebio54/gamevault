import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export default function GenreFilter({ options, value, onChange, className = "" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const toggle = (g) =>
    onChange(value.includes(g) ? value.filter((x) => x !== g) : [...value, g]);

  const label =
    value.length === 0 ? "All Genres" : value.length === 1 ? value[0] : `${value[0]} +${value.length - 1}`;

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 bg-card border border-line rounded-lg px-3 py-2 text-sm md:w-auto md:justify-start"
      >
        <span className="truncate">{label}</span>
        <ChevronDown size={14} className="shrink-0" />
      </button>
      {open && (
        <div className="absolute left-0 right-0 z-30 mt-2 max-h-72 overflow-y-auto rounded-xl bg-panel border border-line p-3 shadow-xl md:right-auto md:w-80 md:max-w-[90vw]">
          <div className="grid grid-cols-2 gap-1">
            {options.map((g) => (
              <label key={g} className="flex items-center gap-2 px-2 py-1.5 rounded-md text-sm hover:bg-chip cursor-pointer">
                <input
                  type="checkbox"
                  checked={value.includes(g)}
                  onChange={() => toggle(g)}
                  className="accent-accent"
                />
                {g}
              </label>
            ))}
          </div>
          {value.length > 0 && (
            <button type="button" onClick={() => onChange([])} className="mt-2 text-xs text-muted hover:text-ink">
              Clear genres
            </button>
          )}
        </div>
      )}
    </div>
  );
}