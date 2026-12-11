import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { LandingMotion } from "@/features/landing-page/LandingMotion";
import {
  AnswerCardMock,
  AskMock,
  InviteMock,
  PageMock,
  ScopeMock,
  UploadMock,
  WorkspaceMock,
  WorkspacesMock,
} from "@/features/landing-page/Mocks";
import { RolesExplorer } from "@/features/landing-page/RolesExplorer";

/* @info - Geist only on this page; the app keeps its own font. The variables feed
   Tailwind's font-sans and font-mono utilities inside the wrapper. */
const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Novex · Ask your notes anything",
  description:
    "Upload your notes, slides and readings into a workspace. Novex answers only from those files, with the page each answer came from.",
};

const wrap = "mx-auto w-full max-w-[1200px] px-6";
/* Every section after the hero fills the window and centres its content. */
const screen = "flex min-h-svh flex-col justify-center py-24";
const pill =
  "inline-flex h-10 items-center whitespace-nowrap rounded-lg px-4 text-sm font-medium transition-colors";
const primary = `${pill} bg-foreground text-background hover:bg-foreground/85`;
const ghost = `${pill} bg-white/[0.08] text-foreground hover:bg-white/[0.13]`;

/* @info - The brand files live in public/brand (white on transparent, so dark
   surfaces only). SVGs skip the image optimiser, hence unoptimized. */
function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <Link href="/" className="block w-fit">
      <Image
        src="/brand/novex.svg"
        alt="Novex"
        width={840}
        height={167}
        unoptimized
        priority={size === "md"}
        className={size === "lg" ? "h-11 w-auto" : "h-[22px] w-auto"}
      />
    </Link>
  );
}

function SectionHead({
  label,
  title,
  aside,
}: {
  label: string;
  title: React.ReactNode;
  aside: React.ReactNode;
}) {
  return (
    <div className="mb-14">
      <div data-line className="relative mb-6 h-px bg-white/10">
        <span className="absolute top-0 left-0 h-px w-3 bg-foreground" />
      </div>
      <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <div
        data-reveal
        className="mt-6 flex flex-col gap-5 md:flex-row md:items-end md:justify-between"
      >
        <h2 className="text-4xl font-medium tracking-[-0.035em] md:text-[56px] md:leading-[1.02]">
          {title}
        </h2>
        <div className="max-w-sm text-[15px] leading-relaxed text-muted-foreground">
          {aside}
        </div>
      </div>
    </div>
  );
}

function Card({
  title,
  tag,
  copy,
  children,
}: {
  title: string;
  tag: string;
  copy: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[480px] flex-col rounded-[28px] bg-card p-7 ring-1 ring-white/[0.06]">
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-[26px] font-medium tracking-tight">{title}</h3>
        <span className="pt-2 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
          {tag}
        </span>
      </div>
      <p className="mt-2 max-w-[17rem] text-[15px] leading-relaxed text-muted-foreground">
        {copy}
      </p>
      <div className="mt-auto pt-10">{children}</div>
    </div>
  );
}

const NAV = [
  ["Product", "#product"],
  ["Receipts", "#receipts"],
  ["How it works", "#how"],
  ["Roles", "#roles"],
];

