#!/usr/bin/env node
/**
 * Mesure ce que des corrections font vraiment gagner, avant / après.
 *
 *   node measure.mjs [--root <projet>] [--base HEAD] [--rounds 10] [--config .green/scenarios.json]
 *
 * « Avant » est une version git du projet (--base), « après » le dossier de travail actuel.
 * Les deux sont copiés et construits à part, puis leurs serveurs tournent en même temps et
 * reçoivent les mêmes demandes en alternance. Rien n'est modifié dans le projet, sauf .green/.
 *
 * scenarios.json :
 * {
 *   "build": "pnpm build",                    facultatif
 *   "start": "node dist/server/index.js",     doit écouter sur la variable PORT
 *   "ready": "/api/health",                   répond quand le serveur est prêt
 *   "requests": [{ "name": "Liste", "path": "/api/items" },
 *                { "name": "Reprise", "method": "POST", "path": "/api/x", "body": "REF-{{n}}", "count": 3 }],
 *   "pages": [{ "name": "Bilan", "path": "/", "click": ["Bilan"], "seconds": 8 },
 *             { "name": "Décor", "path": "/", "scene": "canvas", "seconds": 8 }]
 * }
 * {{n}} est remplacé par un numéro différent à chaque demande. Les demandes qui écrivent
 * (autres que GET) sont faites `count` fois par tour, autant de fois avant qu'après.
 * Les pages demandent Playwright dans le projet.
 * « scene » : page avec un décor animé (3D, canvas). On attend cet élément, puis que le décor
 * s'installe, et on mesure par seconde : énergie, puce graphique, images et triangles dessinés.
 */
import { execFileSync, execSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { cpus, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { compare, hasEnergy, idlePower, median, sleep, startMeter } from "./energy.mjs";
import { countDraws, GPU_ARGS, graphicsCard, graphicsTime, processes } from "./graphics.mjs";

const { values } = parseArgs({
  options: {
    root: { type: "string", default: "." },
    base: { type: "string", default: "HEAD" },
    rounds: { type: "string", default: "10" },
    config: { type: "string", default: ".green/scenarios.json" },
  },
});
const root = resolve(values.root);
const rounds = Number(values.rounds);
const configFile = resolve(root, values.config);
if (!existsSync(configFile)) {
  console.error(`Scénarios introuvables : ${configFile} (format décrit en tête de ce script)`);
  process.exit(2);
}
const config = {
  requests: [],
  pages: [],
  ready: "/",
  ...JSON.parse(readFileSync(configFile, "utf8")),
};

const BURST_MS = 1000;
const CONNECTIONS = 4;
/** Serveur et client sur des cœurs séparés, toujours les mêmes, pour qu'ils ne se gênent pas. */
const CORES =
  cpus().length >= 8 && existsSync("/usr/bin/taskset") ? { server: "0-3", client: "4-7" } : null;

/**
 * Seuils mémoire fixes (glibc). Sinon ils s'ajustent selon les premières libérations du programme :
 * un simple index créé au démarrage faisait « gagner » 16 % à toutes les réponses compressées.
 */
const MALLOC = { MALLOC_MMAP_THRESHOLD_: "67108864", MALLOC_TRIM_THRESHOLD_: "134217728" };

const git = (...args) =>
  execFileSync("git", ["-C", root, ...args], { maxBuffer: 512 * 1024 * 1024 });
const temp = mkdtempSync(join(tmpdir(), "green-mesure-"));
const servers = [];

function stop(server) {
  try {
    process.kill(-server.pid, "SIGKILL");
  } catch {
    // déjà arrêté
  }
}
function cleanup() {
  servers.forEach(stop);
  rmSync(temp, { recursive: true, force: true });
}
process.on("exit", cleanup);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(130));

/** Copie une version du projet, avec les dépendances déjà installées, et la construit. */
function prepare(name) {
  const dir = join(temp, name);
  mkdirSync(dir);
  if (name === "avant") {
    // `git archive` lancé dans un sous-dossier ne prend que ce sous-dossier
    execFileSync("tar", ["-x", "-C", dir], { input: git("archive", values.base) });
  } else {
    const files = git("ls-files", "-z", "--cached", "--others", "--exclude-standard").toString();
    for (const f of files.split("\0").filter(Boolean))
      if (existsSync(join(root, f))) cpSync(join(root, f), join(dir, f), { recursive: true });
  }
  const modules = join(root, "node_modules");
  if (existsSync(modules) && !existsSync(join(dir, "node_modules")))
    symlinkSync(modules, join(dir, "node_modules"));
  if (config.build) {
    try {
      execSync(config.build, { cwd: dir, stdio: "pipe" });
    } catch (e) {
      throw new Error(
        `La version « ${name} » ne se construit pas :\n${e.stdout}${e.stderr}`.slice(0, 2000),
      );
    }
  }
  return dir;
}

function freePort() {
  return new Promise((done) => {
    const s = createServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => done(port));
    });
  });
}

