"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff } from "lucide-react";
import { HOME_SECTIONS } from "@/lib/theme";

export function SectionOrderField({ order, hidden }: { order: string[]; hidden: string[] }) {
  const [items, setItems] = useState(() => {
    const known = order.filter((k) => k in HOME_SECTIONS);
    return [...known, ...Object.keys(HOME_SECTIONS).filter((k) => !known.includes(k))];
  });
  const [off, setOff] = useState(() => new Set(hidden));

  const move = (i: number, d: -1 | 1) =>
    setItems((prev) => {
      const next = [...prev];
      [next[i], next[i + d]] = [next[i + d], next[i]];
      return next;
    });

  return (
    <div>
      <input type="hidden" name="homeSectionOrder" value={items.join(",")} />
      <input type="hidden" name="homeSectionHidden" value={[...off].join(",")} />
      <ol className="divide-y divide-line rounded-md border border-line">
        {items.map((key, i) => {
          const isOff = off.has(key);
          return (
            <li key={key} className={`flex items-center gap-3 px-3 py-2.5 ${isOff ? "bg-bg text-muted" : ""}`}>
              <span className="w-5 text-center text-xs text-muted">{i + 1}</span>
              <span className={`flex-1 text-sm ${isOff ? "line-through" : ""}`}>{HOME_SECTIONS[key]}</span>
              <button
                type="button"
                onClick={() =>
                  setOff((prev) => {
                    const next = new Set(prev);
                    if (next.has(key)) next.delete(key);
                    else next.add(key);
                    return next;
                  })
                }
                className="grid h-8 w-8 place-items-center rounded text-muted hover:bg-line/60 hover:text-ink"
                aria-label={isOff ? `Show ${HOME_SECTIONS[key]}` : `Hide ${HOME_SECTIONS[key]}`}
                title={isOff ? "Show" : "Hide"}
              >
                {isOff ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="grid h-8 w-8 place-items-center rounded text-muted hover:bg-line/60 disabled:opacity-20" aria-label="Move up">
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                disabled={i === items.length - 1}
                onClick={() => move(i, 1)}
                className="grid h-8 w-8 place-items-center rounded text-muted hover:bg-line/60 disabled:opacity-20"
                aria-label="Move down"
              >
                <ArrowDown size={15} />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