export default function LandingPage() {
  return (
    <LandingMotion>
      <noscript>
        <style>
          {"[data-hero],[data-hero-window]{visibility:visible!important}"}
        </style>
      </noscript>
      <div
        id="top"
        className={`dark relative ${sans.variable} ${mono.variable} bg-background font-sans text-foreground antialiased`}
      >
        {/* @info - Sits on top of the hero and scrolls away with it: no sticky bar, no blur. */}
        <header className="absolute inset-x-0 top-0 z-30">
          <div className="mx-auto grid h-20 max-w-[1400px] grid-cols-[1fr_auto_1fr] items-center px-6 md:px-10">
            <Logo />
            <nav className="hidden items-center gap-10 text-[15px] font-light text-foreground/65 md:flex">
              {NAV.map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  className="transition-colors hover:text-foreground"
                >
                  {label}
                </a>
              ))}
            </nav>
            <div className="col-start-3 flex items-center justify-end gap-2">
              <Link href="/signin" className={`${ghost} h-9`}>
                Sign in
              </Link>
              <Link href="/signup" className={`${primary} h-9`}>
                Get started
              </Link>
            </div>
          </div>
        </header>

        <main>
          {/* 1. Hero: one window tall, the product window runs off the bottom edge. */}
          {/* @info - Phones: the section sizes to its content and the window is cut at a
            fixed height that still shows the question, answer and sources. */}
          <section className="relative flex flex-col overflow-hidden pt-20 md:h-svh md:min-h-[760px]">
            <div className={`${wrap} pt-14 md:pt-20`}>
              <p data-hero className="flex items-center gap-3 text-[13px]">
                <span className="font-mono font-medium tracking-wide">
                  NOVEX
                </span>
                <span className="h-3.5 w-px bg-white/20" />
                <span className="text-muted-foreground">
                  The study assistant that cites its sources
                </span>
              </p>
              <div className="mt-8 grid gap-8 md:grid-cols-[1fr_380px] md:gap-16">
                <h1
                  data-hero
                  className="text-[52px] leading-[0.98] font-medium tracking-[-0.045em] sm:text-7xl md:text-[84px]"
                >
                  Ask your notes
                  <br />
                  anything.
                </h1>
                <p
                  data-hero
                  className="text-lg leading-[1.55] text-muted-foreground md:pt-3"
                >
                  <span className="text-foreground">
                    An assistant that only reads what you give it.
                  </span>{" "}
                  Upload your notes, slides and readings. Every answer comes
                  from those files, with the page it came from.
                </p>
              </div>
              <div data-hero className="mt-9 flex flex-wrap gap-2.5">
                <Link href="/signup" className={primary}>
                  Create a workspace
                </Link>
                <a href="#product" className={ghost}>
                  See how it works
                </a>
              </div>
            </div>
            <div
              data-hero-window
              className={`${wrap} mt-12 h-[540px] overflow-hidden md:mt-14 md:h-auto md:flex-1 md:overflow-visible`}
            >
              <WorkspaceMock />
            </div>
            {/* Fades the cut-off edge of the product window into the page. */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-b md:h-56 from-transparent to-background" />
          </section>

          {/* 2. Product */}
          <section id="product" className={`${wrap} ${screen}`}>
            <SectionHead
              label="Product"
              title={
                <>
                  One workspace
                  <br />
                  for every course.
                </>
              }
              aside="Each subject, study group or research project gets its own files, its own people and its own chats."
            />
            <div data-stagger className="grid gap-4 md:grid-cols-3">
              <Card
                title="Chat"
                tag="Answers"
                copy="Ask in plain language. Every claim in the answer points back to your files."
              >
                <AnswerCardMock />
              </Card>
              <Card
                title="Workspaces"
                tag="Courses"
                copy="Keep courses apart and switch between them in one click."
              >
                <WorkspacesMock />
              </Card>
              <Card
                title="Scope"
                tag="Focus"
                copy="Ask about one file, or mention exactly the files you want used."
              >
                <ScopeMock />
              </Card>
            </div>
          </section>

          {/* 3. Receipts */}
          <section id="receipts" className={`${wrap} ${screen}`}>
            <div className="grid items-center gap-16 md:grid-cols-[1fr_1.15fr] md:gap-20">
              <div>
                <div data-line className="relative mb-6 h-px bg-white/10">
                  <span className="absolute top-0 left-0 h-px w-3 bg-foreground" />
                </div>
                <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
                  Receipts
                </p>
                <h2
                  data-reveal
                  className="mt-6 text-4xl font-medium tracking-[-0.035em] md:text-[56px] md:leading-[1.02]"
                >
                  Every answer shows its page.
                </h2>
                <p
                  data-reveal
                  className="mt-6 max-w-md text-[17px] leading-relaxed text-muted-foreground"
                >
                  An answer you cannot check is not worth studying from. Novex
                  cites the file and the page for each claim. Hover a citation
                  to read the passage, open it to see it in place.
                </p>
                <dl
                  data-reveal
                  className="mt-10 grid max-w-md grid-cols-2 gap-8 text-sm"
                >
                  <div>
                    <dt className="font-medium">Only your files</dt>
                    <dd className="mt-1.5 leading-relaxed text-muted-foreground">
                      The workspace is the boundary. The open web is never a
                      source.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium">Nothing to guess</dt>
                    <dd className="mt-1.5 leading-relaxed text-muted-foreground">
                      No citation, no claim. Every sentence can be traced.
                    </dd>
                  </div>
                </dl>
              </div>
              <div data-reveal className="md:pl-8">
                <PageMock />
              </div>
            </div>
          </section>

          {/* 4. How it works */}
          <section id="how" className={`${wrap} ${screen}`}>
            <SectionHead
              label="How it works"
              title={
                <>
                  From a folder of files
                  <br />
                  to answers.
                </>
              }
              aside="Three steps. Bring PDF, DOCX, PPTX, Markdown and plain text, as they are."
            />
            <div data-stagger className="grid gap-4 md:grid-cols-3">
              {[
                [
                  "01",
                  "Upload",
                  "Drop your files into the workspace. Each one is read and ready to ask about in moments.",
                  <UploadMock key="u" />,
                ],
                [
                  "02",
                  "Invite",
                  "Add classmates or a team by email. Everyone studies from the same material.",
                  <InviteMock key="i" />,
                ],
                [
                  "03",
                  "Ask",
                  "Ask a question and get an answer you can check against the page.",
                  <AskMock key="a" />,
                ],
              ].map(([n, title, copy, mock]) => (
                <div
                  key={n as string}
                  className="flex flex-col rounded-[28px] bg-card ring-1 ring-white/[0.06]"
                >
                  <div className="flex min-h-[250px] flex-col justify-center p-6">
                    {mock}
                  </div>
                  <div className="mt-auto p-7 pt-2">
                    <p className="font-mono text-xs text-muted-foreground">
                      {n}
                    </p>
                    <h3 className="mt-3 text-[26px] font-medium tracking-tight">
                      {title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                      {copy}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 5. Roles */}
          <section id="roles" className={`${wrap} ${screen}`}>
            <SectionHead
              label="Roles"
              title={
                <>
                  Admins run it.
                  <br />
                  Members learn.
                </>
              }
              aside="Switch the role to see what each one can do. Admins manage the material and the people. Members study."
            />
            <div data-reveal>
              <RolesExplorer />
            </div>
          </section>

          {/* 6. Closing call to action and footer, one window tall. */}
          <section className="flex min-h-svh flex-col justify-end pt-28 pb-6">
            <div
              data-reveal
              className={`${wrap} flex flex-col gap-8 md:flex-row md:items-end md:justify-between`}
            >
              <h2 className="max-w-[13ch] text-5xl font-medium tracking-[-0.04em] md:text-[72px] md:leading-[0.98]">
                Start with one workspace.
              </h2>
              <div className="max-w-sm">
                <p className="text-[17px] leading-relaxed text-muted-foreground">
                  Upload a course, ask your first question and check the answer
                  against the page.
                </p>
                <div className="mt-7 flex flex-wrap gap-2.5">
                  <Link href="/signup" className={primary}>
                    Create a workspace
                  </Link>
                  <Link href="/signin" className={ghost}>
                    Sign in
                  </Link>
                </div>
              </div>
            </div>

            <footer
              data-stagger
              className={`${wrap} mt-20 grid gap-4 md:h-[440px] md:grid-cols-[5fr_9fr]`}
            >
              {/* Left card: wordmark on a dark-to-grey fade. */}
              <div className="flex min-h-[360px] flex-col justify-between rounded-[28px] bg-linear-to-b from-card to-[#2a2a2a] p-8 md:p-10">
                <Logo size="lg" />
                <div>
                  <p className="text-2xl font-medium tracking-tight text-white">
                    Ask your notes anything.
                  </p>
                  <p className="mt-2 text-sm text-white/70">
                    Answers from your files, with the page they came from.
                  </p>
                </div>
              </div>

              {/* Right card: links, a faint mark and the copyright line. */}
              <div className="relative isolate flex flex-col overflow-hidden rounded-[28px] bg-card p-8 md:p-10">
                <Image
                  src="/brand/novex-mark.svg"
                  alt=""
                  width={141}
                  height={165}
                  unoptimized
                  className="pointer-events-none absolute right-10 bottom-20 -z-10 hidden h-[62%] w-auto opacity-[0.04] md:block"
                />
                <div className="grid max-w-md grid-cols-2 gap-10 pb-12">
                  <div>
                    <p className="text-[17px]">Product</p>
                    <ul className="mt-4 space-y-2.5 text-[15px] font-light text-muted-foreground">
                      {NAV.map(([label, href]) => (
                        <li key={href}>
                          <a
                            href={href}
                            className="transition-colors hover:text-foreground"
                          >
                            {label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[17px]">Account</p>
                    <ul className="mt-4 space-y-2.5 text-[15px] font-light text-muted-foreground">
                      <li>
                        <Link
                          href="/signup"
                          className="transition-colors hover:text-foreground"
                        >
                          Create account
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/signin"
                          className="transition-colors hover:text-foreground"
                        >
                          Sign in
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>
                <div className="mt-auto flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                  <p>
                    © {new Date().getFullYear()}{" "}
                    <span className="font-medium text-foreground">Novex</span>.
                    All rights reserved.
                  </p>
                  <a
                    href="#top"
                    className="transition-colors hover:text-foreground"
                  >
                    Back to top
                  </a>
                </div>
              </div>
            </footer>
          </section>
        </main>
      </div>
    </LandingMotion>
  );
}
