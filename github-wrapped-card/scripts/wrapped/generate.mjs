#!/usr/bin/env node
// Generates assets/wrapped.svg: a bento-style "year in GitHub" card.
//
//   node scripts/wrapped/generate.mjs                     fetch your stats from GitHub, then draw
//   node scripts/wrapped/generate.mjs --stats stats.json  draw from a saved stats file (no network)
//
// Environment: GITHUB_TOKEN (required to fetch), WRAPPED_USER (default: repo owner),
// WRAPPED_YEAR (default: this year; in January, last year), WRAPPED_OUT (default: assets/wrapped.svg).
// The way stats are counted follows git-wrapped-api (MIT): https://github.com/gabriel-pineda/git-wrapped-api

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

// ---------- Settings you may want to change ----------

// "Top x%" label, by contributions in the year. Approximate, like git-wrapped's own table.
const RANKS = [
  [2000, "Top 1%"],
  [1000, "Top 3%"],
  [600, "Top 5%"],
  [300, "Top 10%"],
  [100, "Top 25%"],
  [0, "Top 50%"],
];

// Power level: score = contributions + streak x 10 + stars x 5.
const POWER_LEVELS = [
  [1500, "Legend"],
  [700, "Ninja"],
  [300, "Hacker"],
  [100, "Coder"],
  [0, "Rookie"],
];

const C = {
  bg: "#0b0b0b",
  ink: "#f4f3ee",
  dim: "#cfcfca",
  faint: "#6b6b66",
  green: "#22a33f",
  mint: "#9de8a8",
  forest: "#006d32",
  lime: "#3fc463",
  deep: "#0e4429",
};
const LANG_COLORS = [C.green, C.mint, C.forest, C.lime, C.deep];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ---------- Fetch ----------

const QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    avatarUrl(size: 160)
    contributionsCollection(from: $from, to: $to) {
      commitContributionsByRepository(maxRepositories: 100) {
        contributions { totalCount }
        repository {
          languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
            totalSize
            edges { size node { name } }
          }
        }
      }
      contributionCalendar {
        weeks { contributionDays { contributionCount date weekday } }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, orderBy: {field: STARGAZERS, direction: DESC}) {
      nodes { stargazerCount primaryLanguage { name } }
    }
  }
}`;

async function fetchStats(login, year, token) {
  const yearEnd = new Date(`${year}-12-31T23:59:59Z`);
  const now = new Date();
  const to = now < yearEnd ? now : yearEnd;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      query: QUERY,
      variables: { login, from: `${year}-01-01T00:00:00Z`, to: to.toISOString() },
    }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) {
    throw new Error(`GitHub API: ${JSON.stringify(json.errors || json)}`);
  }
  const u = json.data.user;
  if (!u) throw new Error(`No GitHub user "${login}"`);

  const fromDay = `${year}-01-01`;
  const toDay = to.toISOString().slice(0, 10);
  const days = u.contributionsCollection.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .filter((d) => d.date >= fromDay && d.date <= toDay);

  const months = Array(12).fill(0);
  const weekdays = Array(7).fill(0);
  let streak = 0;
  let run = 0;
  for (const d of days) {
    months[Number(d.date.slice(5, 7)) - 1] += d.contributionCount;
    weekdays[d.weekday] += d.contributionCount;
    run = d.contributionCount > 0 ? run + 1 : 0;
    streak = Math.max(streak, run);
  }

  return {
    login: u.login,
    year,
    avatarUrl: u.avatarUrl,
    contributions: months.reduce((a, b) => a + b, 0),
    streak,
    months,
    bestMonth: months.indexOf(Math.max(...months)),
    bestDay: weekdays.indexOf(Math.max(...weekdays)),
    stars: u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0),
    languages: languageShares(u),
  };
}

// Top 5 languages with shares. Each repository you committed to this year adds its languages by
// share of code, weighted by the square root of your commits there (as git-wrapped-api does).
// Too few commits this year: falls back to the main language of your repositories.
function languageShares(u) {
  const byRepo = u.contributionsCollection.commitContributionsByRepository || [];
  const sizes = {};
  const yearCommits = byRepo.reduce((a, r) => a + (r.contributions?.totalCount || 0), 0);
  if (yearCommits >= 3) {
    for (const r of byRepo) {
      const total = r.repository?.languages?.totalSize || 0;
      const weight = Math.sqrt(r.contributions?.totalCount || 0);
      if (!total || !weight) continue;
      for (const e of r.repository.languages.edges) {
        sizes[e.node.name] = (sizes[e.node.name] || 0) + (e.size / total) * weight;
      }
    }
  }
  if (!Object.keys(sizes).length) {
    for (const r of u.repositories.nodes) {
      const name = r.primaryLanguage?.name;
      if (name) sizes[name] = (sizes[name] || 0) + 1;
    }
  }
  const top = Object.entries(sizes).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const sum = top.reduce((a, [, v]) => a + v, 0) || 1;
  const shares = top.map(([name, v]) => ({ name, pct: Math.round((v / sum) * 100) }));
  // Make the rounded shares add up to 100.
  if (shares.length) shares[0].pct += 100 - shares.reduce((a, s) => a + s.pct, 0);
  return shares;
}

async function avatarDataUri(url) {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const type = res.headers.get("content-type") || "image/png";
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

// ---------- Draw ----------

const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pick = (table, n) => table.find(([min]) => n >= min)[1];
const fmt = (n) => n.toLocaleString("en-US");
// Width of monospace text: JetBrains Mono advances 0.6 em per character.
const monoWidth = (s, size, spacing = 0) => s.length * (size * 0.6 + spacing);

async function font(file) {
  const buf = await readFile(join(HERE, "fonts", file));
  return buf.toString("base64");
}

export async function renderCard(s, avatar) {
  const [display, mono] = await Promise.all([
    font("archivo-black-latin-400-normal.woff2"),
    font("jetbrains-mono-latin-500-normal.woff2"),
  ]);
  const rank = pick(RANKS, s.contributions);
  const power = pick(POWER_LEVELS, s.contributions + s.streak * 10 + s.stars * 5);
  const W = 860;
  const H = 392;

  // Header
  const handle = `@${s.login}`;
  const pillX = 106 + monoWidth(handle, 13, 0.5) + 12;
  const pillW = monoWidth(rank, 11, 0.6) + 22;
  const avatarEl = avatar
    ? `<image href="${avatar}" x="24" y="22" width="64" height="64" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>`
    : `<text x="56" y="63" text-anchor="middle" class="d" font-size="24" fill="${C.bg}">${esc(s.login.replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase())}</text>`;

  // Monthly bars, best month in white
  const peak = Math.max(...s.months, 1);
  const bars = s.months.map((v, i) => {
    const h = Math.max(4, Math.round((v / peak) * 44));
    const best = i === s.bestMonth;
    return `<rect x="${44 + i * 21}" y="${258 - h}" width="16" height="${h}" rx="3" fill="${best ? C.ink : "#7fd18e"}"${best ? "" : ' opacity=".7"'}/>`;
  }).join("");

  // Language bar and legend (two rows)
  let x = 0;
  const segs = s.languages.map((l, i) => {
    const w = Math.round((l.pct / 100) * 508);
    const seg = `<rect x="${24 + x}" y="316" width="${w}" height="14" fill="${LANG_COLORS[i]}"/>`;
    x += w;
    return seg;
  }).join("");
  let lx = 24;
  let ly = 0;
  const legend = s.languages.map((l, i) => {
    const label = `${l.name} ${l.pct}%`;
    const w = 16 + monoWidth(label, 11, 0.3) + 18;
    if (lx + w > 540 && lx > 24) { lx = 24; ly += 20; }
    const item = `<rect x="${lx}" y="${344 + ly}" width="10" height="10" rx="2" fill="${LANG_COLORS[i]}"/><text x="${lx + 16}" y="${353 + ly}">${esc(label)}</text>`;
    lx += w;
    return item;
  }).join("");
  const topLang = s.languages[0]?.name || "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t">
<title id="t">${esc(s.login)}'s ${s.year} on GitHub: ${fmt(s.contributions)} contributions, ${s.streak}-day streak, best month ${MONTHS[s.bestMonth]}, ${s.stars} stars, power level ${power}</title>
<defs>
<style>
@font-face{font-family:WD;src:url(data:font/woff2;base64,${display}) format("woff2")}
@font-face{font-family:WM;src:url(data:font/woff2;base64,${mono}) format("woff2")}
.d{font-family:WD,'Arial Black',Impact,sans-serif}
.m{font-family:WM,ui-monospace,Menlo,Consolas,monospace;letter-spacing:.14em}
</style>
<clipPath id="av"><rect x="24" y="22" width="64" height="64" rx="14"/></clipPath>
<clipPath id="lb"><rect x="24" y="316" width="508" height="14" rx="7"/></clipPath>
</defs>
<rect width="${W}" height="${H}" rx="18" fill="${C.bg}"/>
<rect x="24" y="22" width="64" height="64" rx="14" fill="#e6e4df"/>
${avatarEl}
<text x="104" y="62" class="d" font-size="38" fill="${C.ink}">My ${s.year}</text>
<text x="106" y="83" class="m" font-size="13" fill="${C.dim}" style="letter-spacing:.04em">${esc(handle)}</text>
<rect x="${pillX}" y="68" width="${pillW}" height="20" rx="10" fill="${C.ink}"/>
<text x="${pillX + pillW / 2}" y="82" text-anchor="middle" class="m" font-size="11" fill="${C.bg}" style="letter-spacing:.06em">${esc(rank)}</text>

