// IMACX App V2 prototype pages: the jobs, values and people in assets/*-data.js are invented,
// but the client and brand names are real companies. The film shows invented names instead.
// The list of pairs [real, shown] is kept out of the repository (scripts/demo/local/, ignored):
// the real names are not ours to publish. Order matters there: longer names first.
import { localNames } from "./route.mjs";

const NAMES = localNames("appv2-names.json");

export default (url, body) => {
  if (!/-data.js|dashboard-metrics.js|.jsx/.test(url)) return body;
  for (const [from, to] of NAMES) body = body.split(from).join(to);
  return body;
};
