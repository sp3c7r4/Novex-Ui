import type { Metadata } from "next";
import { SharedChatPage } from "@/features/share/SharedChatPage";

export const metadata: Metadata = {
  title: "Shared chat · Novex",
  /* A share link is not for search engines, even when it is public. */
  robots: { index: false, follow: false },
};

export default function Page() {
  return <SharedChatPage />;
}