<rect x="24" y="104" width="300" height="166" rx="18" fill="${C.green}"/>
<text x="44" y="132" class="m" font-size="11" fill="#e8f7ea">CONTRIBUTIONS</text>
<text x="42" y="200" class="d" font-size="${fmt(s.contributions).length > 5 ? 50 : 60}" fill="${C.ink}">${fmt(s.contributions)}</text>
${bars}

<rect x="336" y="104" width="196" height="166" rx="18" fill="${C.mint}"/>
<text x="356" y="132" class="m" font-size="11" fill="${C.bg}">STREAK</text>
<text x="354" y="200" class="d" font-size="60" fill="${C.bg}">${s.streak}</text>
<text x="356" y="224" class="d" font-size="14" fill="${C.bg}">days in a row</text>
<g fill="${C.bg}">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${356 + i * 22}" y="238" width="18" height="18" rx="4"/>`).join("")}</g>

<rect x="544" y="104" width="292" height="78" rx="18" fill="${C.forest}"/>
<text x="564" y="130" class="m" font-size="11" fill="#d7f0dc">BEST MONTH</text>
<text x="564" y="166" class="d" font-size="28" fill="${C.ink}">${MONTHS[s.bestMonth]}</text>
<rect x="544" y="192" width="140" height="78" rx="18" fill="${C.lime}"/>
<text x="562" y="218" class="m" font-size="11" fill="${C.bg}">BEST DAY</text>
<text x="562" y="256" class="d" font-size="30" fill="${C.bg}">${DAYS[s.bestDay]}</text>
<rect x="696" y="192" width="140" height="78" rx="18" fill="${C.deep}"/>
<text x="714" y="218" class="m" font-size="11" fill="#d7f0dc">STARS</text>
<text x="714" y="256" class="d" font-size="${fmt(s.stars).length > 4 ? 20 : 30}" fill="${C.ink}">${fmt(s.stars)}</text>
<path d="M808 206 L811 216 L821 219 L811 222 L808 232 L805 222 L795 219 L805 216 Z" fill="#e6e4df"/>

<text x="24" y="304" class="m" font-size="11" fill="${C.dim}">LANGUAGES</text>
<text x="532" y="306" text-anchor="end" class="d" font-size="18" fill="${C.ink}">${esc(topLang)}</text>
<g clip-path="url(#lb)"><rect x="24" y="316" width="508" height="14" fill="${C.deep}"/>${segs}</g>
<g class="m" font-size="11" fill="#e6e4df" style="letter-spacing:.03em">${legend}</g>

<rect x="545" y="289" width="290" height="58" rx="18" fill="none" stroke="${C.ink}" stroke-width="2"/>
<text x="566" y="323" class="m" font-size="11" fill="${C.ink}">POWER LEVEL</text>
<text x="816" y="327" text-anchor="end" class="d" font-size="24" fill="${C.ink}">${power}</text>

<text x="836" y="${H - 20}" text-anchor="end" class="m" font-size="10" fill="${C.faint}" style="letter-spacing:.06em">github.com/${esc(s.login)} · ${s.year}</text>
</svg>
`;
}

// ---------- Main ----------

async function main() {
  const args = process.argv.slice(2);
  const statsFile = args.includes("--stats") ? args[args.indexOf("--stats") + 1] : null;
  const out = process.env.WRAPPED_OUT || "assets/wrapped.svg";

  let stats;
  if (statsFile) {
    stats = JSON.parse(await readFile(statsFile, "utf8"));
  } else {
    const token = process.env.GITHUB_TOKEN;
    if (!token) throw new Error("Set GITHUB_TOKEN to fetch stats, or pass --stats <file>");
    const login = process.env.WRAPPED_USER || (process.env.GITHUB_REPOSITORY || "").split("/")[0];
    if (!login) throw new Error("Set WRAPPED_USER to your GitHub username");
    const now = new Date();
    const year = Number(process.env.WRAPPED_YEAR) ||
      (now.getUTCMonth() === 0 ? now.getUTCFullYear() - 1 : now.getUTCFullYear());
    stats = await fetchStats(login, year, token);
  }

  const avatar = stats.avatarUrl ? await avatarDataUri(stats.avatarUrl) : null;
  const svg = await renderCard(stats, avatar);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, svg);
  const { avatarUrl, ...summary } = stats;
  console.log(`Wrote ${out}`, JSON.stringify(summary));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
