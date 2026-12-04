import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from "remotion";
import year from "../data/github-2026.json";
import { F, H, W } from "../theme";

// GitHub, 2026, as four Swiss pages in GitHub's own colours. Everything sits on one
// 12-column grid; each page has one dominant element and the rest is left empty on purpose.
//   01 the total, and the year as a dial      03 growth per month
//   02 the rank                               04 the year in four figures
// Contributions, streak and days come from the GitHub API (src/data/github-2026.json).
// Rank and language shares are git-wrapped.com's, credited on screen.
const G = { bg: "#0d1117", line: "#30363d", text: "#f0f6fc", mute: "#8b949e", empty: "#21262d", g1: "#0e4429", g2: "#006d32", g3: "#26a641", g4: "#39d353" };
const RANK = 0.5; // "Top 0.5%", git-wrapped.com
const LANGUAGES = [
  { name: "TypeScript", share: 49, color: "#3178c6" },
  { name: "HTML", share: 22, color: "#e34c26" },
  { name: "Rust", share: 21, color: "#dea584" },
  { name: "Shell", share: 4, color: "#89e051" },
  { name: "QML", share: 4, color: "#44a51c" },
];

// ---- the grid
const M = 64;
const GUT = 24;
const COL = (W - 2 * M - 11 * GUT) / 12;
const col = (i: number) => M + i * (COL + GUT);
const span = (n: number) => n * COL + (n - 1) * GUT;

// ---- timing: where each page starts, in frames
const P = { year: 0, rank: 212, growth: 296, four: 392 };
export const GITHUB_YEAR_FRAMES = 516;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const back = Easing.bezier(0.3, 1.5, 0.5, 1);
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const level = (c: number) => (c === 0 ? G.empty : c <= 4 ? G.g1 : c <= 20 ? G.g2 : c <= 80 ? G.g3 : G.g4);

// ---- the year, derived once from the daily counts
const counts: number[] = year.counts;
const DAYS = counts.length;
const dayDate = (day: number) => new Date(Date.UTC(2026, 0, 1 + day));
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const mon = (m: number) => MONTHS[m].slice(0, 3);
const dateOf = (day: number) => `${String(dayDate(day).getUTCDate()).padStart(2, "0")} ${mon(dayDate(day).getUTCMonth())}`;
const cumulative = counts.reduce<number[]>((acc, c) => [...acc, (acc.at(-1) ?? 0) + c], []);
const peak = Math.max(...counts);
const peakDay = counts.indexOf(peak);
const active = counts.filter((c) => c > 0).length;
let streak = 0;
for (let i = DAYS - 1; i >= 0 && counts[i] > 0; i--) streak++;
const weeks = Array.from({ length: Math.ceil(DAYS / 7) }, (_, w) => counts.slice(w * 7, w * 7 + 7).reduce((a, b) => a + b, 0));
const peakWeek = Math.max(...weeks);
const monthly = MONTHS.map((_, m) => counts.reduce((sum, c, day) => sum + (dayDate(day).getUTCMonth() === m ? c : 0), 0));
const bestMonth = monthly.indexOf(Math.max(...monthly));
const firstMonth = monthly.findIndex((v) => v > 0);
const growth = monthly[bestMonth] / monthly[firstMonth];
const weekday = WEEKDAYS.map((_, d) => counts.reduce((sum, c, day) => sum + (dayDate(day).getUTCDay() === d ? c : 0), 0));
const bestWeekday = weekday.indexOf(Math.max(...weekday));
const lastMonth = dayDate(DAYS - 1).getUTCMonth();
const lastDate = dayDate(DAYS - 1).getUTCDate();

// ---- shared type
const small: CSSProperties = { font: `400 21px/1.3 ${F.display}`, color: G.mute };
const head: CSSProperties = { font: `700 21px/1 ${F.display}` };
const fig = (size: number): CSSProperties => ({ font: `900 ${size}px/0.82 ${F.display}`, fontStretch: "112%", letterSpacing: "-0.045em", fontVariantNumeric: "tabular-nums" });
const at = (x: number, y: number, w?: number): CSSProperties => ({ position: "absolute", left: x, top: y, width: w });

