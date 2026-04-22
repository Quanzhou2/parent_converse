"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { useOnboardingStore } from "@/lib/onboarding-store";
import type { ProfessionCategory } from "@/lib/types";

const CATEGORIES: Array<{ value: ProfessionCategory; label: string }> = [
  { value: "state_sector", label: "体制内(公务员、事业单位、国企)" },
  { value: "private", label: "民营企业" },
  { value: "self_employed", label: "自营 / 个体户" },
  { value: "farmer", label: "务农" },
  { value: "retired", label: "退休" },
  { value: "homemaker", label: "家务 / 全职" },
  { value: "other", label: "其他" },
];

export default function ProfessionPage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setMany = useOnboardingStore((s) => s.setMany);

  const [text, setText] = useState(draft.q4_profession_text ?? "");
  const [category, setCategory] = useState<ProfessionCategory | undefined>(
    draft.q4_profession_category,
  );

  useEffect(() => {
    setText(draft.q4_profession_text ?? "");
    setCategory(draft.q4_profession_category);
  }, [draft.q4_profession_text, draft.q4_profession_category]);

  const isValid = text.trim().length >= 2 && !!category;

  const handleNext = () => {
    if (!isValid || !category) return;
    setMany({
      q4_profession_text: text.trim(),
      q4_profession_category: category,
    });
    router.push("/onboarding/personality");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={4} />
      </div>

      <QuestionShell headline="他/她主要的工作是什么?">
        <div className="grid gap-6">
          <div className="grid gap-2">
            <Label htmlFor="profession">最主要的那份工作就行,不用细说。</Label>
            <Input
              id="profession"
              placeholder="例如:中学老师 / 退休前是工厂工人 / 个体户,开小卖部"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={50}
            />
          </div>

          <div className="grid gap-3">
            <Label>这份工作属于哪一类?</Label>
            <RadioGroup
              value={category}
              onValueChange={(v) => setCategory(v as ProfessionCategory)}
              className="gap-2"
            >
              {CATEGORIES.map((c) => (
                <div
                  key={c.value}
                  className="flex items-center gap-3 rounded-md border border-border bg-card px-4 py-2.5"
                >
                  <RadioGroupItem value={c.value} id={`cat-${c.value}`} />
                  <Label
                    htmlFor={`cat-${c.value}`}
                    className="flex-1 cursor-pointer text-[16px]"
                  >
                    {c.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        </div>
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding/region"
        onNext={handleNext}
        nextDisabled={!isValid}
      />
    </>
  );
}
