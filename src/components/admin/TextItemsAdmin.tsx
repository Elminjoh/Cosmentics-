import { ArrowDown, ArrowUp, ChevronDown, EyeOff } from "lucide-react";
import { createTextItem, deleteTextItem, moveTextItem, updateTextItem, type TextKind } from "@/app/admin/(panel)/content-actions";
import { Card } from "./server-ui";
import { ActionForm, Field, SubmitButton, Toggle } from "./ui";

type Item = { id: string; title: string; body: string; isVisible: boolean };

/** Shared editor for FAQs and policies. */
export function TextItemsAdmin({ kind, items, titleLabel, bodyLabel, addLabel }: { kind: TextKind; items: Item[]; titleLabel: string; bodyLabel: string; addLabel: string }) {
  return (
    <div className="space-y-6">
      <Card>
        {items.length === 0 && <p className="text-sm text-muted">Nothing yet — add the first one below.</p>}
        <ul className="-my-1 divide-y divide-line">
          {items.map((item, i) => (
            <li key={item.id} className="flex items-start gap-2">
              <details className="group min-w-0 flex-1">
                <summary className="flex cursor-pointer list-none items-center gap-3 py-3.5 [&::-webkit-details-marker]:hidden">
                  <ChevronDown size={16} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.title}</span>
                  {!item.isVisible && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-700">
                      <EyeOff size={12} /> Hidden
                    </span>
                  )}
                </summary>
                <div className="pb-5 pl-7">
                  <ActionForm action={updateTextItem.bind(null, kind, item.id)}>
                    <Field label={titleLabel}>
                      <input name="title" required defaultValue={item.title} className="field rounded-md" />
                    </Field>
                    <Field label={bodyLabel}>
                      <textarea name="body" required rows={5} defaultValue={item.body} className="field rounded-md" />
                    </Field>
                    <Toggle name="isVisible" defaultChecked={item.isVisible} label="Show on website" />
                  </ActionForm>
                  <form action={deleteTextItem.bind(null, kind, item.id)} className="mt-3">
                    <SubmitButton className="text-xs text-muted hover:text-red-700" confirmMessage="Delete this?" pendingLabel="Deleting…">
                      Delete
                    </SubmitButton>
                  </form>
                </div>
              </details>
              <div className="flex pt-2.5">
                <form action={moveTextItem.bind(null, kind, item.id, "up")}>
                  <button type="submit" disabled={i === 0} className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-line/60 disabled:opacity-20" aria-label="Move up">
                    <ArrowUp size={14} />
                  </button>
                </form>
                <form action={moveTextItem.bind(null, kind, item.id, "down")}>
                  <button type="submit" disabled={i === items.length - 1} className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-line/60 disabled:opacity-20" aria-label="Move down">
                    <ArrowDown size={14} />
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card title={addLabel}>
        <ActionForm action={createTextItem.bind(null, kind)} submitLabel="Add" resetOnSuccess>
          <Field label={titleLabel}>
            <input name="title" required className="field rounded-md" />
          </Field>
          <Field label={bodyLabel}>
            <textarea name="body" required rows={4} className="field rounded-md" />
          </Field>
        </ActionForm>
      </Card>
    </div>
  );
}
