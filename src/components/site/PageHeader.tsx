import { Accent } from "./Accent";

export function PageHeader({ eyebrow, title, subtitle, children }: { eyebrow?: string; title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <section className="border-b border-line">
      <div className="mx-auto max-w-7xl px-5 pb-14 pt-14 sm:px-8 lg:pb-20 lg:pt-24">
        <div className="max-w-3xl lg:pl-[5%]">
          {eyebrow && <p className="eyebrow mb-5">{eyebrow}</p>}
          <h1 className="display text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-7xl">
            <Accent text={title} />
          </h1>
          {subtitle && <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{subtitle}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}
