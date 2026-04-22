import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16">
      <p className="font-serif text-sm tracking-widest text-muted-foreground">
        间隔 / JIÀNGÉ
      </p>

      <h1 className="mt-6 font-serif text-4xl leading-tight text-foreground md:text-5xl">
        一个练习对话的地方。
      </h1>

      <div className="mt-10 space-y-4 text-[17px] leading-relaxed text-foreground">
        <p>
          你有一句话,想对家里人说,想了很久,还是没说。
        </p>
        <p>
          在这里,你可以先说一遍——对着一个很像他们的人。
          不会评分,不会转给别人。完了之后,你会拿到一份反馈,帮你看清这场对话里发生了什么。
        </p>
      </div>

      <div className="mt-12">
        <Button asChild size="lg">
          <Link href="/onboarding">开始</Link>
        </Button>
      </div>

      <p className="mt-16 text-xs leading-relaxed text-muted-foreground">
        间隔是一个练习工具,不能替代心理咨询或专业帮助。
      </p>
    </main>
  );
}
