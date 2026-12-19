// Builds every image used by the profile README.
//   node scripts/build.mjs [path/to/orbit-banner]
// The banner comes from orbit-banner (https://github.com/rahmonovme/orbit-banner);
// the terminal and the cards are drawn here as plain, script-free animated SVG.
import { writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const OUT = new URL("../assets/", import.meta.url);
mkdirSync(new URL("cards/", OUT), { recursive: true });
const save = (name, svg) => writeFileSync(new URL(name, OUT), svg);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const C = { bg: "#07070a", panel: "#0d0d12", line: "#1f1f27", fg: "#eceae4", soft: "#b6b5ba", muted: "#7f7e85", accent: "#f2c7a5" };
const MONO = `ui-monospace,SFMono-Regular,'JetBrains Mono',Menlo,Consolas,monospace`;
const SANS = `'Segoe UI',Inter,'Helvetica Neue',Arial,sans-serif`;


// ── 1. banner ────────────────────────────────────────────────────────────────
const obPath = resolve(process.argv[2] || "../orbit-banner", "src/index.js");
const { render } = await import(pathToFileURL(obPath).href);
save("banner.svg", render({
  title: "Ismoil Rahmonov",
  subtitle: "full-stack developer & CS student",
  eyebrow: "— PORTFOLIO · HANGZHOU, CHINA",
  meta: "VPN INFRA · TELEGRAM BOTS · WEB & MOBILE · ESP32",
  theme: "night", shape: "orbit", particles: 260, seed: 7,
}));

// ── 2. terminal that types itself ───────────────────────────────────────────
const term = [
  ["whoami", "Ismoil Rahmonov — full-stack developer"],
  ["cat ./now.txt", "Running Trassa VPN · studying CS at HDU, Hangzhou"],
  ["ls ./skills", "servers/  bots/  web/  android/  esp32/  design/"],
  ["echo $LANGUAGES", "uz · tg · ru · en · zh"],
  ["echo $STATUS", "open to work"],
];
{
  const W = 860, lh = 26, top = 64, cw = 8.4; // cw: monospace advance at 14px
  let t = 0.6;
  const rows = [];
  term.forEach(([cmd, out], i) => {
    const y = top + i * lh * 2;
    const cmdW = (cmd.length + 2) * cw + 8, typeDur = Math.max(0.4, cmd.length * 0.06);
    rows.push(
      `<clipPath id="c${i}"><rect x="28" y="${y - 18}" width="0" height="24"><animate attributeName="width" from="0" to="${cmdW}" begin="${t.toFixed(2)}s" dur="${typeDur.toFixed(2)}s" fill="freeze" calcMode="discrete" values="${Array.from({ length: cmd.length + 3 }, (_, k) => (k * cw).toFixed(1)).join(";")}"/></rect></clipPath>` +
      `<text x="28" y="${y}" clip-path="url(#c${i})"><tspan fill="${C.accent}">❯</tspan> <tspan fill="${C.fg}">${esc(cmd)}</tspan></text>`
    );
    t += typeDur + 0.25;
    const isStatus = i === term.length - 1;
    rows.push(
      `<g opacity="0"><animate attributeName="opacity" from="0" to="1" begin="${t.toFixed(2)}s" dur="0.2s" fill="freeze"/>` +
      (isStatus
        ? `<circle cx="34" cy="${y + lh - 5}" r="5" fill="#3ee8b5"><animate attributeName="opacity" values="1;.35;1" dur="1.6s" repeatCount="indefinite"/></circle><text x="48" y="${y + lh}" fill="#3ee8b5">${esc(out)}</text>`
        : `<text x="28" y="${y + lh}" fill="${C.soft}">${esc(out)}</text>`) +
      `</g>`
    );
    t += 0.45;
  });
  const H = top + term.length * lh * 2 + 6;
  const cursorY = top + term.length * lh * 2 - lh - 13;
  save("terminal.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(term.map(([c, o]) => `${c}: ${o}`).join(". "))}">
<title>${esc(term.map(([c, o]) => `${c} → ${o}`).join(" | "))}</title>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" fill="${C.panel}" stroke="${C.line}"/>
<circle cx="26" cy="24" r="6" fill="#ff5f57"/><circle cx="46" cy="24" r="6" fill="#febc2e"/><circle cx="66" cy="24" r="6" fill="#28c840"/>
<text x="${W / 2}" y="29" text-anchor="middle" fill="${C.muted}" font-family="${MONO}" font-size="12">ismoil@hangzhou: ~</text>
<line x1="0" x2="${W}" y1="44" y2="44" stroke="${C.line}"/>
<g font-family="${MONO}" font-size="14">${rows.join("\n")}</g>
<rect x="${48 + term.at(-1)[1].length * cw + 6}" y="${cursorY}" width="9" height="17" fill="${C.accent}" opacity="0"><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.01;.5;.51" dur="1s" begin="${t.toFixed(2)}s" repeatCount="indefinite"/></rect>
</svg>
`);
}

// ── 3. cards ────────────────────────────────────────────────────────────────
function wrap(text, max) {
  const lines = [""];
  for (const w of text.split(" ")) {
    if ((lines.at(-1) + " " + w).trim().length > max) lines.push(w);
    else lines[lines.length - 1] = (lines.at(-1) + " " + w).trim();
  }
  return lines;
}

const STATUS = {
  live: ["#3ee8b5", true], running: ["#3ee8b5", true], progress: ["#febc2e", true],
  done: ["#7fb0ff", false], open: ["#f2c7a5", false],
};

function card({ file, title, kicker, text, status, statusText, accent, seed }) {
  const W = 420, H = 168;
  const [dot, pulse] = STATUS[status];
  const lines = wrap(text, 44).slice(0, 3);
  // a tiny orbit in the corner, rotating — the same motif as the banner
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const dots = Array.from({ length: 26 }, () => {
    const a = rnd() * Math.PI * 2, r = 26 + rnd() * 6;
    return `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${(0.8 + rnd() * 1.2).toFixed(1)}" opacity="${(0.35 + rnd() * 0.6).toFixed(2)}"/>`;
  }).join("");
  save(`cards/${file}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${title}: ${text} (${statusText})`)}">