const useT = () => {
  const frame = useCurrentFrame();
  return (from: number, to: number, easing = outExpo) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing });
};

/** A line of type rising out of its own baseline. */
const Rise = ({ from, children, style }: { from: number; children: ReactNode; style?: CSSProperties }) => {
  const t = useT();
  return (
    <div style={{ overflow: "hidden", paddingBottom: "0.1em", marginBottom: "-0.1em", ...style }}>
      <div style={{ transform: `translateY(${(1 - t(from, from + 26)) * 106}%)` }}>{children}</div>
    </div>
  );
};

/** The running head: who, what, and which page. */
const Header = ({ page }: { page: number }) => {
  const t = useT();
  return (
    <>
      <div style={{ ...at(col(0), 38, span(12)), display: "grid", gridTemplateColumns: "repeat(4, 1fr)", columnGap: GUT, font: `400 19px/1 ${F.display}`, opacity: page === 1 ? t(2, 20) : 1 }}>
        <b>Maria Martins</b>
        <span style={{ color: G.mute }}>github.com/Imacx-maria</span>
        <span style={{ color: G.mute }}>GitHub, 2026</span>
        <span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
          <b>0{page}</b> <span style={{ color: G.mute }}>/ 04</span>
        </span>
      </div>
      <div style={{ ...at(col(0), 76, span(12)), height: 1, background: G.line, transformOrigin: "left", transform: `scaleX(${page === 1 ? t(0, 30) : 1})` }} />
    </>
  );
};

const Page = ({ page, children }: { page: number; children: ReactNode }) => (
  <AbsoluteFill style={{ background: G.bg }}>
    <Header page={page} />
    {children}
  </AbsoluteFill>
);

// ---------------------------------------------------------------- 01: the year
// The dial sits low and right and runs off the frame; the busy end of the year is the part that stays in view.
const CX = 1560;
const CY = 800;
const R_BASE = 280;
const R_TICK = 180;
const R_WEEK = 262;
const SWEEP = [16, 122] as const;
const angleOf = (day: number) => ((day / 365) * 360 - 90) * (Math.PI / 180);
const polar = (r: number, a: number): [number, number] => [CX + r * Math.cos(a), CY + r * Math.sin(a)];
const scaleLog = (v: number, max: number) => Math.log1p(v) / Math.log1p(max);

const SheetRow = ({ from, item, value, hot }: { from: number; item: string; value: string; hot?: boolean }) => {
  const t = useT();
  const text = t(from + 4, from + 22);
  return (
    <div style={{ position: "relative", display: "grid", gridTemplateColumns: `${span(2) + GUT}px 1fr`, alignItems: "center", height: 56, font: `400 23px/1 ${F.display}` }}>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, background: G.line, transformOrigin: "left", transform: `scaleX(${t(from, from + 20)})` }} />
      <b style={{ opacity: text, transform: `translateX(${(1 - text) * 14}px)` }}>{item}</b>
      <span style={{ opacity: text, color: hot ? G.g4 : G.mute, transform: `translateX(${(1 - text) * 14}px)` }}>{value}</span>
    </div>
  );
};

