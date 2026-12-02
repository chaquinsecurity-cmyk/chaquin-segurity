import type { Dictionary } from "@/lib/i18n/dictionaries";

type ServicesProps = {
  t: Dictionary;
};

export function Services({ t }: ServicesProps) {
  return (
    <section
      id="servicios"
      className="scroll-mt-24 border-t border-border bg-surface"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <p className="text-xs font-medium tracking-[0.38em] text-accent uppercase">
          {t.services.eyebrow}
        </p>
        <h2 className="mt-4 max-w-xl font-display text-3xl leading-tight font-medium sm:text-4xl">
          {t.services.heading}
        </h2>

        <ol className="mt-14 grid gap-10 sm:grid-cols-3 sm:gap-8">
          {t.services.items.map((item, index) => (
            <li
              key={item.title}
              className="border-t border-border pt-6"
            >
              <span className="font-display text-sm tracking-[0.2em] text-accent">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 font-display text-2xl font-medium">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-7 text-muted sm:text-base sm:leading-7">
                {item.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
