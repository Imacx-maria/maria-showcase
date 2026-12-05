import { ProjectChapter, chapterFrames, type Chapter } from "../swiss/Chapter";
import { INK } from "../theme";

// IMACX Desk. Footage: the app's own UI folder served as a page, with every company, brand,
// campaign and person replaced by invented ones (scripts/capture-desk.sh). Stack and commit
// count: AI_OS/CURRENT.md, read from the repo's manifests and git on 2026-12-04.
const DESK: Chapter = {
  tone: { ...INK, accent: "#f46105" }, // IMACX orange, as in the app
  index: 2,
  of: 8,
  name: "Desk",
  nameSize: 372,
  statement: ["Email to quote", "on the desktop"],
  where: "IMACX Desk",
  kind: "Desktop app, 2026",
  rows: [
    { item: "Stack", value: "Tauri 2, Rust" },
    { item: "Data", value: "SQLite" },
    { item: "Runs on", value: "Windows, Linux" },
    { item: "Since", value: "August 2026", hot: true },
  ],
  captures: "captures/desk",
  screens: [
    { take: "queue", frames: 12, label: "Job queue" },
    { take: "quote", frames: 4, label: "Quote builder" },
    { take: "contacts", frames: 4, label: "Companies and contacts" },
    { take: "palette", frames: 6, label: "Command palette" },
  ],
  closing: {
    figure: 949,
    caption: ["commits", "since August"],
    landOn: 5,
    tiles: [
      { src: "queue", label: "Job queue" },
      { src: "quote", label: "Quote builder" },
      { src: "contacts", label: "Contacts" },
      { src: "catalogue", label: "Catalogue" },
      { src: "ai", label: "AI panel" },
      { src: "palette", label: "Command palette" },
    ],
  },
};

export const DESK_FRAMES = chapterFrames(DESK);
export const Desk = () => <ProjectChapter c={DESK} />;
