import type { Metadata } from "next";
import { Suspense } from "react";
import { OnboardingPage } from "@/features/onboarding/OnboardingPage";

export const metadata: Metadata = { title: "Welcome to Novex" };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <OnboardingPage />
    </Suspense>
  );
}
