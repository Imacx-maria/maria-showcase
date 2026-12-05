// The scheme of Email Ops (Fig. 05 of the page), drawn twice from one description: wide for a desk,
// narrow for a phone. site-system.mjs writes both drawings into site/index.html and the page shows
// the one that fits. A part's data-id is what the page's script lights; an edge's data-edge is the
// path the red square travels. The two figures typed here are checked against the page's own.

export const schemeFacts = { "mail-day": "118", rules: "33" };

const PARTS = {
  mailbox: { meta: ["In · Gmail"], name: "Mailbox", sub: [`${schemeFacts["mail-day"]} messages a day,`, "in and out"] },
  appv2: { meta: ["1.4 · Supabase"], name: "App V2", sub: ["the job's state"] },
  read: { meta: ["01"], name: "Read", sub: ["every unread, one by one"] },
  rebuild: { meta: ["02"], name: "Rebuild", sub: ["the whole case first"] },
  propose: { meta: ["03"], name: "Propose", sub: ["a numbered list"] },
  ticket: { meta: ["04"], name: "Ticket", words: ["Ledger", "Act", "Readback"] },
  maria: { meta: ["Person"], name: "Maria", sub: ["decides, by number"] },
  grok: { meta: ["Front door · a plan"], name: "Grok Bot", sub: ["chief of staff"], plan: true },
  quote: { meta: ["1.2"], name: "Quote engine", sub: ["prices the job"] },
  desk: { meta: ["1.3"], name: "Desk", sub: ["the task and its quote"] },
};
const UNREAD = 14;
const SQUARES = 40;
const RULES = `${schemeFacts.rules} rules, each learned on a yes`;

// boxes are [x, y, width, height]; edges are corners, the arrowhead on the last; labels are
// [edge, x, y, anchor, text, "ink"?]; text gives the baselines inside a box.
const WIDE = {
  key: "wide",
  size: [1200, 676],
  text: { pad: 16, meta: 26, name: 56, sub: (h) => (h < 100 ? 76 : 80), line: 18 },
  frame: [290, 170, 500, 350],
  notes: [[306, 198, "1.1 · Email Ops · the only writer", "ink"], [430, 506, `${RULES} · Stop wins`]],
  boxes: {
    mailbox: [40, 220, 180, 256], appv2: [560, 24, 220, 100],
    read: [310, 220, 200, 104], rebuild: [570, 220, 200, 104], propose: [570, 372, 200, 104], ticket: [310, 372, 200, 104],
    maria: [880, 220, 200, 104], grok: [880, 372, 200, 104], quote: [310, 576, 200, 88], desk: [570, 576, 200, 88],
  },
  squares: { at: [56, 350], cols: 8, pitch: 18, size: 10 },
  words: [326, 390, 428],
  edges: {
    in: [[220, 272], [310, 272]], "read-rebuild": [[510, 272], [570, 272]], app: [[670, 124], [670, 220]],
    "rebuild-propose": [[670, 324], [670, 372]], "propose-grok": [[770, 404], [880, 404]], "grok-maria": [[950, 372], [950, 324]],
    "maria-grok": [[1010, 324], [1010, 372]], "grok-propose": [[880, 444], [770, 444]], "propose-ticket": [[570, 424], [510, 424]],
    "ticket-mail": [[310, 424], [220, 424]], "ticket-quote": [[410, 476], [410, 576]], "quote-desk": [[510, 620], [570, 620]],
  },
  labels: [
    ["in", 265, 260, "middle", "Unread"], ["app", 684, 156, "start", "Reads"],
    ["propose-grok", 825, 394, "middle", "The list"], ["grok-propose", 825, 464, "middle", "Answer"],
    ["maria-grok", 1024, 352, "start", "1 ok · 3 no · rest ok"],
    ["ticket-mail", 40, 500, "start", "Label · archive · unsent draft"], ["ticket-mail", 40, 518, "start", "It never sends", "ink"],
    ["ticket-quote", 424, 552, "start", "A brief, then it watches"],
  ],
};

// The same round turned a quarter: the mailbox and App V2 above Email Ops, the quote engine and
// Desk under its left column, Grok Bot and Maria under its right. Long lines break in two.
const NARROW = {
  key: "narrow",
  size: [344, 788],
  inset: 1,
  text: { pad: 12, meta: 21, name: 44, sub: () => 62, line: 16 },
  lines: { read: { sub: ["every unread,", "one by one"] }, grok: { meta: ["Front door", "a plan"] } },
  frame: [20, 216, 324, 290],
  notes: [[30, 234, "1.1 · Email Ops", "ink"], [30, 248, "the only writer", "ink"], [54, 478, RULES], [54, 492, "Stop wins"]],
  boxes: {
    mailbox: [0, 0, 174, 158], appv2: [198, 0, 136, 76],
    read: [30, 260, 144, 92], rebuild: [198, 260, 136, 92], propose: [198, 380, 136, 76], ticket: [30, 380, 144, 76],
    quote: [30, 566, 144, 76], grok: [198, 566, 136, 90], desk: [30, 670, 144, 76], maria: [198, 712, 136, 76],
  },
  squares: { at: [12, 94], cols: 10, pitch: 14, size: 9 },
  words: [42, 88, 114],
  edges: {
    in: [[150, 158], [150, 260]], "read-rebuild": [[174, 306], [198, 306]], app: [[300, 76], [300, 260]],
    "rebuild-propose": [[266, 352], [266, 380]], "propose-grok": [[264, 456], [264, 566]], "grok-maria": [[212, 656], [212, 712]],
    "maria-grok": [[322, 712], [322, 656]], "grok-propose": [[322, 566], [322, 456]], "propose-ticket": [[198, 418], [174, 418]],
    "ticket-mail": [[30, 418], [10, 418], [10, 158]], "ticket-quote": [[42, 456], [42, 566]], "quote-desk": [[102, 642], [102, 670]],
  },
  labels: [
    ["in", 158, 192, "start", "Unread"], ["app", 308, 172, "start", "Reads"],
    ["propose-grok", 256, 548, "end", "The list"], ["grok-propose", 293, 548, "middle", "Answer"],
    ["maria-grok", 312, 680, "end", "1 ok · 3 no"], ["maria-grok", 312, 694, "end", "rest ok"],
    ["ticket-mail", 24, 176, "start", "Label · archive"], ["ticket-mail", 24, 190, "start", "unsent draft"], ["ticket-mail", 24, 204, "start", "It never sends", "ink"],
    ["ticket-quote", 50, 528, "start", "A brief, then it watches"],
  ],
};

