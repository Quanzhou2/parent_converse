"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { charCount } from "@/lib/utils";

const PLACEHOLDERS = [
  "例如:外表严厉,其实心软",
  "例如:很爱面子,尤其在亲戚面前",
  "例如:不善表达,但会记得你每顿饭吃什么",
];

export default function PersonalityPage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setField = useOnboardingStore((s) => s.setField);

  const initial = draft.q5_personality ?? ["", "", ""];
  const [lines, setLines] = useState<[string, string, string]>([
    initial[0] ?? "",
    initial[1] ?? "",
    initial[2] ?? "",
  ]);

  useEffect(() => {
    if (draft.q5_personality) {
      setLines([
        draft.q5_personality[0] ?? "",
        draft.q5_personality[1] ?? "",
        draft.q5_personality[2] ?? "",
      ]);
    }
  }, [draft.q5_personality]);

  const isValid = lines.every((l) => charCount(l) >= 5 && charCount(l) <= 100);

  const handleNext = () => {
    if (!isValid) return;
    setField(
      "q5_personality",
      lines.map((l) => l.trim()) as [string, string, string],
    );
    router.push("/onboarding/pride");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={5} />
      </div>

      <QuestionShell
        headline="用三句话描述他/她的性格。"
        helper="写真实的那个人,不用美化,也不用妖魔化。最有辨识度的三句。"
      >
        <div className="grid gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-start gap-3">
              <Label className="mt-3 w-5 shrink-0 text-muted-foreground tabular-nums">
                {i + 1}.
              </Label>
              <Input
                placeholder={PLACEHOLDERS[i]}
                value={lines[i]}
                onChange={(e) => {
                  const next: [string, string, string] = [...lines] as [
                    string,
                    string,
                    string,
                  ];
                  next[i] = e.target.value;
                  setLines(next);
                }}
                maxLength={100}
              />
            </div>
          ))}
        </div>
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding/profession"
        onNext={handleNext}
        nextDisabled={!isValid}
      />
    </>
  );
}
