import type { Metadata } from "next";
import { NewPasswordPage } from "@/features/auth/ForgotPasswordPage";

export const metadata: Metadata = { title: "Choose a new password · Novex" };

export default function Page() {
  return <NewPasswordPage />;
}
