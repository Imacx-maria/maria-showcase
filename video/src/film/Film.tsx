import type { ReactNode } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { AppV2Film } from "../clips/AppV2";
import { Aresta } from "../clips/Aresta";
import { Closing } from "../clips/Closing";
import { DeskFilm } from "../clips/DeskFilm";
import { EmailOps } from "../clips/EmailOps";
import { FlowParty } from "../clips/FlowParty";
import { GirlyThings } from "../clips/GirlyThings";
import { GirlyThingsTech } from "../clips/GirlyThingsTech";
import { GithubYearFilm } from "../clips/GithubYear";
import { Hermes } from "../clips/Hermes";
import { ImacxSite } from "../clips/ImacxSite";
import { Jocril } from "../clips/Jocril";
import { OpeningLine } from "../clips/OpeningLine";
import { SitesIntro } from "../clips/SitesIntro";
import { SnapShift } from "../clips/SnapShift";
import { WIPE, columnWipe } from "../swiss/system";
import { BAR } from "./beats";
import cut from "./cut.json";

// The film: the chapters in order, each a whole number of bars (cut.json, which the score is
// written from too: scripts/score.py). A chapter leaves by a hard cut on the bar, or by the
// column wipe, during which it keeps rendering its held last state over the next chapter.
const BODY: Record<string, ReactNode> = {
  OpeningLine: <OpeningLine />,
  EmailOps: <EmailOps />,
  SitesIntro: <SitesIntro />,
  GirlyThingsTech: <GirlyThingsTech />,
  AppV2Film: <AppV2Film />,
  DeskFilm: <DeskFilm />,
  ImacxSite: <ImacxSite />,
  Jocril: <Jocril />,
  GirlyThings: <GirlyThings />,
  Aresta: <Aresta />,
  SnapShift: <SnapShift />,
  Hermes: <Hermes />,
  FlowParty: <FlowParty />,
  GithubYearFilm: <GithubYearFilm />,
  Closing: <Closing />,
};

const parts = cut.map((part, i) => ({ ...part, frames: part.bars * BAR, from: cut.slice(0, i).reduce((sum, p) => sum + p.bars, 0) * BAR }));
export const FILM_FRAMES = parts.reduce((sum, p) => sum + p.frames, 0);

export const Film = ({ sound = true }: { sound?: boolean }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* later chapters are drawn first, so a chapter that is leaving sits on top of the next */}
      {[...parts].reverse().map((part) => {
        const wipe = part.leave === "wipe";
        const end = part.from + part.frames;
        return (
          <Sequence key={part.id} name={part.id} from={part.from} durationInFrames={part.frames + (wipe ? WIPE : 0)}>
            <AbsoluteFill style={{ clipPath: wipe && frame >= end ? columnWipe(frame, end) : undefined }}>{BODY[part.id]}</AbsoluteFill>
          </Sequence>
        );
      })}
      {sound ? <Audio src={staticFile("audio/score.wav")} /> : null}
    </AbsoluteFill>
  );
};
