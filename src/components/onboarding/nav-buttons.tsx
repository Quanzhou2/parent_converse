"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function OnboardingNav({
  backHref,
  onNext,
  nextDisabled,
  nextLabel = "下一步",
  className,
}: {
  backHref?: string;
  onNext?: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("mt-10 flex items-center justify-between", className)}>
      {backHref ? (
        <Button asChild variant="ghost" size="sm">
          <Link href={backHref}>← 返回</Link>
        </Button>
      ) : (
        <span />
      )}
      <Button
        onClick={onNext}
        disabled={nextDisabled}
        size="lg"
        className="min-w-[140px]"
      >
        {nextLabel}
      </Button>
    </div>
  );
}
