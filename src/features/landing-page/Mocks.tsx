import {
  ArrowUp,
  AtSign,
  Copy,
  Plus,
  RotateCcw,
  Share,
  ThumbsDown,
  ThumbsUp,
  Upload,
  Users,
} from "lucide-react";
import Image from "next/image";
import { MockSidebar } from "./MockSidebar";
import { FILE_TYPES, type FileType, WORKSPACES, WsAvatar } from "./primitives";

/* @info - Static pictures of the product for the landing page. Sample text only, no
   customer data. Server components; the sidebar tabs live in MockSidebar. */

const stroke = 1.5;

export function Cite({ n }: { n: number }) {
  return (
    <span className="mx-0.5 inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-glow/20 px-1 align-[1px] font-mono text-[10px] font-medium text-glow">
      {n}
    </span>
  );
}

export function TypeBadge({ type }: { type: FileType }) {
  return (
    <span
      className={`rounded px-1 py-px font-mono text-[9px] font-semibold tracking-wide ${FILE_TYPES[type].tint}`}
    >
      {FILE_TYPES[type].label}
    </span>
  );
}

/* Hero picture: rail, files sidebar and one grounded answer, after the real app. */
export function WorkspaceMock() {
  return (
    <div className="overflow-hidden rounded-[28px] bg-card ring-1 ring-white/[0.07]">
      <div className="grid md:grid-cols-[72px_272px_1fr]">
        {/* Rail */}
        <div className="hidden flex-col items-center gap-3 py-5 md:flex">
          <div className="mb-3 flex gap-1.5">
            <span className="size-2.5 rounded-full bg-[#ff5f57]" />
            <span className="size-2.5 rounded-full bg-[#febc2e]" />
            <span className="size-2.5 rounded-full bg-[#28c840]" />
          </div>
          <span className="mb-1 flex size-10 items-center justify-center rounded-xl bg-white/[0.08]">
            <Image
              src="/brand/novex-mark.svg"
              alt="Novex"
              width={141}
              height={165}
              unoptimized
              className="h-[18px] w-auto"
            />
          </span>
          {WORKSPACES.map(([initials], i) => (
            <div key={initials} className="relative">
              {i === 0 && (
                <span className="absolute top-2 -left-[15px] h-6 w-1 rounded-r bg-foreground" />
              )}
              <WsAvatar initials={initials} />
            </div>
          ))}
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/[0.05] text-muted-foreground">
            <Plus className="size-4" strokeWidth={stroke} />
          </span>
        </div>

        <MockSidebar />

        {/* Chat */}
        <div className="flex min-h-[560px] flex-col bg-white/[0.035]">
          <div className="flex items-center justify-between px-6 py-4">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Users className="size-3.5" strokeWidth={stroke} /> 24
            </span>
            <span className="text-[13px] text-muted-foreground">
              workspace / <span className="text-foreground">Biology 101</span>
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1 text-xs">
              <Share className="size-3" strokeWidth={stroke} /> Share
            </span>
          </div>
          <div className="mx-auto w-full max-w-[640px] flex-1 space-y-6 px-6 pt-4">
            <div className="ml-auto w-fit rounded-2xl bg-white/[0.07] px-4 py-2.5 text-sm">
              What happens to the chromosomes during metaphase?
            </div>
            <div className="text-[14px] leading-[1.7]">
              <p className="mb-2.5 font-mono text-[11px] text-muted-foreground">
                Thought · Viewed 2 files
              </p>
              <p className="text-foreground/90">
                During metaphase the chromosomes line up along the middle of the
                cell, on the metaphase plate.
                <Cite n={1} /> Spindle fibres from both poles attach to each
                chromosome at its centromere, so the sister chromatids are ready
                to be pulled apart in anaphase.
                <Cite n={2} />
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="flex items-center gap-2 rounded-full bg-white/[0.06] py-1 pr-3 pl-1.5">
                  <TypeBadge type="pdf" /> Cell Division.pdf · p. 14
                </span>
                <span className="flex items-center gap-2 rounded-full bg-white/[0.06] py-1 pr-3 pl-1.5">
                  <TypeBadge type="pptx" /> Lecture 6.pptx · slide 22
                </span>
              </div>
              <div className="mt-4 flex gap-4 text-muted-foreground">
                <Copy className="size-3.5" strokeWidth={stroke} />
                <ThumbsUp className="size-3.5" strokeWidth={stroke} />
                <ThumbsDown className="size-3.5" strokeWidth={stroke} />
                <RotateCcw className="size-3.5" strokeWidth={stroke} />
              </div>
            </div>
          </div>
          <div className="mx-auto mt-8 mb-6 w-full max-w-[640px] px-6">
            <div className="flex items-center gap-3 rounded-2xl bg-white/[0.06] px-4 py-3 text-sm text-muted-foreground">
              <Plus className="size-4" strokeWidth={stroke} />
              <span className="flex-1">Ask about Biology 101</span>
              <span className="flex size-7 items-center justify-center rounded-full bg-foreground text-background">
                <ArrowUp className="size-4" strokeWidth={2} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Product card 1. */
export function AnswerCardMock() {
  return (
    <div className="space-y-3">
      <div className="ml-auto w-fit rounded-2xl bg-white/[0.07] px-4 py-2 text-sm">
        When is the lab report due?
      </div>
      <div className="rounded-2xl bg-background/60 p-4 text-sm ring-1 ring-white/[0.06]">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[11px] text-muted-foreground">
            Novex
          </span>
          <span className="flex items-center gap-1.5 text-[11px]">
            <TypeBadge type="docx" /> 1 source
          </span>
        </div>
        <p className="text-[22px] font-medium tracking-tight">Week 9</p>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Friday, 5pm, as set out in the lab handbook.
          <Cite n={1} />
        </p>
      </div>
    </div>
  );
}

/* Product card 2. */
export function WorkspacesMock() {
  return (
    <div className="grid grid-cols-2 gap-2">
      {WORKSPACES.map(([initials, name, files]) => (
        <div key={initials} className="rounded-2xl bg-white/[0.04] p-3">
          <WsAvatar
            initials={initials}
            className="size-11 rounded-xl text-sm"
          />
          <p className="mt-3 truncate text-[13px] font-medium">{name}</p>
          <p className="text-[11px] text-muted-foreground">{files}</p>
        </div>
      ))}
    </div>
  );
}

/* Product card 3. */
export function ScopeMock() {
  return (
    <div className="space-y-2">
      <div className="rounded-2xl bg-background/60 p-1.5 text-[13px] ring-1 ring-white/[0.06]">
        {(
          [
            ["Cell Division.pdf", "pdf"],
            ["Lecture 6.pptx", "pptx"],
            ["Lab handbook.docx", "docx"],
          ] as const
        ).map(([name, type], i) => (
          <div
            key={name}
            className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 ${i === 0 ? "bg-white/[0.07]" : "text-muted-foreground"}`}
          >
            <TypeBadge type={type} />
            {name}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 rounded-2xl bg-white/[0.06] px-3 py-3 text-sm">
        <AtSign className="size-4 text-glow" strokeWidth={stroke} />
        <span className="rounded-md bg-glow/15 px-1.5 py-0.5 text-xs text-glow">
          Cell Division.pdf
        </span>
        <span className="flex-1 truncate text-muted-foreground">
          Summarise ch. 2
        </span>
        <span className="flex size-7 items-center justify-center rounded-full bg-foreground text-background">
          <ArrowUp className="size-4" strokeWidth={2} />
        </span>
      </div>
    </div>
  );
}

/* Receipts section: the cited page with the passage marked, and the hover card. */
export function PageMock() {
  return (
    <div className="relative">
      <div className="rounded-[28px] bg-card p-7 ring-1 ring-white/[0.07] md:px-10 md:pt-9 md:pb-36">
        <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
          <span className="flex items-center gap-2">
            <TypeBadge type="pdf" /> Cell Division.pdf
          </span>
          <span>Page 14 of 38</span>
        </div>
        <p className="mt-8 text-[13px] font-medium">4.3 Stages of mitosis</p>
        <div className="mt-4 space-y-3 text-[13.5px] leading-[1.8] text-muted-foreground">
          <p>
            Mitosis is a continuous process, but it is described in four stages
            for convenience. In prophase the chromatin condenses into visible
            chromosomes and the nuclear envelope begins to break down.
          </p>
          <p>
            <span className="rounded bg-glow/20 px-1 py-0.5 text-foreground box-decoration-clone">
              During metaphase the chromosomes line up along the middle of the
              cell, on a plane called the metaphase plate.
            </span>{" "}
            Each chromosome is attached to spindle fibres from both poles.
          </p>
          <p>
            In anaphase the sister chromatids separate and move to opposite
            poles. Telophase completes the division of the nucleus.
          </p>
        </div>
      </div>
      <div className="mt-4 rounded-2xl bg-secondary p-4 ring-1 ring-white/[0.07] md:absolute md:-bottom-8 md:-left-10 md:mt-0 md:w-[300px]">
        <div className="flex items-center gap-2 text-xs">
          <Cite n={1} />
          <span className="font-medium">Cell Division.pdf</span>
          <span className="text-muted-foreground">p. 14</span>
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          "During metaphase the chromosomes line up along the middle of the
          cell..."
        </p>
        <p className="mt-3 text-xs text-glow">Open page</p>
      </div>
    </div>
  );
}

/* How it works, step 1. */
export function UploadMock() {
  return (
    <div className="rounded-2xl border border-dashed border-glow/50 bg-glow/[0.04] p-4">
      <div className="flex flex-col items-center py-3 text-center">
        <Upload className="size-5 text-glow" strokeWidth={stroke} />
        <p className="mt-2 text-[13px]">Drop files to upload</p>
      </div>
      <div className="mt-2 space-y-1.5">
        {(
          [
            ["Cell Division.pdf", "pdf", "Ready"],
            ["Lecture 7.pptx", "pptx", "Processing"],
          ] as const
        ).map(([name, type, status]) => (
          <div
            key={name}
            className="flex items-center gap-2.5 rounded-xl bg-white/[0.05] px-3 py-2 text-[13px]"
          >
            <TypeBadge type={type} />
            <span className="flex-1 truncate">{name}</span>
            <span
              className={`text-[11px] ${status === "Ready" ? "text-muted-foreground" : "text-amber-300"}`}
            >
              {status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* How it works, step 2. */
export function InviteMock() {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white/[0.06] p-2.5 text-xs">
        <span className="rounded-full bg-white/10 px-2.5 py-1">
          tunde@example.com
        </span>
        <span className="rounded-full bg-white/10 px-2.5 py-1">
          ngozi@example.com
        </span>
        <span className="px-1 text-muted-foreground">Add email</span>
      </div>
      <div className="rounded-2xl bg-white/[0.04] p-1.5 text-[13px]">
        {[
          ["Ada", "Admin"],
          ["Tunde", "Pending"],
        ].map(([name, role]) => (
          <div key={name} className="flex items-center gap-2.5 px-2 py-1.5">
            <WsAvatar
              initials={name.slice(0, 2).toUpperCase()}
              className="size-7 rounded-lg text-[10px]"
            />
            <span className="flex-1">{name}</span>
            <span className="text-[11px] text-muted-foreground">{role}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* How it works, step 3. */
export function AskMock() {
  return (
    <div className="space-y-3 text-[13px]">
      <div className="ml-auto w-fit rounded-2xl bg-white/[0.07] px-3.5 py-2">
        Define osmosis in one line.
      </div>
      <p className="leading-relaxed text-foreground/90">
        Osmosis is the movement of water across a partially permeable membrane,
        from a dilute solution to a more concentrated one.
        <Cite n={1} />
      </p>
      <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] py-1 pr-3 pl-1.5 text-xs">
        <TypeBadge type="md" /> Glossary.md
      </span>
    </div>
  );
}
