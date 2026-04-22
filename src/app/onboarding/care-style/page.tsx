"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { charCount } from "@/lib/utils";

export default function CareStylePage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setField = useOnboardingStore((s) => s.setField);

  const [value, setValue] = useState(draft.q9_care_style ?? "");
  useEffect(() => setValue(draft.q9_care_style ?? ""), [draft.q9_care_style]);

  const isValid = charCount(value) >= 20;

  const handleNext = () => {
    if (!isValid) return;
    setField("q9_care_style", value.trim());
    router.push("/onboarding/phrase");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={9} />
      </div>

      <QuestionShell
        headline="他/她表达关心的方式是什么? 举一个最近的具体例子。"
        helper='具体的小事往往最像他们。"唠叨"太笼统了,上周那件事更好。'
      >
        <Textarea
          rows={5}
          placeholder="例如:上周我感冒,她没说'多喝水',直接寄了一箱雪梨到我宿舍"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={400}
        />
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding/triggers"
        onNext={handleNext}
        nextDisabled={!isValid}
      />
    </>
  );
}
