import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from "remotion";
import year from "../data/github-2026.json";
import { F, H, W } from "../theme";

// GitHub, 2026, in two pages and GitHub's own colours.
// Page one: the total on top, and the year as a dial (one tick per day, a hand sweeping it).
// Page two: the cards (rank, growth per month, streak, active days, languages, weekday rhythm).
// Contributions, streak and days come from the GitHub API (src/data/github-2026.json).
// Rank and language shares are git-wrapped.com's, credited on screen.
export const GITHUB_YEAR_FRAMES = 440;

const G = { bg: "#0d1117", line: "#30363d", text: "#f0f6fc", mute: "#8b949e", empty: "#21262d", g1: "#0e4429", g2: "#006d32", g3: "#26a641", g4: "#39d353" };
const RANK = 0.5; // "Top 0.5%", git-wrapped.com
const LANGUAGES = [
  { name: "TypeScript", share: 49, color: "#3178c6" },
  { name: "HTML", share: 22, color: "#e34c26" },
  { name: "Rust", share: 21, color: "#dea584" },
  { name: "Shell", share: 4, color: "#89e051" },
  { name: "QML", share: 4, color: "#44a51c" },
];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const back = Easing.bezier(0.3, 1.5, 0.5, 1);
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const level = (c: number) => (c === 0 ? G.empty : c <= 4 ? G.g1 : c <= 20 ? G.g2 : c <= 80 ? G.g3 : G.g4);

// ---- the year, derived once from the daily counts
const counts: number[] = year.counts;
const DAYS = counts.length;
const dayDate = (day: number) => new Date(Date.UTC(2026, 0, 1 + day));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dateOf = (day: number) => `${String(dayDate(day).getUTCDate()).padStart(2, "0")} ${MONTHS[dayDate(day).getUTCMonth()]}`;
const cumulative = counts.reduce<number[]>((acc, c) => [...acc, (acc.at(-1) ?? 0) + c], []);
const TOTAL = cumulative[DAYS - 1];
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

const label: CSSProperties = { font: `700 15px/1 ${F.mono}`, letterSpacing: "0.12em", textTransform: "uppercase", color: G.mute };

// ---------------------------------------------------------------- page one
const CX = 1436;
const CY = 640;
const R_BASE = 204;
const R_TICK = 132;
const R_WEEK = 188;
const SWEEP = [20, 146] as const;
const angleOf = (day: number) => ((day / 365) * 360 - 90) * (Math.PI / 180);
const polar = (r: number, a: number): [number, number] => [CX + r * Math.cos(a), CY + r * Math.sin(a)];
const scaleLog = (v: number, max: number) => Math.log1p(v) / Math.log1p(max);

const Row = ({ at, no, item, value, hot }: { at: number; no: string; item: string; value: string; hot?: boolean }) => {
  const frame = useCurrentFrame();
  const rule = interpolate(frame, [at, at + 18], [0, 1], { ...clamp, easing: outExpo });
  const text = interpolate(frame, [at + 4, at + 20], [0, 1], { ...clamp, easing: outExpo });
  return (
    <div style={{ position: "relative", display: "grid", gridTemplateColumns: "84px 230px 1fr", alignItems: "center", height: 58, font: `500 22px/1 ${F.display}` }}>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, background: G.line, transformOrigin: "left", transform: `scaleX(${rule})` }} />
      <span style={{ opacity: text, display: "flex", alignItems: "center", gap: 12, font: `700 16px/1 ${F.mono}`, color: G.mute }}>
        <i style={{ width: 10, height: 10, borderRadius: 2, background: hot ? G.g4 : G.empty }} />
        {no}
      </span>
      <span style={{ opacity: text, fontWeight: 700, transform: `translateX(${(1 - text) * 14}px)` }}>{item}</span>
      <span style={{ opacity: text, color: G.mute, transform: `translateX(${(1 - text) * 14}px)` }}>{value}</span>
    </div>
  );
};