const PageYear = () => {
  const frame = useCurrentFrame();
  const t = useT();
  // the hand moves quickly through the quiet months and slows where the year gets busy
  const hand = interpolate(frame, [SWEEP[0], SWEEP[1]], [0, DAYS - 1], { ...clamp, easing: Easing.bezier(0.12, 0.62, 0.3, 1) });
  const total = frame < SWEEP[0] ? 0 : cumulative[Math.min(DAYS - 1, Math.round(hand))];
  const ring = t(4, 34);
  const arc = t(SWEEP[1] - 4, SWEEP[1] + 22);
  const a = angleOf(hand);
  const tip = polar(R_BASE + R_TICK + 30, a);
  const circle = (r: number, opacity: number) => {
    const length = 2 * Math.PI * r;
    return <circle cx={CX} cy={CY} r={r} fill="none" stroke={G.mute} strokeWidth={1.2} opacity={opacity} strokeDasharray={length} strokeDashoffset={length * (1 - ring)} transform={`rotate(-90 ${CX} ${CY})`} />;
  };
  const arcR = R_BASE + R_TICK + 12;
  const streakFrom = angleOf(DAYS - streak);
  const [ax, ay] = polar(arcR, streakFrom);
  const [bx, by] = polar(arcR, streakFrom + (angleOf(DAYS - 1) - streakFrom) * arc);

  return (
    <Page page={1}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        {/* the axis the sheet and the dial share */}
        <line x1={col(0)} y1={CY} x2={col(0) + (CX - col(0)) * t(6, 40)} y2={CY} stroke={G.line} strokeWidth={1} />
        {circle(R_BASE - 6, 0.6)}
        {circle(R_WEEK - 104, 0.35)}
        {circle(70, 0.6)}
        {weeks.map((sum, w) => {
          const grow = interpolate(hand - (w * 7 + 6), [0, 6], [0, 1], { ...clamp, easing: outExpo });
          if (grow <= 0 || sum === 0) return null;
          const [x1, y1] = polar(R_WEEK, angleOf(w * 7 + 3));
          const [x2, y2] = polar(R_WEEK - (8 + 84 * scaleLog(sum, peakWeek)) * grow, angleOf(w * 7 + 3));
          return <line key={w} x1={x1} y1={y1} x2={x2} y2={y2} stroke={level(sum / 7)} strokeWidth={6.5} />;
        })}
        {counts.map((c, day) => {
          const grow = interpolate(hand - day, [0, 5], [0, 1], { ...clamp, easing: back });
          if (grow <= 0) return null;
          if (c === 0) {
            const [x, y] = polar(R_BASE + 4, angleOf(day));
            return <circle key={day} cx={x} cy={y} r={1.6} fill={G.line} />;
          }
          const [x1, y1] = polar(R_BASE, angleOf(day));
          const [x2, y2] = polar(R_BASE + (6 + (R_TICK - 6) * scaleLog(c, peak)) * grow, angleOf(day));
          return <line key={day} x1={x1} y1={y1} x2={x2} y2={y2} stroke={day === peakDay ? G.text : level(c)} strokeWidth={day === peakDay ? 3.4 : 2.8} />;
        })}
        {arc > 0 && <path d={`M ${ax} ${ay} A ${arcR} ${arcR} 0 0 1 ${bx} ${by}`} fill="none" stroke={G.g4} strokeWidth={3} />}
        <g opacity={t(SWEEP[0] - 8, SWEEP[0])}>
          <line x1={CX} y1={CY} x2={tip[0]} y2={tip[1]} stroke={G.text} strokeWidth={1.4} />
          <circle cx={tip[0]} cy={tip[1]} r={12} fill={G.g4} />
          <circle cx={CX} cy={CY} r={5} fill={G.text} />
        </g>
        <text x={CX + 22} y={CY - 18} fill={G.text} fontFamily="Archivo" fontWeight={700} fontSize={22} opacity={ring}>
          {dateOf(Math.round(hand))}
        </text>
      </svg>

      {/* the number, on top */}
      <Rise from={2} style={at(col(0) - 10, 118)}>
        <div style={fig(372)}>{fmt(total)}</div>
      </Rise>
      <div style={{ ...at(col(0), 452), font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em", opacity: t(14, 34) }}>
        contributions<span style={{ color: G.g4 }}>/</span> 2026
      </div>

      <div style={at(col(0), CY, span(5))}>
        <SheetRow from={SWEEP[1] - 12} item="Active days" value={`${active} of ${DAYS}`} />
        <SheetRow from={SWEEP[1] - 4} item="Longest streak" value={`${streak} days, still running`} hot />
        <SheetRow from={SWEEP[1] + 4} item="Busiest day" value={`${peak} on ${dateOf(peakDay)}`} />
        <SheetRow from={SWEEP[1] + 12} item="Best month" value={`${MONTHS[bestMonth]}, ${fmt(monthly[bestMonth])}`} />
      </div>
    </Page>
  );
};

// ---------------------------------------------------------------- 02: the rank
const PageRank = () => {
  const t = useT();
  // the field of developers collapses to the top half percent
  const percent = 100 * (RANK / 100) ** t(12, 58, Easing.out(Easing.quad));
  const lit = Math.max(1, Math.round((percent / 100) * 200));
  const CELLW = 22;
  return (
    <Page page={2}>
      <div style={{ ...at(col(0), 132), ...head, opacity: t(4, 20) }}>Universal rank</div>
      <Rise from={4} style={at(col(0), 196)}>
        <div style={{ font: `700 104px/1 ${F.display}`, letterSpacing: "-0.04em" }}>Top</div>
      </Rise>
      <Rise from={8} style={at(col(0) - 12, 304)}>
        <div style={{ ...fig(440), color: G.g4 }}>{percent >= 10 ? Math.round(percent) : percent.toFixed(1)}%</div>
      </Rise>
      <div style={{ ...at(col(0), 730, span(6)), font: `400 34px/1.25 ${F.display}`, color: G.mute, opacity: t(40, 62) }}>
        of developers on GitHub.
        <br />
        <span style={{ color: G.text }}>One in two hundred.</span>
      </div>
      {/* two hundred developers; one stays lit */}
      <div style={{ position: "absolute", right: M, top: 132, display: "grid", gridTemplateColumns: `repeat(10, ${CELLW}px)`, gap: 6, opacity: t(2, 18) }}>
        {Array.from({ length: 200 }, (_, i) => (
          <i key={i} style={{ width: CELLW, height: CELLW, borderRadius: 3, background: i < lit ? (lit === 1 ? G.text : G.g3) : G.empty }} />
        ))}
      </div>
      <div style={{ ...at(col(0), 1004), ...small, fontSize: 18, opacity: t(40, 62) }}>Rank: git-wrapped.com</div>
    </Page>
  );
};

// ---------------------------------------------------------------- 03: growth
const BASELINE = 952;
const PageGrowth = () => {
  const t = useT();
  const now = 1 + (growth - 1) * t(22, 70);
  return (
    <Page page={3}>
      <div style={{ ...at(col(0), 132), ...head, opacity: t(4, 20) }}>Contributions per month</div>
      <Rise from={4} style={at(col(0) - 8, 190)}>
        <div style={fig(300)}>&times;{Math.round(now)}</div>
      </Rise>
      <div style={{ ...at(col(0), 464, span(6)), font: `400 34px/1.25 ${F.display}`, color: G.mute, opacity: t(30, 52) }}>
        From {fmt(monthly[firstMonth])} in {MONTHS[firstMonth]}
        <br />
        <span style={{ color: G.text }}>
          to {fmt(monthly[bestMonth])} in {MONTHS[bestMonth]}.
        </span>
      </div>
      {/* one bar per grid column */}
      <div style={{ ...at(col(0), BASELINE, span(12)), height: 1, background: G.line, transformOrigin: "left", transform: `scaleX(${t(2, 34)})` }} />
      {monthly.map((v, m) => {
        if (m > lastMonth) return null;
        const grow = t(16 + m * 3, 52 + m * 3);
        const h = Math.max(4, (v / monthly[bestMonth]) * 600) * grow;
        const partial = m === lastMonth;
        return (
          <div key={m}>
            <div style={{ position: "absolute", left: col(m), top: BASELINE - h, width: COL, height: h, background: partial ? "transparent" : m === bestMonth ? G.g4 : level(v / 30), border: partial ? `1.5px dashed ${G.g3}` : "none", boxSizing: "border-box" }} />
            <div style={{ position: "absolute", left: col(m), top: BASELINE - h - 38, width: COL, font: `${v >= 400 ? 700 : 400} ${v >= 400 ? 26 : 20}px/1 ${F.display}`, color: v >= 400 ? G.text : G.mute, fontVariantNumeric: "tabular-nums", opacity: grow }}>
              {fmt(v * grow)}
            </div>
            <div style={{ position: "absolute", left: col(m), top: BASELINE + 18, width: COL, font: `${m === bestMonth ? 700 : 400} 20px/1 ${F.display}`, color: m === bestMonth ? G.text : G.mute, opacity: t(6 + m * 2, 24 + m * 2) }}>
              {mon(m)}
              {partial ? `, ${lastDate} days` : ""}
            </div>
          </div>
        );
      })}
    </Page>
  );
};

// ---------------------------------------------------------------- 04: four figures
const Figure = ({ i, title, children, note, graphic }: { i: number; title: string; children: ReactNode; note: ReactNode; graphic: ReactNode }) => {
  const t = useT();
  const from = 10 + i * 6;
  return (
    <div style={{ ...at(col(i * 3), 470, span(3)), height: 530 }}>
      <div style={{ height: 1, background: G.line, transformOrigin: "left", transform: `scaleX(${t(from, from + 26)})` }} />
      <div style={{ ...head, marginTop: 20, opacity: t(from + 4, from + 22) }}>{title}</div>
      <Rise from={from + 4} style={{ position: "absolute", left: -4, right: 0, top: 72, height: 150, display: "flex", alignItems: "flex-end" }}>
        {children}
      </Rise>
      <div style={{ position: "absolute", top: 244, ...small, opacity: t(from + 14, from + 34) }}>{note}</div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, opacity: t(from + 14, from + 30) }}>{graphic}</div>
    </div>
  );
};

