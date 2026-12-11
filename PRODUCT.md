# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Admins (workspace owners) and members of a workspace. Admins set a workspace up for a course, a team or a research project. Members study from the same material and ask the assistant questions about it.

## Product Purpose

A person uploads course files into a workspace, then chats with an assistant that answers only from those files, with inline citations and a sources list. Success is a member getting an answer they can trace back to a page in their own material, without leaving the workspace.

## Positioning

Answers are restricted to the files uploaded to one workspace, each claim carries a citation to a passage, and a question can be scoped to a single file. The workspace, not the open web, is the knowledge boundary.

## Operating Context

Course material arrives as PDF, DOCX, PPTX, MD and TXT. Study happens in a browser, often on a phone late at night. A workspace holds its files, its members, its invites and its chat history, and people move between several workspaces (for example one per course).

## Capabilities and Constraints

- Roles: admins upload and delete files, invite members, rename the workspace, change its link and image, lock or delete it, and see member emails. Members read files, chat, see the member list (names and roles only) and manage their own account.
- Chat: streaming style replies with steps, markdown, inline citations with hover cards, a sources block, copy, feedback and regenerate. Composer carries a file scope chip, attachments, `@` file mentions, a mode, a sources toggle, dictation and send or stop.
- Settings: workspace general, members and access for admins; profile, devices and notifications for everyone.
- Theme: light, dark and system, stored in `localStorage` and applied before first paint.
- Frontend only today. Every service is a mock backed by `localStorage`; each service function carries a `TODO(backend)` comment naming the intended endpoint. No backend enforces the role rules yet.
- TypeScript strict, Next.js App Router, Tailwind 4, shadcn/ui, lucide icons, zustand stores.

## Brand Commitments

- The product is called **Novex** in UI copy and design briefs. Code and package names still use older names (`hive-frontend`, "Boycode").
- Direction: calm, flat, minimal, content first.
- No borders around inputs or buttons. No drop shadows. Dialogs fade in, never slide.
- No em dashes or en dashes in text a user can see.
- Icons come from `lucide-react` at a soft 1.5 stroke, no brand icons.

## Evidence on Hand

- Seeded demo workspace *Biology 101* with fake files and members, and demo account `ada@example.com`.
- One photograph, `public/auth-dunes.jpg`, used on the auth screen.
- No customer names, logos, testimonials, benchmarks, usage numbers or pricing exist. None may be invented for marketing surfaces.

## Product Principles

1. The workspace is the boundary: an answer that comes from outside the uploaded files is a defect.
2. Show the receipt: a claim without a citation and a page is not finished.
3. The role decides the surface, and the server must decide the role.
4. Calm by default: content first, chrome second.
