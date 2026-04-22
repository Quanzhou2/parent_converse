"use client";

import { Button } from "@/components/ui/button";
import { CRISIS_PANEL_COPY } from "@/lib/prompts/safety-keywords";

export function CrisisPanel({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5">
      <p className="font-serif text-lg text-foreground">
        {CRISIS_PANEL_COPY.heading}
      </p>
      <p className="mt-2 text-[15px] leading-relaxed text-foreground">
        {CRISIS_PANEL_COPY.body}
      </p>
      <ul className="mt-4 space-y-1.5 text-sm">
        {CRISIS_PANEL_COPY.resources.map((r) => (
          <li key={r.label} className="text-foreground">
            <span className="text-muted-foreground">{r.label}:</span>{" "}
            <a
              href={r.href}
              className="underline underline-offset-4 text-foreground"
            >
              {r.value}
            </a>
          </li>
        ))}
      </ul>
      <div className="mt-5">
        <Button variant="outline" size="sm" onClick={onDismiss}>
          {CRISIS_PANEL_COPY.dismiss}
        </Button>
      </div>
    </div>
  );
}
