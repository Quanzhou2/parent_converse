"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { charCount } from "@/lib/utils";

const CHIPS = [
  "裸辞",
  "暂时不结婚",
  "搬去另一个城市",
  "出国",
  "离开体制内",
  "分手",
];

const CHIP_TEMPLATES: Record<string, string> = {
  裸辞: "我辞职了,打算先休息一段时间,不准备立刻找下一份。",
  暂时不结婚: "我这几年不打算结婚,可能更久。我知道你们着急,但这是我现在想好的。",
  搬去另一个城市: "我决定搬去别的城市生活,不会留在你们身边。",
  出国: "我在考虑出国一段时间,不是短期。",
  离开体制内: "我想离开现在的单位。不是一时冲动。",
  分手: "我和他/她分手了。不会再和好。",
};

export default function WantToSayPage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setField = useOnboardingStore((s) => s.setField);

  const [value, setValue] = useState(draft.q11_want_to_say ?? "");
  useEffect(
    () => setValue(draft.q11_want_to_say ?? ""),
    [draft.q11_want_to_say],
  );

  const isValid = charCount(value) >= 20;

  const handleNext = () => {
    if (!isValid) return;
    setField("q11_want_to_say", value.trim());
    router.push("/onboarding/fear");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={11} />
      </div>

      <QuestionShell
        headline="这次你想跟他/她说什么?"
        helper="写你打算说的核心。不用写完整的话,就说这件事本身。"
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <span className="text-sm text-muted-foreground">快速选:</span>
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setValue(CHIP_TEMPLATES[c] ?? "")}
              className="rounded-full border border-border bg-card px-3 py-1 text-sm text-foreground hover:bg-accent"
            >
              {c}
            </button>
          ))}
        </div>

        <Textarea
          rows={5}
          placeholder="例如:我辞职了,打算先休息半年,不准备立刻找下一份"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={500}
        />
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding/phrase"
        onNext={handleNext}
        nextDisabled={!isValid}
      />
    </>
  );
}