const agent = new http.Agent({ keepAlive: true, maxSockets: CONNECTIONS });
/** Une demande HTTP ; renvoie le code, la taille reçue et, si demandé, une empreinte du contenu. */
function send(server, r, hash = false) {
  const { port } = server;
  // chaque serveur a son compteur : avant et après reçoivent exactement la même suite
  server.sent = (server.sent ?? 0) + 1;
  const n = String(server.sent);
  return new Promise((done, fail) => {
    const text = typeof r.body === "object" ? JSON.stringify(r.body) : r.body;
    const headers = {
      "accept-encoding": "gzip",
      ...(typeof r.body === "object" && { "content-type": "application/json" }),
      ...r.headers,
    };
    const path = r.path.replaceAll("{{n}}", n);
    const options = { host: "127.0.0.1", port, path, method: r.method ?? "GET", headers, agent };
    const req = http.request(options, (res) => {
      const digest = hash ? createHash("sha1") : undefined;
      let bytes = 0;
      res.on("data", (d) => {
        bytes += d.length;
        digest?.update(d);
      });
      res.on("end", () => done({ status: res.statusCode, bytes, hash: digest?.digest("hex") }));
      res.on("error", fail);
    });
    // connexion gardée ouverte que le serveur vient de fermer : la demande n'est pas partie
    req.on("error", (e) =>
      req.reusedSocket && e.code === "ECONNRESET"
        ? send(server, r, hash).then(done, fail)
        : fail(e),
    );
    req.end(text?.replaceAll("{{n}}", n));
  });
}

/** Démarre un serveur neuf : chaque scénario a le sien, pour ne pas hériter de l'état du précédent. */
async function launch(name, dir) {
  const port = await freePort();
  const command = CORES ? `taskset -c ${CORES.server} ${config.start}` : config.start;
  let log = "";
  const child = spawn("/bin/sh", ["-c", command], {
    cwd: dir,
    detached: true, // son propre groupe : on compte et on arrête aussi ses enfants
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...MALLOC, ...process.env, NODE_ENV: "production", PORT: String(port) },
  });
  child.stdout.on("data", (d) => (log = (log + d).slice(-2000)));
  child.stderr.on("data", (d) => (log = (log + d).slice(-2000)));
  const server = { name, port, pid: child.pid };
  const probe = { port };
  servers.push(server);
  for (let i = 0; i < 150; i++) {
    if (child.exitCode !== null) break;
    const ok = await send(probe, { path: config.ready }).catch(() => null);
    if (ok && ok.status < 500) return server;
    await sleep(200);
  }
  throw new Error(`Le serveur « ${name} » ne démarre pas :\n${log}`);
}

/** Temps processeur (ms) et mémoire (Mo) du serveur et de ses enfants, lus dans /proc. */
function usage(server) {
  let ticks = 0;
  let pages = 0;
  for (const pid of readdirSync("/proc").filter((d) => /^\d+$/.test(d))) {
    try {
      const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
      const f = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
      if (Number(f[2]) !== server.pid) continue; // f[2] : groupe de processus
      ticks += Number(f[11]) + Number(f[12]);
      pages += Number(f[21]);
    } catch {
      // processus terminé entre-temps
    }
  }
  return { cpu: ticks * 10, memory: (pages * 4096) / 1e6 };
}