<title>${esc(`${title} — ${text}`)}</title>
<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${accent}"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></linearGradient>
<radialGradient id="r" cx="${W - 46}" cy="46" r="70" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${accent}" stop-opacity=".22"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient></defs>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" fill="${C.panel}" stroke="${C.line}"/>
<rect x="0" y="0" width="${W}" height="${H}" rx="14" fill="url(#r)"/>
<rect x="24" y="22" width="56" height="2" fill="url(#g)"/>
<g transform="translate(${W - 46} 46) scale(1 .42)" fill="${accent}"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${14 + (seed % 7)}s" repeatCount="indefinite"/>${dots}</g></g>
<circle cx="${W - 46}" cy="46" r="4" fill="${accent}"/>
<text x="24" y="46" fill="${C.muted}" font-family="${MONO}" font-size="11" letter-spacing="2">${esc(kicker.toUpperCase())}</text>
<text x="24" y="76" fill="${C.fg}" font-family="${SANS}" font-size="24" font-weight="650">${esc(title)}</text>
<g fill="${C.soft}" font-family="${SANS}" font-size="13.5">${lines.map((l, i) => `<text x="24" y="${102 + i * 19}">${esc(l)}</text>`).join("")}</g>
<circle cx="${W - 26 - statusText.length * 7.2 - 14}" cy="${H - 22}" r="4" fill="${dot}">${pulse ? `<animate attributeName="r" values="4;6;4" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;.4;1" dur="1.8s" repeatCount="indefinite"/>` : ""}</circle>
<text x="${W - 24}" y="${H - 18}" text-anchor="end" fill="${dot}" font-family="${MONO}" font-size="12">${esc(statusText)}</text>
</svg>
`);
}

const cards = [
  { file: "trassa-vpn", title: "Trassa VPN", kicker: "product · 2026", text: "VPN service: website, Android app, user dashboard, Telegram bot and server infrastructure.", status: "live", statusText: "live", accent: "#4f8cff", seed: 3 },
  { file: "linebox", title: "LineBox", kicker: "hardware · 2025–26", text: "Pocket router with a rebuilt OS, SIM-based SMS and calls, and built-in cloud storage.", status: "done", statusText: "completed", accent: "#c9c4b8", seed: 5 },
  { file: "jarvis", title: "Jarvis", kicker: "iot · 2025 – now", text: "ESP32 smart-home system for lights, AC and PC; v2 planned as a voice AI assistant.", status: "progress", statusText: "v2 planned", accent: "#f2c7a5", seed: 7 },
  { file: "cargo-bots", title: "Cargo Bots", kicker: "telegram · 2025", text: "Bots for China–Tajikistan cargo companies: registration, onboarding and parcel tracking.", status: "running", statusText: "running", accent: "#ff8a5c", seed: 11 },
  { file: "construction-crm", title: "Construction CRM", kicker: "web · 2025", text: "CRM for a building-supply store covering products, sales and warehouse stock.", status: "done", statusText: "delivered", accent: "#3ee8b5", seed: 13 },
  { file: "freelance-bots", title: "Freelance Bots", kicker: "telegram · 2025", text: "Custom Telegram bots delivered to freelance clients in Mexico and Bangladesh.", status: "done", statusText: "delivered", accent: "#b9a2ff", seed: 17 },
  { file: "oss-orbit-banner", title: "orbit-banner", kicker: "open source · javascript", text: "Animated particle-orbit SVG banners for READMEs. CLI, library and GitHub Action.", status: "open", statusText: "MIT", accent: "#f2c7a5", seed: 19 },
  { file: "oss-imlo", title: "imlo", kicker: "open source · javascript", text: "Uzbek text toolkit: Cyrillic ⇄ Latin, oʻ/gʻ apostrophe fixing, numbers in words.", status: "open", statusText: "MIT", accent: "#3ee8b5", seed: 23 },
  { file: "oss-jarvis", title: "J.A.R.V.I.S", kicker: "open source · python", text: "Desktop AI assistant on the Gemini Live API: real-time voice and multi-monitor awareness.", status: "open", statusText: "python", accent: "#7fb0ff", seed: 29 },
];
cards.forEach(card);
console.log(`built banner, terminal and ${cards.length} cards`);
