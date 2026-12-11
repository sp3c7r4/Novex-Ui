import { Suspense } from "react";
import { SignInPage } from "@/features/auth/SignInPage";

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <SignInPage />
    </Suspense>
  );
}
