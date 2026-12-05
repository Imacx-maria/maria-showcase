import { localNames } from "./route.mjs";

// IMACX Desk standalone UI: its fixtures (ui/assets/desk-data.js) are modelled on the real job
// list, with real companies, brands, campaign names and people. For the film every company,
// brand, campaign, person, email and phone number is replaced by an invented one before the
// page runs. Dates, states and numbers of jobs keep their shape, so the screens look the same.
// The pairs [real company, shown company] are kept out of the repository (scripts/demo/local/).
const COMPANIES = Object.fromEntries(localNames("desk-names.json"));
const BRANDS = ["NUTRIVA", "MODA NOVA", "MAISON CLAIR", "FRUTA", "TOPOS PASTA", "SOL BRONZE", "TOURO", "COLINA", "CASAL VERDE", "LEITE", "TEJOBANK", "ALTO", "FARMA", "CITRA", "AROMA"];
const FIRST = ["Sofia", "Tiago", "Ines", "Rui", "Carla", "Nuno", "Marta", "Pedro", "Ana", "Bruno", "Rita", "Hugo", "Joana", "Luis", "Vera", "Andre", "Sara", "Paulo", "Diana", "Miguel"];
const LAST = ["Matos", "Faria", "Nogueira", "Pinto", "Lopes", "Brito", "Teixeira", "Ramos", "Cunha", "Vaz", "Moura", "Simoes", "Leal", "Barros", "Neves", "Paiva", "Rego"];
const JOBS = [
  "TOPO DE GONDOLA 4 MODELOS FSC", "EXPOSITOR DE BALCAO VERAO", "ILHA PROMOCIONAL CARTAO 2 FACES", "DECORACAO LINEAR IOGURTES",
  "MONTRA SAZONAL OUTONO", "STOPPER PVC IMPRESSAO UV", "DISPLAY DE CHAO REBOARD EXTENSIVEL", "CARTAZ A1 PLASTIFICADO BRILHO",
  "VINIL IMPRESSO LAMINADO", "REGUAS DE PRECO ACRILICO", "TESTEIRA ILUMINADA LED", "KIT PONTO DE VENDA 12 LOJAS",
  "GLORIFICADOR GARRAFA PREMIUM", "FORRAS DE PALETE 2 CORES", "PORTA-FOLHETOS A5 ACRILICO", "SINALETICA INTERIOR LOJA",
  "CUBOS EXPOSITORES K-LINE", "BANDEIROLAS DE PRATELEIRA", "MATERIAIS DE DECORACAO BACK TO SCHOOL", "CAIXA DE OFERTA NATAL",
];
const PLACES = ["LISBOA", "PORTO", "BRAGA", "FARO", "COIMBRA", "SINTRA", "AVEIRO", "SETUBAL"];

const assign = (pool) => {
  const seen = new Map();
  return (key, make = (i) => pool[i % pool.length]) => {
    if (!seen.has(key)) seen.set(key, make(seen.size));
    return seen.get(key);
  };
};
const slug = (s) => s.replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "");

export default (url, body) => {
  if (!/desk-data\.js/.test(url)) return body;
  const person = assign(FIRST);
  const personName = (real) => person(real, (i) => `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + 3) % LAST.length]}`);
  const brand = assign(BRANDS);
  const company = (real) => COMPANIES[real] ?? real;

  // the job list
  let row = 0;
  body = body.replace(
    /T\((\d+), '([^']*)', (\d), '([a-z]+)', '([^']*)', '([^']*)', '([^']*)', '((?:[^'\\]|\\.)*)', ((?:'[^']*', ){5})(true|false), (true|false), (true|false), '((?:[^'\\]|\\.)*)'\)/g,
    (_all, id, ini, prio, status, contacto, empresa, marca, _titulo, mid, a, b, c) => {
      const i = row++;
      const emp = company(empresa);
      const mk = !marca || marca === "GENERICA" ? marca : brand(marca);
      const job = `${JOBS[(i * 3) % JOBS.length]} - ${PLACES[i % PLACES.length]}`;
      const path = `Z:\\\\2026\\\\${emp}\\\\${mk || "GENERICA"}\\\\${slug(job).slice(0, 22)}`;
      return `T(${id}, '${ini}', ${prio}, '${status}', '${personName(contacto)}', '${emp}', '${mk}', '${job}', ${mid}${a}, ${b}, ${c}, '${path}')`;
    },
  );
  // the people
  const companyOfPhc = new Map([...body.matchAll(/\{ phc: '(\d+)', nome: '([^']*)' \}/g)].map((m) => [m[1], company(m[2])]));
  let n = 0;
  body = body.replace(/C\((\d+), '(\d+)', '([^']*)', '[^']*', '[^']*'\)/g, (_all, id, phc, nome) => {
    const name = personName(nome);
    const domain = (companyOfPhc.get(phc) ?? "demo").toLowerCase().replace(/[^a-z]+/g, "");
    const email = `${name.toLowerCase().replace(" ", ".")}@${domain}.demo`;
    n += 1;
    return `C(${id}, '${phc}', '${name}', '${email}', '910 000 ${String(100 + n)}')`;
  });
  // the companies, wherever they are named in the fixtures
  for (const [real, demo] of Object.entries(COMPANIES)) body = body.split(`'${real}'`).join(`'${demo}'`);
  return body;
};
