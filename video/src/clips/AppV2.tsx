import { ProjectChapter, chapterFrames, type Chapter } from "../swiss/Chapter";
import { BAR, BEAT } from "../film/beats";
import { PAGES, pageOf } from "../film/pages";
import { INKED } from "../theme";

// IMACX App V2. Footage: the prototype pages in the app's repo, on mock data with invented
// client names (scripts/capture-appv2.sh). Stack and commit count: AI_OS/CURRENT.md, read from
// the repo's manifests and git on 2026-12-04.
const APP_V2: Chapter = {
  tone: INKED,
  index: pageOf("AppV2Film"),
  of: PAGES,
  name: "App V2",
  nameSize: 372,
  statement: ["From quote to invoice", "one app"],
  where: "imacx-app-v2.vercel.app",
  kind: "Web app, 2026",
  rows: [
    { item: "Stack", value: "Next.js 16, React 19, TypeScript" },
    { item: "Data", value: "Supabase, Postgres" },
    { item: "Tests", value: "Vitest, Playwright" },
    { item: "Since", value: "June 2026", hot: true },
  ],
  captures: "captures/appv2",
  screens: [
    { take: "dashboard", frames: 72, label: "Overview" },
    { take: "producao", frames: 72, label: "Production" },
    { take: "analise", frames: 72, label: "Finance" },
    { take: "paletizacao", frames: 60, label: "Pallet planner" },
  ],
  closing: {
    figure: 1630,
    caption: ["commits", "since June"],
    landOn: 11,
    tiles: [
      { src: "dashboard", label: "Overview" },
      { src: "orcamentos", label: "Quotes" },
      { src: "producao", label: "Production" },
      { src: "designflow", label: "Design flow" },
      { src: "operacoes", label: "Operations" },
      { src: "logistica", label: "Logistics" },
      { src: "faturacao", label: "Billing" },
      { src: "materiais", label: "Materials" },
      { src: "analise", label: "Finance" },
      { src: "designanalise", label: "Design analytics" },
      { src: "ferias", label: "Holidays" },
      { src: "paletizacao", label: "Pallet planner" },
    ],
  },
};

export const APP_V2_FRAMES = chapterFrames(APP_V2);
export const AppV2 = () => <ProjectChapter c={APP_V2} />;

// The film's cut, four bars: the title and the plate opening take the first, the four screens
// two beats each, the count and the contact sheet the last.
// It says what the thing is before anything else, and its sheet carries what is in the
// repository, counted on 2026-12-05 (src/data/apps-facts.json has the command for each):
// tables from the generated database types, migrations that are not history placeholders,
// policies left after replaying every CREATE and DROP POLICY, tests as Vitest and Playwright
// list them, commits at HEAD.
const APP_V2_FILM: Chapter = {
  ...APP_V2,
  statement: ["Web app", "from quote to invoice"],
  rows: [
    { item: "Stack", value: "Next.js 16, React 19, TypeScript" },
    { item: "Data", value: "Supabase Postgres, 87 tables" },
    { item: "Tests", value: "3,663 unit, 149 end to end", hot: true },
    { item: "Schema", value: "316 migrations, 235 RLS policies" },
  ],
  closing: { ...APP_V2.closing, figure: 1709 },
  timing: { title: 3 * BEAT, open: BEAT, screen: 2 * BEAT, close: BEAT, hold: 3 * BEAT },
};
export const APP_V2_FILM_FRAMES = 4 * BAR;
export const AppV2Film = () => <ProjectChapter c={APP_V2_FILM} />;
