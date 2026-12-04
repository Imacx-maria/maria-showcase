import type { ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import year from "../data/github-2026.json";
import { BOOK, F, H, W } from "../theme";

// One year of GitHub contributions as a dial, in the IMACX site's own Swiss language:
// one tick per day, a hand that sweeps the year, and the total counting up behind it.
// Figures are read from the GitHub API into src/data/github-2026.json.
export const GITHUB_YEAR_FRAMES = 250;

const ORANGE = "#fe5b00";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const back = Easing.bezier(0.3, 1.5, 0.5, 1);

const counts: number[] = year.counts;
const DAYS = counts.length;
const YEAR = 365;
const cumulative = counts.reduce<number[]>((acc, c) => [...acc, (acc.at(-1) ?? 0) + c], []);
const peak = Math.max(...counts);
const peakDay = counts.indexOf(peak);
const active = counts.filter((c) => c > 0).length;
let streak = 0;
for (let i = DAYS - 1; i >= 0 && counts[i] > 0; i--) streak++;
const weeks = Array.from({ length: Math.ceil(DAYS / 7) }, (_, w) => counts.slice(w * 7, w * 7 + 7).reduce((a, b) => a + b, 0));
const peakWeek = Math.max(...weeks);
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const dateOf = (day: number) => {
  const d = new Date(Date.UTC(2026, 0, 1 + day));
  return `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]}`;
};

// Dial geometry.
const CX = 1150;
const CY = 556;
const R_BASE = 250; // daily ticks grow outward from here
const R_TICK = 134; // longest daily tick
const R_WEEK = 232; // weekly bars grow inward from here
const SWEEP = [22, 156] as const;
const angleOf = (day: number) => ((day / YEAR) * 360 - 90) * (Math.PI / 180);
const polar = (r: number, a: number): [number, number] => [CX + r * Math.cos(a), CY + r * Math.sin(a)];
const scaleLog = (v: number, max: number) => Math.log1p(v) / Math.log1p(max);

const Rise = ({ at, children }: { at: number; children: ReactNode }) => {
  const frame = useCurrentFrame();
  const y = interpolate(frame, [at, at + 24], [104, 0], { ...clamp, easing: outExpo });
  return (
    <span style={{ display: "block", overflow: "hidden", paddingBottom: "0.08em", marginBottom: "-0.08em" }}>
      <span style={{ display: "block", transform: `translateY(${y}%)` }}>{children}</span>
    </span>
  );
};

const Row = ({ at, no, item, value, hot }: { at: number; no: string; item: string; value: string; hot?: boolean }) => {
  const frame = useCurrentFrame();
  const rule = interpolate(frame, [at, at + 18], [0, 1], { ...clamp, easing: outExpo });
  const text = interpolate(frame, [at + 4, at + 20], [0, 1], { ...clamp, easing: outExpo });
  return (
    <div style={{ position: "relative", display: "grid", gridTemplateColumns: "84px 220px 1fr", alignItems: "center", height: 56, font: `500 21px/1 ${F.display}` }}>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, background: "rgba(20,20,20,0.22)", transformOrigin: "left", transform: `scaleX(${rule})` }} />
      <span style={{ opacity: text, display: "flex", alignItems: "center", gap: 12, font: `700 16px/1 ${F.mono}` }}>
        <i style={{ width: 9, height: 9, background: hot ? ORANGE : "transparent", border: `1.5px solid ${hot ? ORANGE : BOOK.ink}` }} />
        {no}
      </span>
      <span style={{ opacity: text, fontWeight: 700, transform: `translateX(${(1 - text) * 14}px)` }}>{item}</span>
      <span style={{ opacity: text * 0.82, transform: `translateX(${(1 - text) * 14}px)` }}>{value}</span>
    </div>
  );
};

