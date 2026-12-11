import type { Metadata } from "next";
import { ForgotPasswordPage } from "@/features/auth/ForgotPasswordPage";

export const metadata: Metadata = { title: "Reset your password · Novex" };

export default function Page() {
  return <ForgotPasswordPage />;
}