const PageFour = () => {
  const t = useT();
  const streakNow = Math.round(streak * t(18, 62));
  const activeNow = Math.round(active * t(24, 68));
  const word: CSSProperties = { font: `800 62px/1 ${F.display}`, fontStretch: "106%", letterSpacing: "-0.04em", paddingBottom: 14 };
  return (
    <Page page={4}>
      <div style={{ ...at(col(0) - 4, 128), font: `700 124px/0.94 ${F.display}`, letterSpacing: "-0.045em" }}>
        <Rise from={2}>
          One year<span style={{ color: G.g4 }}>/</span>
        </Rise>
        <Rise from={7}>of building</Rise>
      </div>

      <Figure
        i={0}
        title="Longest streak"
        note={
          <>
            days in a row, <span style={{ color: G.g4 }}>still running</span>
          </>
        }
        graphic={
          <div style={{ display: "grid", gridTemplateColumns: "repeat(16, 17px)", gap: 5 }}>
            {Array.from({ length: streak }, (_, k) => (
              <i key={k} style={{ width: 17, height: 17, borderRadius: 3, background: k < streakNow ? level(counts[DAYS - streak + k]) : G.empty }} />
            ))}
          </div>
        }
      >
        <div style={fig(176)}>{streakNow}</div>
      </Figure>

      <Figure
        i={1}
        title="Active days"
        note={`of ${DAYS} so far this year`}
        graphic={
          <div style={{ height: 17, background: G.empty, borderRadius: 3 }}>
            <div style={{ width: `${(activeNow / DAYS) * 100}%`, height: "100%", background: G.g3, borderRadius: 3 }} />
          </div>
        }
      >
        <div style={fig(176)}>{activeNow}</div>
      </Figure>

      <Figure
        i={2}
        title="Languages"
        note={`${LANGUAGES[0].share}% of the code`}
        graphic={
          <>
            <div style={{ display: "flex", gap: 4, height: 17, marginBottom: 18 }}>
              {LANGUAGES.map((l, k) => (
                <div key={l.name} style={{ width: `${l.share * t(30 + k * 4, 64 + k * 4)}%`, background: l.color, borderRadius: 3 }} />
              ))}
            </div>
            {LANGUAGES.slice(1).map((l) => (
              <div key={l.name} style={{ display: "grid", gridTemplateColumns: "24px 1fr auto", alignItems: "center", height: 38, borderTop: `1px solid ${G.line}`, font: `400 21px/1 ${F.display}` }}>
                <i style={{ width: 10, height: 10, borderRadius: 10, background: l.color }} />
                <span>{l.name}</span>
                <span style={{ color: G.mute, fontVariantNumeric: "tabular-nums" }}>{l.share}%</span>
              </div>
            ))}
          </>
        }
      >
        <div style={word}>{LANGUAGES[0].name}</div>
      </Figure>

      <Figure
        i={3}
        title="Most active day"
        note="of the week"
        graphic={
          <div style={{ height: 190, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", alignItems: "end", gap: 10 }}>
            {[1, 2, 3, 4, 5, 6, 0].map((d, k) => (
              <div key={d} style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", height: "100%" }}>
                <div style={{ height: (weekday[d] / weekday[bestWeekday]) * 152 * t(30 + k * 3, 64 + k * 3), background: d === bestWeekday ? G.g4 : G.g2 }} />
                <div style={{ marginTop: 10, font: `${d === bestWeekday ? 700 : 400} 18px/1 ${F.display}`, color: d === bestWeekday ? G.text : G.mute }}>{WEEKDAYS[d][0]}</div>
              </div>
            ))}
          </div>
        }
      >
        <div style={word}>{WEEKDAYS[bestWeekday]}</div>
      </Figure>

      <div style={{ ...at(col(0), 1028, span(12)), display: "flex", justifyContent: "space-between", ...small, fontSize: 17, opacity: t(40, 60) }}>
        <span>Contributions, streak and days: GitHub API, read {dateOf(DAYS - 1)} 2026</span>
        <span>Languages: git-wrapped.com</span>
      </div>
    </Page>
  );
};

// ---------------------------------------------------------------- between pages
const CELL = 60;
const COLS = W / CELL;
const ROWS = H / CELL;
const BREAK = { lag: 0.34, grow: 7 };
const BREAK_AT = P.rank - Math.ceil((COLS + ROWS) * BREAK.lag) - BREAK.grow; // so the frame is fully covered when the rank page starts
const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A contribution graph the size of the frame fills in diagonally, then empties onto the next page. */
const CellBreak = () => {
  const frame = useCurrentFrame();
  if (frame < BREAK_AT || frame > P.rank + (COLS + ROWS) * BREAK.lag + BREAK.grow) return null;
  const cells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const delay = (c + r) * BREAK.lag;
      const on = interpolate(frame, [BREAK_AT + delay, BREAK_AT + delay + BREAK.grow], [0, 1], { ...clamp, easing: outExpo });
      const off = interpolate(frame, [P.rank + delay, P.rank + delay + BREAK.grow], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
      const size = on * (1 - off);
      if (size <= 0) continue;
      const full = on >= 1 && off <= 0;
      const tone = [G.g1, G.g2, G.g2, G.g3, G.g4][Math.floor(noise(r * COLS + c) * 5)];
      const s = CELL * size + (full ? 0.6 : 0);
      cells.push(<rect key={`${r}-${c}`} x={c * CELL + (CELL * (1 - size)) / 2} y={r * CELL + (CELL * (1 - size)) / 2} width={s} height={s} rx={full ? 0 : 8 * (1 - size) + 2} fill={tone} />);
    }
  }
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
      {cells}
    </svg>
  );
};