const DESCRIPTION = "Mail goes from the mailbox into Email Ops, which reads it, rebuilds the case with the job's state from App V2, and proposes a numbered list. The list reaches Maria through Grok Bot, the planned front door. Her answer comes back by number. Each approved action becomes a ticket applied to the mailbox, and a quote request is handed to the quote engine, which publishes to Desk.";

const esc = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const text = (cls, x, y, value, more = "") => `<text class="${cls}" x="${x}" y="${y}"${more}>${esc(value)}</text>`;

function part(id, layout) {
  const { meta, name, sub = [], words, plan } = { ...PARTS[id], ...layout.lines?.[id] };
  const [x, y, w, h] = layout.boxes[id];
  const t = layout.text;
  const left = x + t.pad;
  const drop = (meta.length - 1) * 14; // a second line of meta pushes the name and what follows down
  const out = [`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`];
  meta.forEach((line, i) => out.push(text(plan ? "sc-meta sc-meta--plan" : "sc-meta", left, y + t.meta + i * 14, line)));
  out.push(text("sc-name", left, y + t.name + drop, name));
  sub.forEach((line, i) => out.push(text("sc-sub", left, y + t.sub(h) + drop + i * t.line, line)));
  words?.forEach((word, i) => out.push(text("sc-word", layout.words[i], y + t.sub(h), word, ` style="--w:${i}"`)));
  const node = `<g class="sc-node${plan ? " sc-node--plan" : ""}" data-id="${id}">${out.join("")}</g>`;
  if (id !== "mailbox") return node;
  const { at, cols, pitch, size } = layout.squares;
  const squares = Array.from({ length: SQUARES }, (_, i) => `<rect class="sc-sq${i < UNREAD ? " sc-sq--unread" : ""}" style="--i:${i}" x="${at[0] + (i % cols) * pitch}" y="${at[1] + Math.floor(i / cols) * pitch}" width="${size}" height="${size}"/>`);
  return `${node}\n<g data-id="mailbox">${squares.join("")}</g>`;
}

function edge(id, points) {
  const [[px, py], [x, y]] = points.slice(-2);
  const dx = Math.sign(x - px), dy = Math.sign(y - py);
  const head = dx ? `M${x - 7 * dx},${y - 5} L${x},${y} L${x - 7 * dx},${y + 5}` : `M${x - 5},${y - 7 * dy} L${x},${y} L${x + 5},${y - 7 * dy}`;
  return `<g class="sc-edge" data-id="${id}"><path data-edge="${id}" d="M${points.map((p) => p.join(",")).join(" L")}"/><path d="${head}"/></g>`;
}

function drawing(layout) {
  const [fx, fy, fw, fh] = layout.frame;
  const [w, h] = layout.size;
  const inset = layout.inset ?? 0; // room for the strokes of boxes that sit on the drawing's edge
  const id = `scheme-${layout.key}`;
  return [
    `<svg class="scheme__svg scheme__svg--${layout.key}" viewBox="${-inset} ${-inset} ${w + 2 * inset} ${h + 2 * inset}" role="img" aria-labelledby="${id}-t ${id}-d">`,
    `<title id="${id}-t">One round of Email Ops</title>`,
    `<desc id="${id}-d">${DESCRIPTION}</desc>`,
    `<rect class="sc-frame" x="${fx}" y="${fy}" width="${fw}" height="${fh}"/>`,
    ...layout.notes.map(([x, y, value, ink]) => text(ink ? "sc-note sc-note--ink" : "sc-note", x, y, value)),
    ...Object.keys(layout.boxes).map((key) => part(key, layout)),
    ...Object.entries(layout.edges).map(([key, points]) => edge(key, points)),
    ...layout.labels.map(([key, x, y, anchor, value, ink]) => text(ink ? "sc-lbl sc-lbl--ink" : "sc-lbl", x, y, value, ` data-id="${key}" text-anchor="${anchor}"`)),
    `<rect class="sc-token" x="-5" y="-5" width="10" height="10" visibility="hidden"/>`,
    `</svg>`,
  ].join("\n");
}

export const scheme = [drawing(WIDE), drawing(NARROW)].join("\n");
