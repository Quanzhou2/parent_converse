"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { charCount } from "@/lib/utils";

export default function PridePage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setField = useOnboardingStore((s) => s.setField);

  const [value, setValue] = useState(draft.q6_pride ?? "");
  useEffect(() => setValue(draft.q6_pride ?? ""), [draft.q6_pride]);

  const isValid = charCount(value) >= 10;

  const handleNext = () => {
    if (!isValid) return;
    setField("q6_pride", value.trim());
    router.push("/onboarding/worry");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={6} />
      </div>

      <QuestionShell
        headline="他/她这辈子最引以为豪的事情是什么?"
        helper="可以是一件具体的事,也可以是一段经历。他们讲过很多次的那个故事。"
      >
        <Textarea
          rows={4}
          placeholder="例如:供了你上大学,村里第一个大学生;或者:退休前被评了优秀教师"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={300}
        />
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding/personality"
        onNext={handleNext}
        nextDisabled={!isValid}
      />
    </>
  );
}