const WIPE = 14;
/** The outgoing page leaves column by column, from the left, each column emptying upward. */
const columnWipe = (frame: number, start: number): string => {
  const points = ["0px 0px", `${W}px 0px`];
  for (let i = 11; i >= 0; i--) {
    const p = interpolate(frame, [start + i * 0.45, start + i * 0.45 + 8], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
    const bottom = H * (1 - p);
    points.push(`${((i + 1) * W) / 12}px ${bottom}px`, `${(i * W) / 12}px ${bottom}px`);
  }
  return `polygon(${points.join(", ")})`;
};

export const GithubYear = () => {
  const frame = useCurrentFrame();
  const pages: { from: number; to: number; body: ReactNode; wipe: boolean }[] = [
    { from: P.year, to: P.rank, body: <PageYear />, wipe: false },
    { from: P.rank, to: P.growth, body: <PageRank />, wipe: true },
    { from: P.growth, to: P.four, body: <PageGrowth />, wipe: true },
    { from: P.four, to: GITHUB_YEAR_FRAMES, body: <PageFour />, wipe: false },
  ];
  return (
    <AbsoluteFill style={{ background: G.bg, color: G.text, fontFamily: F.display }}>
      {/* later pages are drawn first, so an outgoing page sits on top of the one it uncovers */}
      {[...pages].reverse().map((page) => {
        const until = page.to + (page.wipe ? WIPE : 0);
        if (frame < page.from || frame >= until) return null;
        return (
          <AbsoluteFill key={page.from} style={{ clipPath: page.wipe && frame >= page.to ? columnWipe(frame, page.to) : undefined }}>
            <Sequence from={page.from} layout="none">
              {page.body}
            </Sequence>
          </AbsoluteFill>
        );
      })}
      <CellBreak />
    </AbsoluteFill>
  );
};