const PageYear = () => {
  const frame = useCurrentFrame();
  // the hand moves quickly through the quiet months and slows where the year gets busy
  const hand = interpolate(frame, [SWEEP[0], SWEEP[1]], [0, DAYS - 1], { ...clamp, easing: Easing.bezier(0.12, 0.62, 0.3, 1) });
  const total = frame < SWEEP[0] ? 0 : cumulative[Math.min(DAYS - 1, Math.round(hand))];
  const ring = interpolate(frame, [4, 34], [0, 1], { ...clamp, easing: outExpo });
  const arc = interpolate(frame, [SWEEP[1] - 4, SWEEP[1] + 22], [0, 1], { ...clamp, easing: outExpo });
  const a = angleOf(hand);
  const tip = polar(R_BASE + R_TICK + 30, a);
  const tail = polar(-(R_BASE - 100), a);
  const circle = (r: number, opacity: number) => {
    const length = 2 * Math.PI * r;
    return <circle cx={CX} cy={CY} r={r} fill="none" stroke={G.mute} strokeWidth={1.2} opacity={opacity} strokeDasharray={length} strokeDashoffset={length * (1 - ring)} transform={`rotate(-90 ${CX} ${CY})`} />;
  };
  const streakFrom = angleOf(DAYS - streak);
  const streakTo = streakFrom + (angleOf(DAYS - 1) - streakFrom) * arc;
  const [ax, ay] = polar(R_BASE + R_TICK + 12, streakFrom);
  const [bx, by] = polar(R_BASE + R_TICK + 12, streakTo);
  const numeralIn = interpolate(frame, [2, 30], [104, 0], { ...clamp, easing: outExpo });

  return (
    <AbsoluteFill>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        {circle(R_BASE - 6, 0.6)}
        {circle(R_WEEK - 92, 0.35)}
        {circle(58, 0.6)}
        {weeks.map((sum, w) => {
          const grow = interpolate(hand - (w * 7 + 6), [0, 6], [0, 1], { ...clamp, easing: outExpo });
          if (grow <= 0 || sum === 0) return null;
          const [x1, y1] = polar(R_WEEK, angleOf(w * 7 + 3));
          const [x2, y2] = polar(R_WEEK - (6 + 74 * scaleLog(sum, peakWeek)) * grow, angleOf(w * 7 + 3));
          return <line key={w} x1={x1} y1={y1} x2={x2} y2={y2} stroke={level(sum / 7)} strokeWidth={5} />;
        })}
        {counts.map((c, day) => {
          const grow = interpolate(hand - day, [0, 5], [0, 1], { ...clamp, easing: back });
          if (grow <= 0) return null;
          if (c === 0) {
            const [x, y] = polar(R_BASE + 3, angleOf(day));
            return <circle key={day} cx={x} cy={y} r={1.4} fill={G.line} />;
          }
          const [x1, y1] = polar(R_BASE, angleOf(day));
          const [x2, y2] = polar(R_BASE + (5 + (R_TICK - 5) * scaleLog(c, peak)) * grow, angleOf(day));
          return <line key={day} x1={x1} y1={y1} x2={x2} y2={y2} stroke={day === peakDay ? G.text : level(c)} strokeWidth={day === peakDay ? 3 : 2.2} />;
        })}
        {arc > 0 && <path d={`M ${ax} ${ay} A ${R_BASE + R_TICK + 12} ${R_BASE + R_TICK + 12} 0 0 1 ${bx} ${by}`} fill="none" stroke={G.g4} strokeWidth={3} />}
        <g opacity={interpolate(frame, [SWEEP[0] - 8, SWEEP[0]], [0, 1], clamp)}>
          <line x1={tail[0]} y1={tail[1]} x2={tip[0]} y2={tip[1]} stroke={G.text} strokeWidth={1.4} />
          <circle cx={tip[0]} cy={tip[1]} r={12} fill={G.g4} />
        </g>
        {[0, 90, 181, 273].map((day, i) => {
          const [x, y] = polar(R_BASE + R_TICK + 58, angleOf(day));
          const on = interpolate(frame, [10 + i * 4, 24 + i * 4], [0, 1], { ...clamp, easing: back });
          return (
            <g key={day} transform={`translate(${x} ${y}) scale(${on})`}>
              <rect x={-26} y={-15} width={52} height={30} rx={4} fill={G.empty} />
              <text x={0} y={5} textAnchor="middle" fill={G.text} fontFamily="Space Mono" fontWeight={700} fontSize={13} letterSpacing="0.08em">
                {MONTHS[i * 3].toUpperCase()}
              </text>
            </g>
          );
        })}
        <g transform={`translate(${CX} ${CY})`} opacity={ring}>
          <text x={0} y={6} textAnchor="middle" fill={G.text} fontFamily="Space Mono" fontWeight={700} fontSize={16} letterSpacing="0.08em">
            {dateOf(Math.round(hand)).toUpperCase()}
          </text>
        </g>
      </svg>

      {/* the number, on top */}
      <div style={{ position: "absolute", left: 56, top: 118, overflow: "hidden", paddingBottom: 30 }}>
        <div style={{ font: `900 352px/0.82 ${F.display}`, fontStretch: "112%", letterSpacing: "-0.045em", fontVariantNumeric: "tabular-nums", transform: `translateY(${numeralIn}%)` }}>{fmt(total)}</div>
      </div>
      <div style={{ position: "absolute", left: 64, top: 452, font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em", opacity: interpolate(frame, [14, 34], [0, 1], clamp) }}>
        contributions<span style={{ color: G.g4 }}>/</span> 2026
      </div>

      <div style={{ position: "absolute", left: 64, bottom: 60, width: 640 }}>
        <Row at={SWEEP[1] - 10} no="01" item="Active days" value={`${active} of ${DAYS}`} />
        <Row at={SWEEP[1]} no="02" item="Longest streak" value={`${streak} days, still running`} hot />
        <Row at={SWEEP[1] + 10} no="03" item="Busiest day" value={`${peak} contributions, ${dateOf(peakDay)}`} />
        <Row at={SWEEP[1] + 20} no="04" item="Best month" value={`${MONTHS[bestMonth]}, ${fmt(monthly[bestMonth])}`} />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- the break
const CELL = 60;
const COLS = W / CELL;
const ROWS = H / CELL;
const BREAK = { at: 200, lag: 0.34, grow: 7 };
const COVERED = BREAK.at + Math.ceil((COLS + ROWS) * BREAK.lag) + BREAK.grow; // every cell is on
const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A contribution graph the size of the frame fills in diagonally, then empties onto the next page. */
const Break = () => {
  const frame = useCurrentFrame();
  if (frame < BREAK.at || frame > COVERED + (COLS + ROWS) * BREAK.lag + BREAK.grow) return null;
  const cells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const delay = (c + r) * BREAK.lag;
      const on = interpolate(frame, [BREAK.at + delay, BREAK.at + delay + BREAK.grow], [0, 1], { ...clamp, easing: outExpo });
      const off = interpolate(frame, [COVERED + delay, COVERED + delay + BREAK.grow], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
      const size = on * (1 - off);
      if (size <= 0) continue;
      const tone = [G.g1, G.g2, G.g2, G.g3, G.g4][Math.floor(noise(r * COLS + c) * 5)];
      const full = on >= 1 && off <= 0;
      cells.push(<rect key={`${r}-${c}`} x={c * CELL + (CELL * (1 - size)) / 2} y={r * CELL + (CELL * (1 - size)) / 2} width={CELL * size + (full ? 0.6 : 0)} height={CELL * size + (full ? 0.6 : 0)} rx={full ? 0 : 8 * (1 - size) + 2} fill={tone} />);
    }
  }
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
      {cells}
    </svg>
  );
};

// ---------------------------------------------------------------- page two
const Card = ({ at, x, y, w, h, title, children }: { at: number; x: number; y: number; w: number; h: number; title: string; children: ReactNode }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 22], [0, 1], { ...clamp, easing: outExpo });
  return (
    <div style={{ position: "absolute", left: x, top: y + (1 - p) * 46, width: w, height: h, opacity: p, border: `1px solid ${G.line}`, borderRadius: 14, padding: 34, boxSizing: "border-box" }}>
      <div style={{ ...label, display: "flex", alignItems: "center", gap: 10 }}>
        <i style={{ width: 9, height: 9, borderRadius: 9, background: G.g4 }} />
        {title}
      </div>
      {children}
    </div>
  );
};
const big = (size: number): CSSProperties => ({ font: `900 ${size}px/0.86 ${F.display}`, fontStretch: "110%", letterSpacing: "-0.045em", fontVariantNumeric: "tabular-nums" });