/** Une rafale sur un serveur : autant de demandes que possible en une seconde, ou `count` demandes. */
async function burst(server, r, idle) {
  const writes = (r.method ?? "GET") !== "GET";
  let left = writes || r.count ? (r.count ?? 5) : Number.POSITIVE_INFINITY;
  let done = 0;
  let bytes = 0;
  const cpu0 = usage(server).cpu;
  const read = startMeter();
  const t0 = performance.now();
  const times = [];
  const worker = async () => {
    while (left-- > 0 && (left !== Number.POSITIVE_INFINITY || performance.now() - t0 < BURST_MS)) {
      const t = performance.now();
      bytes += (await send(server, r)).bytes;
      times.push(performance.now() - t);
      done++;
    }
  };
  await Promise.all(Array.from({ length: writes ? 1 : CONNECTIONS }, worker));
  const { ms, uj } = read();
  return {
    energy: uj === null ? null : (uj - idle * ms) / 1000 / done, // mJ par demande
    cpu: (usage(server).cpu - cpu0) / done, // ms par demande
    latency: median(times),
    bytes: bytes / done,
  };
}

/** Joue un scénario en alternance (avant, après, après, avant…) et compare. */
async function alternate(before, after, play, keys) {
  const all = { avant: [], apres: [] };
  await play(before);
  await play(after); // échauffement, jeté
  for (let i = 0; i < rounds; i++) {
    const order = i % 2 ? [after, before] : [before, after];
    for (const s of order) all[s.name].push(await play(s));
  }
  return Object.fromEntries(
    keys
      .filter((k) => all.avant[0][k] !== null)
      .map((k) => [
        k,
        compare(
          all.avant.map((m) => m[k]),
          all.apres.map((m) => m[k]),
        ),
      ]),
  );
}

async function browserFor(pages) {
  if (!pages.length) return null;
  for (const from of [root, dirname(new URL(import.meta.url).pathname)]) {
    const require = createRequire(join(from, "x.js"));
    for (const name of ["playwright", "@playwright/test"]) {
      try {
        return await require(name).chromium.launch({
          args: pages.some((p) => p.scene) ? GPU_ARGS : [],
        });
      } catch (e) {
        if (e.code !== "MODULE_NOT_FOUND") throw e;
      }
    }
  }
  console.error("⚠ Pages non mesurées : Playwright n'est pas installé dans le projet.");
  return null;
}

/** Ouvre la page, clique, laisse vivre la page quelques secondes, et relève ce qu'elle a coûté. */
async function visit(browser, server, p) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  await cdp.send("Network.enable");
  let requests = 0;
  let bytes = 0;
  cdp.on("Network.requestWillBeSent", () => requests++);
  cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
  const cpu0 = usage(server).cpu;
  await page.goto(`http://127.0.0.1:${server.port}${p.path}`, { waitUntil: "load" });
  for (const label of p.click ?? []) await page.getByText(label, { exact: true }).first().click();
  await sleep((p.seconds ?? 5) * 1000);
  const { metrics } = await cdp.send("Performance.getMetrics");
  const metric = (name) => metrics.find((m) => m.name === name)?.value ?? 0;
  await context.close();
  return {
    requests,
    bytes: bytes / 1000,
    browser: metric("TaskDuration") * 1000,
    server: usage(server).cpu - cpu0,
  };
}

/** Temps laissé au décor pour finir de se charger et d'apparaître. */
const SETTLE_MS = 4000;

