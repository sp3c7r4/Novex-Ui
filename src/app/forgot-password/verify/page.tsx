import type { Metadata } from "next";
import { VerifyResetCodePage } from "@/features/auth/ForgotPasswordPage";

export const metadata: Metadata = { title: "Enter your code · Novex" };

export default function Page() {
  return <VerifyResetCodePage />;
}
