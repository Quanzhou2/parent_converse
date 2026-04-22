"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { useOnboardingStore } from "@/lib/onboarding-store";
import type { Relation } from "@/lib/types";

const OPTIONS: Array<{ value: Relation; label: string; parentLabel: string }> = [
  { value: "mother", label: "妈妈", parentLabel: "妈" },
  { value: "father", label: "爸爸", parentLabel: "爸" },
  { value: "paternal_grandmother", label: "奶奶", parentLabel: "奶奶" },
  { value: "paternal_grandfather", label: "爷爷", parentLabel: "爷爷" },
  { value: "maternal_grandmother", label: "外婆 / 姥姥", parentLabel: "姥姥" },
  { value: "maternal_grandfather", label: "外公 / 姥爷", parentLabel: "姥爷" },
  { value: "stepparent", label: "继父 / 继母", parentLabel: "继父/继母" },
  { value: "other", label: "其他家人(请填)", parentLabel: "" },
];

export default function RelationPage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setMany = useOnboardingStore((s) => s.setMany);

  const [relation, setRelation] = useState<Relation | undefined>(
    draft.q1_relation,
  );
  const [otherLabel, setOtherLabel] = useState(draft.q1_relation_other ?? "");

  useEffect(() => {
    setRelation(draft.q1_relation);
    setOtherLabel(draft.q1_relation_other ?? "");
  }, [draft.q1_relation, draft.q1_relation_other]);

  const isValid = relation && (relation !== "other" || otherLabel.trim().length >= 1);

  const handleNext = () => {
    if (!isValid || !relation) return;
    const option = OPTIONS.find((o) => o.value === relation);
    setMany({
      q1_relation: relation,
      q1_relation_other: relation === "other" ? otherLabel.trim() : undefined,
      q1_parent_label:
        relation === "other" ? otherLabel.trim() : option?.parentLabel ?? "",
    });
    router.push("/onboarding/age");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={1} />
      </div>

      <QuestionShell
        headline="你这次想跟谁练习对话?"
        helper="如果你有一个以上的家人想练习,之后还可以再添加。现在,先选一个对你现在最重要的。"
      >
        <RadioGroup
          value={relation}
          onValueChange={(v) => setRelation(v as Relation)}
          className="gap-3"
        >
          {OPTIONS.map((opt) => (
            <div
              key={opt.value}
              className="flex items-center gap-3 rounded-md border border-border bg-card px-4 py-3"
            >
              <RadioGroupItem value={opt.value} id={opt.value} />
              <Label htmlFor={opt.value} className="flex-1 cursor-pointer text-[17px]">
                {opt.label}
              </Label>
            </div>
          ))}
        </RadioGroup>

        {relation === "other" ? (
          <div className="mt-4">
            <Input
              placeholder="例如:姑姑 / 舅舅 / 养父"
              value={otherLabel}
              onChange={(e) => setOtherLabel(e.target.value)}
              maxLength={20}
            />
          </div>
        ) : null}
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding"
        onNext={handleNext}
        nextDisabled={!isValid}
      />
    </>
  );
}
