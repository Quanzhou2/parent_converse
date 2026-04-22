import { cn } from "@/lib/utils";

// Tiny "n / 12" indicator in top-right. No gamified progress bar on purpose.
export function OnboardingProgress({
  current,
  total = 12,
  className,
}: {
  current: number;
  total?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "text-sm text-muted-foreground tabular-nums",
        className,
      )}
      aria-label={`第 ${current} 题,共 ${total} 题`}
    >
      {current} / {total}
    </div>
  );
}
