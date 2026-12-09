"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyField({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <input readOnly value={value} onFocus={(e) => e.target.select()} className="field min-w-0 flex-1 rounded-md font-mono text-xs" aria-label="Calendar link" />
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        className="btn shrink-0 rounded-md border border-line px-3 py-2 text-xs hover:border-ink"
      >
        {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : label}
      </button>
    </div>
  );
}
