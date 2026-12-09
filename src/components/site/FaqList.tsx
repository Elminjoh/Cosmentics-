import { Plus } from "lucide-react";

export function FaqList({ items }: { items: { id: string; question: string; answer: string }[] }) {
  return (
    <div className="border-t border-line">
      {items.map((f) => (
        <details key={f.id} className="group border-b border-line">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
            <span className="font-display text-xl leading-snug text-ink sm:text-2xl">{f.question}</span>
            <Plus size={20} strokeWidth={1.5} className="mt-1 shrink-0 text-accent transition-transform duration-200 group-open:rotate-45" aria-hidden="true" />
          </summary>
          <div className="max-w-2xl whitespace-pre-line pb-7 leading-relaxed text-muted">{f.answer}</div>
        </details>
      ))}
    </div>
  );
}