const PageCards = () => {
  const frame = useCurrentFrame();
  const t = (from: number, to: number, easing = outExpo) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing });

  // rank: the field of developers collapses to the top half percent
  const percent = 100 * (RANK / 100) ** t(18, 70, Easing.out(Easing.quad));
  const lit = Math.max(1, Math.round((percent / 100) * 200));
  const growthNow = 1 + (growth - 1) * t(40, 86);
  const streakNow = Math.round(streak * t(26, 70));
  const activeNow = Math.round(active * t(32, 76));

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 64, right: 64, top: 44, display: "flex", justifyContent: "space-between", font: `400 18px/1 ${F.display}`, opacity: t(0, 16) }}>
        <b>Maria Martins &nbsp;/&nbsp; github.com/Imacx-maria</b>
        <span style={{ color: G.mute }}>GitHub, 2026</span>
      </div>

      <Card at={2} x={64} y={92} w={724} h={452} title="Universal rank">
        <div style={{ marginTop: 34, font: `700 54px/1 ${F.display}`, letterSpacing: "-0.03em" }}>Top</div>
        <div style={{ ...big(196), color: G.g4, marginTop: 4 }}>{percent >= 10 ? Math.round(percent) : percent.toFixed(1)}%</div>
        <div style={{ position: "absolute", left: 34, bottom: 34, display: "grid", gridTemplateColumns: "repeat(50, 10px)", gap: 3 }}>
          {Array.from({ length: 200 }, (_, i) => (
            <i key={i} style={{ width: 10, height: 10, borderRadius: 2, background: i < lit ? (lit === 1 ? G.text : G.g3) : G.empty }} />
          ))}
        </div>
        <div style={{ marginTop: 14, font: `400 21px/1.3 ${F.display}`, color: G.mute }}>of developers on GitHub. One in two hundred.</div>
      </Card>

      <Card at={8} x={808} y={92} w={1048} h={452} title="Contributions per month">
        <div style={{ position: "absolute", left: 34, top: 78 }}>
          <span style={{ ...big(120) }}>&times;{Math.round(growthNow)}</span>
          <div style={{ marginTop: 10, font: `400 19px/1.35 ${F.display}`, color: G.mute }}>
            {MONTHS[firstMonth]} {fmt(monthly[firstMonth])} to {MONTHS[bestMonth]} {fmt(monthly[bestMonth])}
          </div>
        </div>
        <div style={{ position: "absolute", left: 34, right: 34, bottom: 34, height: 330, display: "grid", gridTemplateColumns: "repeat(12, 1fr)", alignItems: "end", gap: 18 }}>
          {monthly.map((v, m) => {
            const grow = t(30 + m * 4, 62 + m * 4);
            const h = Math.max(3, (v / monthly[bestMonth]) * 268) * grow;
            const partial = m === lastMonth;
            return (
              <div key={m} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%", visibility: m > lastMonth ? "hidden" : "visible" }}>
                {v >= 400 && <div style={{ font: `700 17px/1 ${F.display}`, marginBottom: 8, opacity: grow }}>{fmt(v * grow)}</div>}
                <div style={{ width: "100%", height: h, borderRadius: 4, background: partial ? "transparent" : m === bestMonth ? G.g4 : level(v / 30), border: partial ? `1.5px dashed ${G.g3}` : "none", boxSizing: "border-box" }} />
                <div style={{ ...label, fontSize: 13, marginTop: 12, color: m === bestMonth ? G.text : G.mute }}>{MONTHS[m]}</div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card at={14} x={64} y={564} w={470} h={412} title="Longest streak">
        <div style={{ ...big(168), marginTop: 30 }}>{streakNow}</div>
        <div style={{ marginTop: 8, font: `400 21px/1.3 ${F.display}`, color: G.mute }}>
          days in a row, <span style={{ color: G.g4 }}>still running</span>
        </div>
        <div style={{ position: "absolute", left: 34, bottom: 34, display: "grid", gridTemplateColumns: "repeat(24, 13px)", gap: 3.5 }}>
          {Array.from({ length: streak }, (_, i) => (
            <i key={i} style={{ width: 13, height: 13, borderRadius: 3, background: i < streakNow ? level(counts[DAYS - streak + i]) : G.empty }} />
          ))}
        </div>
      </Card>

      <Card at={18} x={554} y={564} w={300} h={412} title="Active days">
        <div style={{ ...big(118), marginTop: 30 }}>{activeNow}</div>
        <div style={{ marginTop: 10, font: `400 21px/1.3 ${F.display}`, color: G.mute }}>of {DAYS} so far</div>
        <div style={{ position: "absolute", left: 34, right: 34, bottom: 38, height: 13, borderRadius: 3, background: G.empty }}>
          <div style={{ width: `${(activeNow / DAYS) * 100}%`, height: "100%", borderRadius: 3, background: G.g3 }} />
        </div>
      </Card>

      <Card at={22} x={874} y={564} w={560} h={412} title="Languages">
        <div style={{ display: "flex", gap: 4, marginTop: 34, height: 18 }}>
          {LANGUAGES.map((l, i) => (
            <div key={l.name} style={{ width: `${l.share * t(34 + i * 4, 70 + i * 4)}%`, background: l.color, borderRadius: 3 }} />
          ))}
        </div>
        <div style={{ marginTop: 26 }}>
          {LANGUAGES.map((l, i) => {
            const p = t(40 + i * 5, 60 + i * 5);
            return (
              <div key={l.name} style={{ display: "grid", gridTemplateColumns: "26px 1fr auto", alignItems: "center", height: 48, borderBottom: i < LANGUAGES.length - 1 ? `1px solid ${G.line}` : "none", font: `${i ? 500 : 700} ${i ? 22 : 26}px/1 ${F.display}`, opacity: p, transform: `translateX(${(1 - p) * 16}px)` }}>
                <i style={{ width: 11, height: 11, borderRadius: 11, background: l.color }} />
                <span>{l.name}</span>
                <span style={{ color: G.mute, fontVariantNumeric: "tabular-nums" }}>{l.share}%</span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card at={26} x={1454} y={564} w={402} h={412} title="Most active day">
        <div style={{ marginTop: 34, font: `900 50px/1 ${F.display}`, fontStretch: "110%", letterSpacing: "-0.04em" }}>{WEEKDAYS[bestWeekday]}</div>
        <div style={{ position: "absolute", left: 34, right: 34, bottom: 34, height: 210, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", alignItems: "end", gap: 12 }}>
          {[1, 2, 3, 4, 5, 6, 0].map((d, i) => (
            <div key={d} style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", height: "100%" }}>
              <div style={{ width: "100%", height: (weekday[d] / weekday[bestWeekday]) * 170 * t(40 + i * 3, 72 + i * 3), borderRadius: 4, background: d === bestWeekday ? G.g4 : G.g2 }} />
              <div style={{ ...label, fontSize: 13, marginTop: 10, color: d === bestWeekday ? G.text : G.mute }}>{WEEKDAYS[d][0]}</div>
            </div>
          ))}
        </div>
      </Card>

      <div style={{ position: "absolute", left: 64, right: 64, bottom: 40, display: "flex", justifyContent: "space-between", ...label, fontSize: 13, letterSpacing: "0.08em", opacity: t(40, 60) }}>
        <span>Contributions, streak and days: GitHub API, read {dateOf(DAYS - 1)} 2026</span>
        <span>Rank and languages: git-wrapped.com</span>
      </div>
    </AbsoluteFill>
  );
};

export const GithubYear = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: G.bg, color: G.text, fontFamily: F.display }}>
      {frame < COVERED ? (
        <>
          <div style={{ position: "absolute", left: 64, right: 64, top: 44, display: "flex", justifyContent: "space-between", font: `400 18px/1 ${F.display}`, opacity: interpolate(frame, [4, 22], [0, 1], clamp) }}>
            <b>Maria Martins &nbsp;/&nbsp; github.com/Imacx-maria</b>
            <span style={{ color: G.mute }}>GitHub, 2026</span>
          </div>
          <PageYear />
        </>
      ) : (
        <Sequence from={COVERED} layout="none">
          <PageCards />
        </Sequence>
      )}
      <Break />
    </AbsoluteFill>
  );
};