/** Ce que coûte chaque seconde d'un décor animé, une fois installé. */
async function watch(browser, server, p, idle) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 810 } });
  try {
    const page = await context.newPage();
    await page.addInitScript(countDraws);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    await page.goto(`http://127.0.0.1:${server.port}${p.path}`, { waitUntil: "load" });
    await page.locator(p.scene).first().waitFor({ state: "attached" });
    for (const label of p.click ?? []) await page.getByText(label, { exact: true }).first().click();
    await sleep(SETTLE_MS);
    const pids = await processes(browser);
    const layouts = async () =>
      (await cdp.send("Performance.getMetrics")).metrics.find((m) => m.name === "LayoutCount")
        .value;
    const look = async () => ({
      ...(await page.evaluate(() => window.__draws)),
      layouts: await layouts(),
      gpu: graphicsTime(pids.map((x) => x.id)),
      cpu: pids.reduce((sum, x) => sum + x.cpuTime, 0),
    });
    const start = await look();
    const read = startMeter();
    await sleep((p.seconds ?? 8) * 1000);
    const { ms, uj } = read();
    const cpuEnd = (await processes(browser)).reduce((sum, x) => sum + x.cpuTime, 0);
    const end = await look();
    const frames = end.frames - start.frames;
    return {
      power: uj === null ? null : (uj - idle * ms) / ms / 1000, // W
      gpu: start.gpu === null ? null : ((end.gpu - start.gpu) / ms) * 1000, // ms par seconde
      chrome: ((cpuEnd - start.cpu) * 1e6) / ms, // ms par seconde
      frames: (frames * 1000) / ms,
      triangles: frames ? (end.triangles - start.triangles) / frames : 0,
      calls: frames ? (end.calls - start.calls) / frames : 0,
      layouts: ((end.layouts - start.layouts) * 1000) / ms,
      pixels: end.pixels,
    };
  } finally {
    await context.close();
  }
}

const LABELS = {
  power: ["Puissance (processeur et puce intégrée)", "W"],
  gpu: ["Puce graphique occupée, par seconde", "ms"],
  chrome: ["Processeur du navigateur, par seconde", "ms"],
  frames: ["Images dessinées par seconde", ""],
  triangles: ["Triangles par image", ""],
  calls: ["Ordres de dessin par image", ""],
  layouts: ["Mises en page par seconde", ""],
  pixels: ["Pixels du décor", ""],
  energy: ["Énergie", "mJ"],
  cpu: ["Processeur du serveur", "ms"],
  latency: ["Attente", "ms"],
  bytes: ["Données reçues", "octets"],
  requests: ["Requêtes", ""],
  browser: ["Travail du navigateur", "ms"],
  server: ["Processeur du serveur", "ms"],
};
const number = (x) =>
  x.toLocaleString("fr-FR", {
    maximumFractionDigits: Math.abs(x) >= 100 ? 0 : Math.abs(x) >= 1 ? 1 : 3,
  });
/** Une décimale près de 0 et de 100 %, pour ne pas écrire « 100 % de moins » quand il reste quelque chose. */
const percent = (x) => {
  const p = x * 100;
  const digits = Math.abs(p) < 1 || (p > 99 && p < 100) ? 1 : 0;
  return `${p.toLocaleString("fr-FR", { maximumFractionDigits: digits })} %`;
};

const SCENE_KEYS = ["power", "gpu", "chrome", "frames", "triangles", "calls", "layouts", "pixels"];

function table(results, keys) {
  const rows = results.flatMap((r) => [
    ...keys
      .filter((k) => r.metrics[k])
      .map((k, i) => {
        const m = r.metrics[k];
        const [label, unit] =
          k === "bytes" && r.kind === "page" ? ["Données reçues", "ko"] : LABELS[k];
        const result =
          m.verdict === "gain" || m.verdict === "perte"
            ? `**${percent(Math.abs(m.gain))} ${m.gain > 0 ? "de moins" : "de plus"}** [${percent(m.low)} ; ${percent(m.high)}]`
            : m.verdict;
        return `| ${i ? "" : r.name} | ${label} | ${number(m.before)} ${unit} | ${number(m.after)} ${unit} | ${result} |`;
      }),
    `| | Mémoire du serveur à la fin | ${number(r.memory.before)} Mo | ${number(r.memory.after)} Mo | un seul relevé |`,
  ]);
  return `| Scénario | Mesure | Avant | Après | Résultat |\n| --- | --- | --- | --- | --- |\n${rows.join("\n")}\n`;
}