export const GithubYear = () => {
  const frame = useCurrentFrame();
  // the hand moves quickly through the quiet months and slows where the year gets busy
  const hand = interpolate(frame, [SWEEP[0], SWEEP[1]], [0, DAYS - 1], { ...clamp, easing: Easing.bezier(0.12, 0.62, 0.3, 1) });
  const total = frame < SWEEP[0] ? 0 : cumulative[Math.min(DAYS - 1, Math.round(hand))];
  const ring = interpolate(frame, [4, 34], [0, 1], { ...clamp, easing: outExpo });
  const arc = interpolate(frame, [SWEEP[1] - 4, SWEEP[1] + 22], [0, 1], { ...clamp, easing: outExpo });
  const push = interpolate(frame, [0, GITHUB_YEAR_FRAMES], [1, 1.035]);
  const handAngle = angleOf(hand);
  const [hx, hy] = polar(R_BASE + R_TICK + 34, handAngle);
  const [ox, oy] = polar(-(R_BASE - 120), handAngle);
  const [dotX, dotY] = polar(R_BASE + R_TICK + 34, handAngle);

  const ticks = (color: string) =>
    counts.map((c, day) => {
      const grow = interpolate(hand - day, [0, 5], [0, 1], { ...clamp, easing: back });
      if (grow <= 0) return null;
      const a = angleOf(day);
      if (c === 0) {
        const [x, y] = polar(R_BASE + 3, a);
        return <circle key={day} cx={x} cy={y} r={1.3} fill={color} opacity={0.5 * Math.min(1, grow)} />;
      }
      const [x1, y1] = polar(R_BASE, a);
      const [x2, y2] = polar(R_BASE + (5 + (R_TICK - 5) * scaleLog(c, peak)) * grow, a);
      return <line key={day} x1={x1} y1={y1} x2={x2} y2={y2} stroke={day === peakDay ? ORANGE : color} strokeWidth={day === peakDay ? 3.2 : 2.2} />;
    });
  const weekBars = (color: string) =>
    weeks.map((sum, w) => {
      const grow = interpolate(hand - (w * 7 + 6), [0, 6], [0, 1], { ...clamp, easing: outExpo });
      if (grow <= 0 || sum === 0) return null;
      const a = angleOf(w * 7 + 3);
      const [x1, y1] = polar(R_WEEK, a);
      const [x2, y2] = polar(R_WEEK - (6 + 78 * scaleLog(sum, peakWeek)) * grow, a);
      return <line key={w} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={5} />;
    });
  const circle = (r: number, opacity: number, dash?: string) => {
    const length = 2 * Math.PI * r;
    return dash ? (
      <circle cx={CX} cy={CY} r={r} fill="none" stroke={BOOK.ink} strokeWidth={1.4} strokeDasharray={dash} opacity={opacity * ring} />
    ) : (
      <circle cx={CX} cy={CY} r={r} fill="none" stroke={BOOK.ink} strokeWidth={1.2} opacity={opacity} strokeDasharray={length} strokeDashoffset={length * (1 - ring)} transform={`rotate(-90 ${CX} ${CY})`} />
    );
  };
  // the running streak, as an arc outside the ticks
  const streakFrom = angleOf(DAYS - streak);
  const streakTo = streakFrom + (angleOf(DAYS - 1) - streakFrom) * arc;
  const [ax, ay] = polar(R_BASE + R_TICK + 14, streakFrom);
  const [bx, by] = polar(R_BASE + R_TICK + 14, streakTo);
  const numeral = { x: W - 44, y: H - 66, fontFamily: "Archivo", fontWeight: 900, fontSize: 430, letterSpacing: "-0.045em", textAnchor: "end" as const, style: { fontStretch: "112%" } };

  return (
    <AbsoluteFill style={{ background: BOOK.paper, color: BOOK.ink, fontFamily: F.display }}>
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: `${CX}px ${CY}px` }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <clipPath id="numeral">
              <text {...numeral}>{total.toLocaleString("en-US")}</text>
            </clipPath>
          </defs>
          <text {...numeral} fill={BOOK.ink}>
            {total.toLocaleString("en-US")}
          </text>
          {circle(R_BASE - 6, 0.5)}
          {circle(R_WEEK - 96, 0.35)}
          {circle(70, 0.5)}
          {circle(R_BASE + R_TICK + 14, 0.28, "1.5 7")}
          {weekBars(BOOK.ink)}
          {ticks(BOOK.ink)}
          {/* the same marks again in paper, only where they cross the numeral */}
          <g clipPath="url(#numeral)">
            {weekBars(BOOK.paper)}
            {ticks(BOOK.paper)}
          </g>
          {arc > 0 && <path d={`M ${ax} ${ay} A ${R_BASE + R_TICK + 14} ${R_BASE + R_TICK + 14} 0 0 1 ${bx} ${by}`} fill="none" stroke={ORANGE} strokeWidth={3} />}
          {frame >= SWEEP[0] - 8 && (
            <g opacity={interpolate(frame, [SWEEP[0] - 8, SWEEP[0]], [0, 1], clamp)}>
              <line x1={ox} y1={oy} x2={hx} y2={hy} stroke={ORANGE} strokeWidth={1.6} />
              <circle cx={dotX} cy={dotY} r={13} fill={ORANGE} />
            </g>
          )}
          {/* quarter marks, as on the site's dial */}
          {[0, 90, 273].map((day, i) => {
            const [x, y] = polar(R_BASE + R_TICK + 58, angleOf(day));
            const on = interpolate(frame, [10 + i * 4, 24 + i * 4], [0, 1], { ...clamp, easing: back });
            return (
              <g key={day} transform={`translate(${x} ${y}) scale(${on})`}>
                <rect x={-24} y={-14} width={48} height={28} fill={BOOK.ink} />
                <text x={0} y={5} textAnchor="middle" fill={BOOK.paper} fontFamily="Space Mono" fontWeight={700} fontSize={13} letterSpacing="0.08em">
                  {MONTHS[Math.round(day / 30.4)]}
                </text>
              </g>
            );
          })}
          {/* the day under the hand */}
          <g transform={`translate(${CX} ${CY})`} opacity={ring}>
            <rect x={-38} y={-15} width={76} height={30} fill={BOOK.ink} />
            <text x={0} y={5} textAnchor="middle" fill={BOOK.paper} fontFamily="Space Mono" fontWeight={700} fontSize={14} letterSpacing="0.08em">
              {dateOf(Math.round(hand))}
            </text>
          </g>
        </svg>
      </AbsoluteFill>

      {/* header row */}
      <div style={{ position: "absolute", left: 64, right: 64, top: 52, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", font: `400 18px/1.35 ${F.display}`, opacity: interpolate(frame, [6, 26], [0, 1], clamp) }}>
        {[
          ["Maria Martins", "github.com/Imacx-maria"],
          ["Source", "GitHub API, read 4 Dec 2026"],
          ["Repositories", "Almost all private"],
          ["Languages", "TypeScript · HTML · Rust"],
        ].map(([a, b]) => (
          <div key={a}>
            <b style={{ fontWeight: 700 }}>{a}</b>
            <br />
            <span style={{ opacity: 0.62 }}>{b}</span>
          </div>
        ))}
      </div>

      <h1 style={{ position: "absolute", left: 60, top: 150, margin: 0, font: `700 104px/0.94 ${F.display}`, letterSpacing: "-0.045em" }}>
        <Rise at={4}>
          One year<span style={{ color: ORANGE }}>/</span>
        </Rise>
        <Rise at={9}>of building</Rise>
      </h1>

      {/* technical sheet */}
      <div style={{ position: "absolute", left: 64, bottom: 58, width: 540 }}>
        <div style={{ font: `700 18px/1 ${F.display}`, marginBottom: 14, opacity: interpolate(frame, [SWEEP[1] - 20, SWEEP[1]], [0, 1], clamp) }}>Technical sheet</div>
        <Row at={SWEEP[1] - 8} no="01" item="Contributions" value={`${cumulative[DAYS - 1].toLocaleString("en-US")} in 2026`} />
        <Row at={SWEEP[1] + 2} no="02" item="Active days" value={`${active} of ${DAYS}`} />
        <Row at={SWEEP[1] + 12} no="03" item="Longest streak" value={`${streak} days, still running`} hot />
        <Row at={SWEEP[1] + 22} no="04" item="Busiest day" value={`${peak} contributions, ${dateOf(peakDay).toLowerCase().replace(/\b[a-z]/, (m) => m.toUpperCase())}`} />
      </div>
    </AbsoluteFill>
  );
};
