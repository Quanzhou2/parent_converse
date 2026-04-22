"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { charCount } from "@/lib/utils";

export default function PhrasePage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setField = useOnboardingStore((s) => s.setField);

  const [value, setValue] = useState(draft.q10_signature_phrase ?? "");
  useEffect(
    () => setValue(draft.q10_signature_phrase ?? ""),
    [draft.q10_signature_phrase],
  );

  const len = charCount(value);
  const isValid = len >= 4 && len <= 100;

  const handleNext = () => {
    if (!isValid) return;
    setField("q10_signature_phrase", value.trim());
    router.push("/onboarding/want-to-say");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={10} />
      </div>

      <QuestionShell
        headline="他/她不满的时候,常说的一句话是什么?"
        helper="原话。用他们的语气、他们的方言。这句话会出现在模拟里。"
      >
        <Input
          placeholder='例如:"我跟你爸这辈子就为了你们" 或 "你自己看着办"'
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={100}
        />
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding/care-style"
        onNext={handleNext}
        nextDisabled={!isValid}
      />
    </>
  );
}
