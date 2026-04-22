"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { charCount } from "@/lib/utils";

export default function TriggersPage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setField = useOnboardingStore((s) => s.setField);

  const [value, setValue] = useState(draft.q8_triggers ?? "");
  useEffect(() => setValue(draft.q8_triggers ?? ""), [draft.q8_triggers]);

  const isValid = charCount(value) >= 10;

  const handleNext = () => {
    if (!isValid) return;
    setField("q8_triggers", value.trim());
    router.push("/onboarding/care-style");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={8} />
      </div>

      <QuestionShell
        headline="什么话题会让他/她发火,或者突然沉默?"
        helper="可以写多个。也可以写他们回避的话题,不只是发火的。"
      >
        <Textarea
          rows={4}
          placeholder="例如:我提到辞职会立刻炸;聊到姑姑家那件事就不说话了"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={300}
        />
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding/worry"
        onNext={handleNext}
        nextDisabled={!isValid}
      />
    </>
  );
}
