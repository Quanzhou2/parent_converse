"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { OnboardingNav } from "@/components/onboarding/nav-buttons";
import { QuestionShell } from "@/components/onboarding/question-shell";
import { RegionSelect } from "@/components/onboarding/region-select";
import { useOnboardingStore } from "@/lib/onboarding-store";

export default function RegionPage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setMany = useOnboardingStore((s) => s.setMany);

  const [province, setProvince] = useState<string>(draft.q3_province ?? "");
  const [city, setCity] = useState<string>(draft.q3_city ?? "");

  useEffect(() => {
    setProvince(draft.q3_province ?? "");
    setCity(draft.q3_city ?? "");
  }, [draft.q3_province, draft.q3_city]);

  const isValid = province.length > 0;

  const handleNext = () => {
    if (!isValid) return;
    setMany({
      q3_province: province,
      q3_city: city || undefined,
    });
    router.push("/onboarding/profession");
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <span />
        <OnboardingProgress current={3} />
      </div>

      <QuestionShell
        headline="他/她主要在中国哪里生活?"
        helper="选他们生活最久的地方。方言和生活方式会影响说话的感觉。"
      >
        <RegionSelect
          province={province}
          city={city}
          onProvinceChange={setProvince}
          onCityChange={setCity}
        />
      </QuestionShell>

      <OnboardingNav
        backHref="/onboarding/age"
        onNext={handleNext}
        nextDisabled={!isValid}
      />
    </>
  );
}
