import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Consistent layout wrapper for each Q screen:
// headline → optional subtext → input slot → helper → nav
export function QuestionShell({
  headline,
  helper,
  children,
  className,
}: {
  headline: string;
  helper?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-xl", className)}>
      <h1 className="text-2xl font-medium leading-relaxed text-foreground">
        {headline}
      </h1>
      <div className="mt-8">{children}</div>
      {helper ? (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
