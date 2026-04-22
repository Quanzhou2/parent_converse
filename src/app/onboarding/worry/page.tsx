"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { charCount } from "@/lib/utils";

export default function WorryPage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setField = useOnboardingStore((s) => s.setField);

  const [value, setValue] = useState(draft.q7_worry ?? "");
  useEffect(() => setValue(draft.q7_worry ?? ""), [draft.q7_worry]);

  const isValid = charCount(value) >= 10;

  const handleNext = () => {
    if (!isValid) return;
    setField("q7_worry", value.trim());
    router.push("/onboarding/triggers");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={7} />
      </div>

      <QuestionShell
        headline="他/她对你最担心的事情是什么?"
        helper="他们嘴上说的可能不是真正怕的。写你觉得他们真正担心的那件事。"
      >
        <Textarea
          rows={4}
          placeholder="例如:怕我一个人在外面生病没人管;怕我到了年纪还不结婚"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={300}
        />
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding/pride"
        onNext={handleNext}
        nextDisabled={!isValid}
      />
    </>
  );
}
