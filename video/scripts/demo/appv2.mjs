// IMACX App V2 prototype pages: the jobs, values and people in assets/*-data.js are invented,
// but the clients, their brands, the carriers and the suppliers are real companies. The film
// shows invented names instead (towns, machines and materials keep their names).
// The list of pairs [real, shown] is kept out of the repository (scripts/demo/local/, ignored):
// the real names are not ours to publish. Order matters there: longer names first.
import { localNames } from "./route.mjs";

const NAMES = localNames("appv2-names.json");

// An email address carries its company in the domain, written as one lower-case word, which the
// pairs do not match as they are written. Every address outside the factory's own domain moves,
// whole and whatever its case, to a .demo domain: the invented company's where the pairs know
// one of its labels, "cliente" where they do not.
const word = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const DOMAINS = new Map(NAMES.map(([from, to]) => [word(from), word(to)]));
const ADDRESS = /([A-Za-z0-9._%+-]+)@((?:[a-z0-9-]+\.)+[a-z0-9-]{2,})/gi;
const OWN = "imacx.pt";
const FILE = /\.(png|jpe?g|webp|svg|gif)$/i; // "icon@2x.png" is a picture's name, not an address
// only the pages' own data and interface scripts, by the end of their file name
const OURS = /(-data\.js|-export\.js|dashboard-metrics\.js|\.jsx)$/;
const invented = (host) => host.split(".").map((label) => DOMAINS.get(word(label))).find(Boolean) ?? "cliente";

export default (url, body) => {
  if (!OURS.test(url.split(/[?#]/)[0])) return body;
  for (const [from, to] of NAMES) body = body.split(from).join(to);
  return body.replace(ADDRESS, (all, who, host) => (host.toLowerCase() === OWN || FILE.test(all) ? all : `${who}@${invented(host.toLowerCase())}.demo`));
};
