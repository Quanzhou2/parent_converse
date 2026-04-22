"use client";

import type { FeedbackReport } from "@/lib/types";

export function FeedbackReportView({ report }: { report: FeedbackReport }) {
  const worked = Array.isArray(report.what_worked) ? report.what_worked : [];
  const toTry = Array.isArray(report.what_to_try) ? report.what_to_try : [];
  const nextSuggestions = Array.isArray(report.next_suggestions)
    ? report.next_suggestions
    : [];

  return (
    <article className="space-y-10 text-foreground">
      {report.overall_assessment ? (
        <section>
          <h2 className="font-serif text-xl">整体评估</h2>
          <p className="mt-3 whitespace-pre-line text-[16px] leading-relaxed">
            {report.overall_assessment}
          </p>
        </section>
      ) : null}

      {worked.length > 0 ? (
        <section>
          <h2 className="font-serif text-xl">三个做得好的地方</h2>
          <ol className="mt-3 space-y-5">
            {worked.map((item, i) => (
              <li key={i} className="space-y-2">
                <div className="text-sm text-muted-foreground">{i + 1}.</div>
                <blockquote className="border-l-2 border-border pl-3 text-[15px] italic text-foreground">
                  你说:"{item.quote}"
                </blockquote>
                <p className="text-[15px] leading-relaxed">{item.commentary}</p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {toTry.length > 0 ? (
        <section>
          <h2 className="font-serif text-xl">可以尝试的调整</h2>
          <ol className="mt-3 space-y-5">
            {toTry.map((item, i) => (
              <li key={i} className="space-y-2">
                <div className="text-sm text-muted-foreground">{i + 1}.</div>
                <blockquote className="border-l-2 border-border pl-3 text-[15px] italic text-foreground">
                  你说:"{item.quote}"
                </blockquote>
                <p className="text-[15px] leading-relaxed">{item.commentary}</p>
                {item.alternatives?.length ? (
                  <ul className="mt-2 space-y-1.5 rounded-md bg-muted/40 p-3 text-[15px]">
                    {item.alternatives.map((alt, j) => (
                      <li key={j}>试试这样说:{alt}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {report.relationship_insight ? (
        <section>
          <h2 className="font-serif text-xl">关系洞察</h2>
          <p className="mt-3 whitespace-pre-line text-[16px] leading-relaxed">
            {report.relationship_insight}
          </p>
        </section>
      ) : null}

      {nextSuggestions.length > 0 ? (
        <section>
          <h2 className="font-serif text-xl">下次试试</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-[16px] leading-relaxed">
            {nextSuggestions.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </section>
      ) : null}

      {report.observation ? (
        <section>
          <h2 className="font-serif text-xl">一个小观察</h2>
          <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">
            {report.observation}
          </p>
        </section>
      ) : null}

      {!report.overall_assessment && report.full_markdown ? (
        <section>
          <pre className="whitespace-pre-wrap font-sans text-[16px] leading-relaxed">
            {report.full_markdown}
          </pre>
        </section>
      ) : null}
    </article>
  );
}
