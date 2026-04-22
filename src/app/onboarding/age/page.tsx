"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { useOnboardingStore } from "@/lib/onboarding-store";

export default function AgePage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setField = useOnboardingStore((s) => s.setField);

  const [age, setAge] = useState<string>(
    draft.q2_age !== undefined ? String(draft.q2_age) : "",
  );

  useEffect(() => {
    if (draft.q2_age !== undefined) setAge(String(draft.q2_age));
  }, [draft.q2_age]);

  const parsed = Number.parseInt(age, 10);
  const isValid =
    !Number.isNaN(parsed) && parsed >= 30 && parsed <= 100;

  const softWarn = !Number.isNaN(parsed) && parsed < 40;

  const handleNext = () => {
    if (!isValid) return;
    setField("q2_age", parsed);
    router.push("/onboarding/region");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={2} />
      </div>

      <QuestionShell
        headline="他/她今年多大?"
        helper="估一个也可以。年龄会帮助模拟理解这一代人的背景。"
      >
        <Input
          type="number"
          inputMode="numeric"
          min={30}
          max={100}
          placeholder="例如 58"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          className="max-w-[180px]"
        />
        {softWarn ? (
          <p className="mt-3 text-sm text-muted-foreground">
            这个岁数做你父母有点年轻。确认是这个数字吗?
          </p>
        ) : null}
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding/relation"
        onNext={handleNext}
        nextDisabled={!isValid}
      />
    </>
  );
}