async function main() {
  if (CORES)
    execFileSync("taskset", ["-cp", CORES.client, String(process.pid)], { stdio: "ignore" });
  const commit = git("rev-parse", "--short", values.base).toString().trim();
  console.error(`Construction de « avant » (${commit}) et de « après » (dossier de travail)…`);
  const dirs = { avant: prepare("avant"), apres: prepare("apres") };
  const idle = await idlePower();
  if (!hasEnergy)
    console.error("⚠ Compteurs d'énergie illisibles : mesure en temps processeur seulement.");

  const warnings = [];
  const results = [];
  /** Deux serveurs neufs, le temps d'un scénario. */
  const scenario = async (kind, name, play) => {
    console.error(`  ${name}…`);
    const before = await launch("avant", dirs.avant);
    const after = await launch("apres", dirs.apres);
    const metrics = await play(before, after);
    const memory = { before: usage(before).memory, after: usage(after).memory };
    stop(before);
    stop(after);
    results.push({ kind, name, metrics, memory });
  };

  for (const r of config.requests)
    await scenario("request", r.name, async (before, after) => {
      const [a, b] = [await send(before, r, true), await send(after, r, true)];
      if (a.status >= 400 || b.status >= 400)
        warnings.push(`« ${r.name} » répond en erreur (avant ${a.status}, après ${b.status}).`);
      else if (a.hash !== b.hash)
        warnings.push(`« ${r.name} » ne renvoie plus la même réponse : vérifier que c'est voulu.`);
      return alternate(before, after, (s) => burst(s, r, idle), [
        "energy",
        "cpu",
        "latency",
        "bytes",
      ]);
    });

  const browser = await browserFor(config.pages);
  let card = "";
  if (browser) {
    if (config.pages.some((p) => p.scene)) {
      card = await graphicsCard(browser);
      if (/swiftshader|llvmpipe|^$/i.test(card))
        warnings.push(
          `Pas de puce graphique dans ce navigateur (${card || "WebGL absent"}) : le décor est dessiné par le processeur, les chiffres des décors ne valent rien.`,
        );
    }
    for (const p of config.pages.filter((p) => p.scene))
      await scenario("scene", p.name, (before, after) =>
        alternate(before, after, (s) => watch(browser, s, p, idle), SCENE_KEYS),
      );
    for (const p of config.pages.filter((p) => !p.scene))
      await scenario("page", p.name, (before, after) =>
        alternate(before, after, (s) => visit(browser, s, p), [
          "requests",
          "bytes",
          "browser",
          "server",
        ]),
      );
    await browser.close();
  }

  const requests = results.filter((r) => r.kind === "request");
  const pages = results.filter((r) => r.kind === "page");
  const scenes = results.filter((r) => r.kind === "scene");
  const report = [
    "# Mesure avant / après\n",
    `Avant : ${commit}. Après : dossier de travail. ${cpus()[0].model}, Node ${process.version}, ${new Date().toLocaleString("fr-FR")}.\n`,
    `${rounds} tours alternés après un tour d'échauffement ; médianes ; entre crochets, l'intervalle à 95 % du gain. ${
      hasEnergy
        ? `Énergie de tout le processeur, client de test compris, repos soustrait (${number(idle / 1000)} W).`
        : "Compteurs d'énergie illisibles sur cette machine."
    } « Non significatif » : l'écart peut venir du hasard.\n`,
    ...warnings.map((w) => `> ⚠ ${w}\n`),
    requests.length
      ? `## Par demande au serveur\n\n${table(requests, ["energy", "cpu", "latency", "bytes"])}`
      : "",
    pages.length
      ? `## Par visite de page\n\n${table(pages, ["requests", "bytes", "browser", "server"])}`
      : "",
    scenes.length
      ? `## Par seconde de décor animé\n\nPuce graphique : ${card}. Si « Pixels du décor » change, le décor s'est adapté à la vitesse de la machine : les deux versions ne dessinent pas la même image.\n\n${table(scenes, SCENE_KEYS)}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
  const out = join(root, ".green");
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, ".gitignore"), "*\n");
  writeFileSync(join(out, "mesure.md"), report);
  const raw = { commit, rounds, idle, card, warnings, results };
  writeFileSync(join(out, "mesure.json"), `${JSON.stringify(raw, null, 2)}\n`);
  console.log(report);
}

try {
  await main();
  process.exit(0);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
