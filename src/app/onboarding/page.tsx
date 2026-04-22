import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function OnboardingWelcome() {
  return (
    <div className="mx-auto max-w-xl py-8">
      <h1 className="font-serif text-3xl leading-relaxed text-foreground">
        欢迎。接下来几分钟,我们一起慢慢勾勒一个人。
      </h1>

      <div className="mt-10 space-y-5 text-[17px] leading-relaxed text-foreground">
        <p>
          你要练习的那段对话——开始之前,我们需要先让这个模拟里的人,真的像你爸/妈/家人。
        </p>
        <p>
          我会问你 12 个问题,大约 8 分钟。没有对错,没有要评分的东西。
          你写得越具体,模拟就越接近真的那个人。
        </p>
        <p>随时可以返回修改。随时可以停下。</p>
      </div>

      <div className="mt-12">
        <Button asChild size="lg">
          <Link href="/onboarding/relation">开始</Link>
        </Button>
      </div>
    </div>
  );
}
