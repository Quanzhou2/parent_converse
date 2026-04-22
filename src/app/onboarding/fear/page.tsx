"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { charCount } from "@/lib/utils";

export default function FearPage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setField = useOnboardingStore((s) => s.setField);

  const [value, setValue] = useState(draft.q12_fear ?? "");
  useEffect(() => setValue(draft.q12_fear ?? ""), [draft.q12_fear]);

  const isValid = charCount(value) >= 20;

  const handleNext = () => {
    if (!isValid) return;
    setField("q12_fear", value.trim());
    router.push("/onboarding/generating");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={12} />
      </div>

      <QuestionShell
        headline="你最怕他/她怎么反应?"
        helper="你脑子里反复演练过的那个最坏画面。说出来不会让它更真。"
      >
        <Textarea
          rows={5}
          placeholder="例如:她会哭,说我不孝,然后整整一周不接我电话"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={500}
        />
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding/want-to-say"
        onNext={handleNext}
        nextDisabled={!isValid}
        nextLabel="生成画像"
      />
    </>
  );
}
