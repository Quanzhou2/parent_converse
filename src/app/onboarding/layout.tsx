export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen px-6 py-10 md:py-16">
      <div className="mx-auto w-full max-w-2xl">{children}</div>
    </main>
  );
}
