// Build: NODE_PATH=$(npm root -g) node build_deck.js   (run from final-talk/)
// Edit text/colours freely here or directly in PowerPoint. Min font size: 10 pt.
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require(process.env.HOME + "/.pi/agent/anthropic-skills/AnthropicPPTX/scripts/apply_theme.js");

const OUT = "herding-claudes.pptx";
const THEME = {
  name: "MIT Cardinal", headFontFace: "Arial", bodyFontFace: "Arial",
  colors: { dk1: "222222", lt1: "FFFFFF", dk2: "A31F34", lt2: "F2F2F2",
    accent1: "A31F34", accent2: "666768", accent3: "C2C0BF", accent4: "5C5D5E",
    accent5: "F3E3E6", accent6: "EDEDED", hlink: "A31F34", folHlink: "8A8B8C" },
};
const HEX = { red: "A31F34", grey: "666768", lgrey: "C2C0BF", dgrey: "5C5D5E", text: "222222" };
let stats = { cost: 0, calls: 0, tokensM: 0, cachePct: 0 };
try { stats = JSON.parse(fs.readFileSync("build/session_stats.json")); } catch (e) {}

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in
pres.author = "Bjarni Örn Kristinsson";
pres.title = "Herding Claudes Through TASOPT";
pres.theme = { headFontFace: "Arial", bodyFontFace: "Arial" };
const C = pres.SchemeColor;
const RED = C.accent1, GREY = C.accent2, LGREY = C.accent3, DGREY = C.accent4, TINT = C.accent5, PALE = C.background2, TXT = C.text1, WHITE = C.background1;
const S = pres.shapes;

// ---------- layouts ----------
const footer = (label) => [
  { text: { text: label, options: { x: 0.6, y: 7.0, w: 8, h: 0.3, fontSize: 11, color: GREY, margin: 0 } } },
];
const titlePh = { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.7, fontSize: 32, bold: true, color: TXT, valign: "top", margin: 0 }, text: "" } };
const kickerPh = (w) => ({ placeholder: { options: { name: "kicker", type: "body", x: 0.6, y: 1.05, w, h: 0.45, fontSize: 18, italic: true, color: RED, valign: "top", margin: 0 }, text: "" } });
const slideNum = { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 11, color: GREY, margin: 0 };
pres.defineSlideMaster({ title: "TITLE", background: { color: "FFFFFF" }, objects: [] });
pres.defineSlideMaster({ title: "CONTENT", background: { color: "FFFFFF" }, slideNumber: slideNum,
  objects: [titlePh, kickerPh(12.1), ...footer("16.893 · AI Agents for Engineering Research · Herding Claudes Through TASOPT")] });
pres.defineSlideMaster({ title: "BACKUP", background: { color: "FFFFFF" }, slideNumber: slideNum,
  objects: [titlePh, kickerPh(12.1), ...footer("16.893 · BACKUP · Herding Claudes Through TASOPT")] });

// ---------- helpers ----------
const T = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, fontSize: 14, color: TXT, valign: "top" }, o));
const box = (s, o) => s.addShape(o.shape || S.ROUNDED_RECTANGLE, Object.assign({ rectRadius: 0.08, line: { color: o.lineColor || LGREY, width: o.lineW || 0.75, dashType: o.dash } }, o));
const shadow = () => ({ type: "outer", color: "000000", blur: 6, offset: 2, angle: 45, opacity: 0.15 });
function arrow(s, x1, y1, x2, y2, o = {}) {
  s.addShape(S.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    flipH: x2 < x1, flipV: y2 < y1, line: { color: o.color || DGREY, width: o.width || 1.5, endArrowType: o.head === false ? undefined : "triangle", dashType: o.dash } });
}
function figBox(s, x, y, w, h, label, source) {
  box(s, { x, y, w, h, fill: { color: PALE }, lineColor: GREY, dash: "dash", lineW: 1.25, objectName: "Figure placeholder" });
  T(s, [
    { text: "FIGURE PLACEHOLDER", options: { bold: true, fontSize: 13, color: GREY, breakLine: true } },
    { text: label, options: { fontSize: 12, color: DGREY, breakLine: true } },
    { text: source, options: { fontSize: 11, italic: true, color: GREY } },
  ], { x: x + 0.2, y: y + 0.2, w: w - 0.4, h: h - 0.4, align: "center", valign: "middle", objectName: "Figure placeholder text" });
}
async function icon(Comp, hex) {
  const svg = RDS.renderToStaticMarkup(React.createElement(Comp, { color: "#" + hex, size: 256 }));
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}
async function iconCircle(s, Comp, x, y, d = 0.6) {
  s.addShape(S.OVAL, { x, y, w: d, h: d, fill: { color: RED }, line: { color: RED } });
  s.addImage({ data: await icon(Comp, "FFFFFF"), x: x + d * 0.22, y: y + d * 0.22, w: d * 0.56, h: d * 0.56 });
}
const head = (s, title, kicker) => { s.addText(title, { placeholder: "title" }); if (kicker) s.addText(kicker, { placeholder: "kicker" }); };
const chartFonts = { titleFontFace: "+mn-lt", catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt", catAxisTitleFontFace: "+mn-lt", valAxisTitleFontFace: "+mn-lt" };

(async () => {
  let s;
  // =====================================================================
  pres.addSection({ title: "Intro & problem" });
  // ---- 1. Title ----
  s = pres.addSlide({ masterName: "TITLE", sectionTitle: "Intro & problem" });
  [3.4, 2.7, 2.0, 1.3].forEach((r, i) => s.addShape(S.OVAL, { x: 10.3 - r, y: 3.75 - r, w: 2 * r, h: 2 * r, fill: { color: WHITE, transparency: 100 }, line: { color: i % 2 ? LGREY : TINT, width: 2 }, objectName: "Ring " + (i + 1) }));
  T(s, "16.893 · AI AGENTS FOR ENGINEERING RESEARCH · FINAL TALK", { x: 0.7, y: 0.7, w: 8, h: 0.35, fontSize: 12, bold: true, color: RED, charSpacing: 1 });
  T(s, "Herding Claudes Through TASOPT", { x: 0.7, y: 1.5, w: 8.2, h: 1.9, fontSize: 48, bold: true, color: TXT, valign: "bottom" });
  T(s, "A semester-long pact made in September: only touch the code to clean up", { x: 0.7, y: 3.55, w: 7.6, h: 0.9, fontSize: 20, italic: true, color: DGREY });
  T(s, [{ text: "Bjarni Örn Kristinsson", options: { bold: true, breakLine: true } }, { text: "MIT AeroAstro · Fall 2026", options: { color: GREY } }], { x: 0.7, y: 5.6, w: 5, h: 0.8, fontSize: 16 });
  box(s, { x: 8.75, y: 4.55, w: 3.6, h: 1.85, fill: { color: WHITE }, lineColor: RED, lineW: 1.5, dash: "dash", shadow: shadow(), objectName: "The pact" });
  T(s, [
    { text: "THE SEPTEMBER PACT", options: { bold: true, fontSize: 12, color: RED, breakLine: true } },
    { text: "I, the undersigned, will not write code. I may clean up.", options: { italic: true, fontSize: 14, breakLine: true } },
    { text: "— B.Ö.K., Sept 2026", options: { fontSize: 13, color: GREY } },
  ], { x: 8.95, y: 4.7, w: 3.2, h: 1.6, paraSpaceAfter: 4 });
  s.addNotes("0:30. In September I made a pact: agents write the code, I only clean up. Here's how well I kept it. (Scorecard comes back on the Gains & costs slide.)");

  // ---- 2. Problem ----
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Intro & problem" });
  head(s, "The problem", "Aircraft design tools assume one fuel and one airplane shape");
  T(s, [
    { text: "What TASOPT does", options: { bold: true, color: RED, fontSize: 16, breakLine: true } },
    { text: "Physics-based sizing: give it a mission (passengers, range), it designs the airplane — wing, fuselage, engines, weight, fuel burn, all coupled", options: { bullet: true, breakLine: true } },
    { text: "Built around Jet-A in a tube-and-wing airframe", options: { bullet: true, breakLine: true } },
    { text: "Liquid H₂: ~3× Jet-A's energy per kg, but ~4× less per litre, stored at −253 °C [check vs. chart]", options: { bullet: true, breakLine: true } },
    { text: "Why we don't know yet", options: { bold: true, color: RED, fontSize: 16, breakLine: true } },
    { text: "Fuel studies hold the airplane fixed; configuration studies hold the fuel fixed", options: { bullet: true, breakLine: true } },
    { text: "No consistent framework sweeps 13 fuels × 4 configurations × 4 size classes — the goal of my thesis, Chapter 3", options: { bullet: true } },
  ], { x: 0.6, y: 1.7, w: 6.3, h: 3.5, fontSize: 14, paraSpaceAfter: 6 });
  figBox(s, 7.3, 1.7, 5.4, 3.5, "Fuel energy-density scatter (energy per kg vs. energy per litre)", "Screenshot: project.html → Fuel property landscape");
  const chain = ["Fuel", "Tank", "Fuselage", "Drag & weight", "Fuel burn"];
  chain.forEach((c, i) => {
    const x = 0.6 + i * 2.5;
    box(s, { x, y: 5.45, w: 2.0, h: 0.6, fill: { color: i === 0 ? RED : PALE }, lineColor: i === 0 ? RED : LGREY, objectName: "Chain " + c });
    T(s, c, { x, y: 5.45, w: 2.0, h: 0.6, align: "center", valign: "middle", bold: true, fontSize: 14, color: i === 0 ? WHITE : TXT });
    if (i < 4) arrow(s, x + 2.05, 5.75, x + 2.45, 5.75);
  });
  arrow(s, 11.6, 6.05, 11.6, 6.4, { head: false }); arrow(s, 11.6, 6.4, 1.6, 6.4, { head: false }); arrow(s, 1.6, 6.4, 1.6, 6.08);
  T(s, "…and around again — the coupling is the point", { x: 4.0, y: 6.45, w: 5.4, h: 0.3, fontSize: 12, italic: true, color: DGREY, align: "center" });
  s.addNotes("1:15. For a smart scientist outside aerospace. Analogy: a spreadsheet where every cell depends on every other cell, written in Julia. The fuel changes the tank, the tank the fuselage, the fuselage drag and weight, and that changes how much fuel you need.");

  // ---- 3. Plan vs landed ----
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Intro & problem" });
  head(s, "The plan vs. where it landed", "The semester plan was a reach — priorities were always going to shift");
  const st = { Done: [RED, WHITE], Implemented: [TINT, TXT], Compatible: [TINT, TXT], Next: [PALE, TXT], "Not started": [WHITE, GREY] };
  const rows3 = [
    ["New fuels", "Done", "Ethanol, ethane, ethylene (thermo from NIST) + fuel-reserve calculator"],
    ["Carbon-fibre cryo tank", "Implemented", "Engineering assumptions under review"],
    ["Cryo-tank speed-up", "Done", "Test-gated"],
    ["Truss-Braced Wing (TBW)", "Implemented", "V&V action items open"],
    ["Folding wingtips", "Done", "Engineering parameters (e.g. hinge weight) pending review"],
    ["D8 double-bubble", "Compatible", "Cryo-tank-specific logic is an open action item"],
    ["Blended Wing Body", "Not started", "Probably won't be"],
    ["Coupled optimiser", "Next", "Remaining semester task"],
    ["Side & front views (unplanned)", "Done", "Became a V&V tool (next slides)"],
  ];
  const hdr = (t) => ({ text: t, options: { bold: true, color: WHITE, fill: { color: DGREY } } });
  s.addTable([[hdr("Planned (Sept)"), hdr("Status"), hdr("Detail")], ...rows3.map(([a, b, c]) => [
    { text: a, options: { bold: true } }, { text: b, options: { fill: { color: st[b][0] }, color: st[b][1], bold: true, align: "center" } }, { text: c }])],
    { x: 0.6, y: 1.7, w: 8.6, colW: [2.8, 1.5, 4.3], fontSize: 12, color: TXT, rowH: 0.48, valign: "middle", border: { type: "solid", pt: 0.75, color: "C2C0BF" }, margin: 0.06 });
  box(s, { x: 9.55, y: 1.7, w: 3.15, h: 2.1, fill: { color: TINT }, lineColor: TINT, objectName: "TBW quote" });
  T(s, [{ text: "In hindsight, the TBW alone was roughly ", options: {} }, { text: "a master's thesis.", options: { bold: true, color: RED } }], { x: 9.75, y: 1.9, w: 2.75, h: 1.7, fontSize: 18, italic: true, valign: "middle" });
  figBox(s, 9.55, 4.05, 3.15, 2.7, "Optional: config × size matrix, recoloured by status", "project.html → Four configurations");
  s.addNotes("0:45. Plan was ambitious with reach goals. Not everything could be done. Hindsight line on TBW sets up the failures.");

  // =====================================================================
  pres.addSection({ title: "Setup" });
  // ---- 4. Flowchart ----
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Setup" });
  head(s, "The setup", "A gated loop: the agent can't proceed until I answer");
  // legend
  [[RED, "me"], [C.accent6, "agent"]].forEach(([c, l], i) => { box(s, { x: 9.9 + i * 1.05, y: 1.12, w: 0.25, h: 0.25, fill: { color: c }, lineColor: c === RED ? RED : LGREY }); T(s, l, { x: 10.2 + i * 1.05, y: 1.1, w: 0.75, h: 0.3, fontSize: 11, color: DGREY, valign: "middle" }); });
  s.addShape(S.DIAMOND, { x: 12.0, y: 1.1, w: 0.3, h: 0.3, fill: { color: WHITE }, line: { color: RED, width: 1.5 } });
  T(s, "gate", { x: 12.35, y: 1.1, w: 0.5, h: 0.3, fontSize: 11, color: DGREY, valign: "middle" });
  const node = (x, y, w, h, who, name, desc, check) => {
    const me = who === "me";
    box(s, { x, y, w, h, fill: { color: me ? RED : C.accent6 }, lineColor: me ? RED : LGREY, objectName: name });
    const runs = [{ text: name, options: { bold: true, fontSize: 12, breakLine: true } }, { text: desc, options: { fontSize: 10.5, breakLine: !!check } }];
    if (check) runs.push({ text: "◆ " + check, options: { fontSize: 10, color: me ? WHITE : RED, bold: true } });
    T(s, runs, { x: x + 0.1, y, w: w - 0.2, h, valign: "middle", align: "center", color: me ? WHITE : TXT });
  };
  // row 1: planning
  node(0.6, 1.7, 2.6, 0.7, "me", "ME", "thesis goal → one plan item");
  node(3.75, 1.7, 2.6, 0.7, "agent", "ChatGPT (web)", "scope a bounded step, draft a short prompt");
  node(6.9, 1.7, 2.6, 0.7, "agent", "Opus 5.5", "plan · assumptions · what could break · codemap");
  node(10.05, 1.7, 2.6, 0.7, "me", "ME", "review & amend the plan");
  [3.2, 6.35, 9.5].forEach((x) => arrow(s, x + 0.03, 2.05, x + 0.52, 2.05));
  arrow(s, 11.35, 2.4, 11.35, 2.6, { head: false }); arrow(s, 11.35, 2.6, 1.8, 2.6, { head: false }); arrow(s, 1.8, 2.6, 1.8, 2.85);
  // row 2: execution
  node(0.6, 2.85, 2.4, 0.95, "agent", "Sonnet 5.5 parent", "reads step + code-guidelines, queries tasopt-codemap, lists ambiguities");
  s.addShape(S.DIAMOND, { x: 3.35, y: 2.85, w: 1.5, h: 0.95, fill: { color: WHITE }, line: { color: RED, width: 1.5 }, objectName: "Question gate" });
  T(s, [{ text: "Questions", options: { bold: true, breakLine: true } }, { text: "for me? (3–5)", options: {} }], { x: 3.5, y: 2.85, w: 1.2, h: 0.95, fontSize: 10.5, align: "center", valign: "middle", color: RED });
  node(5.2, 2.85, 2.0, 0.95, "agent", "Test subagent", "writes minimal tests", "fail for the right reason?");
  node(7.55, 2.85, 2.0, 0.95, "agent", "Impl subagent", "writes code (codemap first)", "tests pass? diff reviewed");
  node(9.9, 2.85, 2.75, 0.95, "me", "ME — review", "diff · plots · walkthrough", "on course? physically plausible?");
  [[3.0, 3.35], [4.85, 5.2], [7.2, 7.55], [9.55, 9.9]].forEach(([a, b]) => arrow(s, a + 0.02, 3.325, b - 0.02, 3.325));
  T(s, "no", { x: 4.85, y: 3.4, w: 0.35, h: 0.25, fontSize: 10, color: DGREY, align: "center" });
  // row 3: loops
  arrow(s, 4.1, 3.8, 4.1, 4.2); T(s, "yes", { x: 4.18, y: 3.85, w: 0.4, h: 0.25, fontSize: 10, color: DGREY });
  node(2.9, 4.2, 2.4, 0.7, "me", "ME — decide", "naming · approach · physics · scope");
  arrow(s, 2.9, 4.55, 1.8, 4.55, { head: false }); arrow(s, 1.8, 4.55, 1.8, 3.82);
  T(s, "answers", { x: 0.65, y: 4.1, w: 1.1, h: 0.25, fontSize: 10, color: DGREY, align: "right" });
  arrow(s, 8.25, 3.8, 8.25, 4.2); arrow(s, 8.85, 4.2, 8.85, 3.82);
  box(s, { x: 7.4, y: 4.2, w: 2.3, h: 0.7, fill: { color: WHITE }, lineColor: GREY, dash: "dash", objectName: "Timeout loop" });
  T(s, [{ text: "Timed out (1 h)?", options: { bold: true, breakLine: true } }, { text: "re-launch once, smaller piece", options: {} }], { x: 7.45, y: 4.2, w: 2.2, h: 0.7, fontSize: 10.5, align: "center", valign: "middle", color: DGREY });
  arrow(s, 11.8, 3.8, 11.8, 4.2); T(s, "yes", { x: 11.88, y: 3.85, w: 0.4, h: 0.25, fontSize: 10, color: DGREY });
  box(s, { x: 10.9, y: 4.2, w: 1.75, h: 0.7, fill: { color: PALE }, lineColor: LGREY, objectName: "PR" });
  T(s, "PR → next step", { x: 10.9, y: 4.2, w: 1.75, h: 0.7, fontSize: 12, bold: true, align: "center", valign: "middle" });
  arrow(s, 10.3, 3.8, 10.3, 5.1, { head: false, color: RED }); arrow(s, 10.3, 5.1, 4.1, 5.1, { head: false, color: RED }); arrow(s, 4.1, 5.1, 4.1, 4.92, { color: RED });
  T(s, "no / off course → back to me", { x: 5.6, y: 5.12, w: 3.2, h: 0.25, fontSize: 10, color: RED, align: "center" });
  // bottom strip: the agent's world
  [["Could see", "TASOPT worktree via tasopt-codemap first · plan doc · test output · persistent Julia session"],
   ["Could do", "edit files · run Julia & tests · spawn subagents · ask me questions"],
   ["Could NOT", "reach the internet or leave the cwd (nono sandbox) · run MATLAB · merge PRs"],
   ["Ran on", "pi → MIT Parley API → Bedrock / OpenAI · Sonnet 5.5 at minimal thinking"]].forEach(([h, b], i) => {
    const x = 0.6 + i * 3.05;
    box(s, { x, y: 5.45, w: 2.9, h: 1.35, fill: { color: PALE }, lineColor: PALE, objectName: "Agent world: " + h });
    T(s, [{ text: h, options: { bold: true, color: RED, fontSize: 12, breakLine: true } }, { text: b, options: { fontSize: 11 } }], { x: x + 0.15, y: 5.55, w: 2.6, h: 1.2, paraSpaceAfter: 3 });
  });
  s.addNotes("1:45. Build the talk around this. Point out the two loops into me: the question gate BEFORE code exists (what I had underrated), and the review gate AFTER. Subagents never failed a task outright — they ran out of time, hence the timeout branch. Each worktree got its own terminal colour.");

  // ---- 5. Two tools ----
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Setup" });
  head(s, "Two homemade tools", "A map to make the agent cheaper, a rulebook to make it predictable");
  const cards5 = [
    [fa.FaMapMarkedAlt, "tasopt-codemap", "the map", ["Code graph on Julia's LSP: one command answers \"where is this parameter used?\"", "Replaces reading dozens of large files", "Idea from class: a small TASOPT task cost $2–3, mostly reading", "Build cost ≈ $20 + several hours"]],
    [fa.FaBook, "code-guidelines", "the rulebook", ["Minimal change; test-writer ≠ implementer; tests must fail first", "Parent re-runs tests itself before accepting a step", "Encodes the failures: one Julia session per agent, descriptive names, 1 h limit, parallel waves", "Consistent code style across sessions"]],
  ];
  for (const [i, [ic, name, sub, bl]] of cards5.entries()) {
    const x = 0.6 + i * 6.2;
    box(s, { x, y: 1.7, w: 5.9, h: 3.35, fill: { color: WHITE }, lineColor: LGREY, shadow: shadow(), objectName: "Card " + name });
    await iconCircle(s, ic, x + 0.25, 1.9);
    T(s, [{ text: name, options: { bold: true, fontSize: 18, breakLine: true } }, { text: sub, options: { italic: true, color: GREY, fontSize: 14 } }], { x: x + 1.05, y: 1.88, w: 4.6, h: 0.7 });
    T(s, bl.map((b, j) => ({ text: b, options: { bullet: true, breakLine: j < bl.length - 1 } })), { x: x + 0.3, y: 2.8, w: 5.35, h: 2.15, fontSize: 13, paraSpaceAfter: 5 });
  }
  T(s, "$2–3 → <$1", { x: 0.6, y: 5.3, w: 4.6, h: 0.85, fontSize: 44, bold: true, color: RED, valign: "middle" });
  T(s, "per small backlog step, with the codemap", { x: 0.6, y: 6.15, w: 4.6, h: 0.35, fontSize: 13, color: DGREY });
  T(s, [
    { text: "From the logs (correlation only — sessions also got smaller):", options: { bold: true, breakLine: true } },
    { text: "File reads per TASOPT session 5.9 → 2.5 · cost per session $1.54 → $0.86 (before/after 21 Oct)", options: { bullet: true, breakLine: true } },
    { text: "No TBW agent reported the map disagreeing with the code", options: { bullet: true } },
  ], { x: 5.6, y: 5.35, w: 7.1, h: 1.3, fontSize: 12, color: DGREY, paraSpaceAfter: 3 });
  s.addNotes("1:00. Was the $20 worth it? It paid for itself within weeks. The $2–3 to <$1 per step is the headline; the log averages are correlation.");

  // =====================================================================
  pres.addSection({ title: "Verification" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Verification" });
  head(s, "Verification & testing", "\"It looked right\" is not a test — the ladder I used, weakest at the bottom");
  const rungs = [
    ["Fail-first unit tests", "Separate test agent; tests must fail for the right reason before any implementation"],
    ["Regression guard", "The Jet-A tube-and-wing baseline must not move when a module is added"],
    ["Make it visible", "Side/front views caught a double-decker cargo hold passing its check with negative height"],
    ["Independent re-derivation", "Two parallel agents re-derived the folding-wingtip constant — the original was right"],
    ["Walkthroughs that compare", "Revealed TASOPT's airfoil data stops at Mach 0.8 — the TBW ran outside it"],
  ];
  rungs.forEach(([h, b], i) => {
    const y = 1.75 + (4 - i) * 0.96;
    box(s, { x: 0.6, y, w: 6.0, h: 0.86, fill: { color: i === 2 ? TINT : PALE }, lineColor: i === 2 ? TINT : PALE, objectName: "Rung " + (i + 1) });
    s.addShape(S.OVAL, { x: 0.75, y: y + 0.2, w: 0.46, h: 0.46, fill: { color: RED }, line: { color: RED } });
    T(s, String(i + 1), { x: 0.75, y: y + 0.2, w: 0.46, h: 0.46, align: "center", valign: "middle", bold: true, color: WHITE, fontSize: 14 });
    T(s, [{ text: h, options: { bold: true, fontSize: 13, breakLine: true } }, { text: b, options: { fontSize: 11 } }], { x: 1.4, y: y + 0.08, w: 5.1, h: 0.72, valign: "middle" });
  });
  s.addImage({ path: "figures/stickfig_sv_Double_Decker_wide.png", x: 6.95, y: 1.7, w: 5.75, h: 5.75 / 2.1429, altText: "TASOPT side view, double-decker wide-body" });
  T(s, "Double-decker side view — the view that made the cargo-hold bug visible (post-fix)", { x: 6.95, y: 4.42, w: 5.75, h: 0.3, fontSize: 11, italic: true, color: GREY });
  s.addImage({ path: "figures/stickfig_fv_Double_Decker_wide.png", x: 6.95, y: 4.8, w: 1.9 * 1.1667, h: 1.9, altText: "TASOPT front view, double-decker" });
  box(s, { x: 9.35, y: 4.8, w: 3.35, h: 1.9, fill: { color: WHITE }, lineColor: RED, dash: "dash", objectName: "Not yet" });
  T(s, [
    { text: "NOT YET", options: { bold: true, color: RED, fontSize: 12, breakLine: true } },
    { text: "Benchmarks vs. published data (SUGAR / X-66A, D8)", options: { bullet: true, breakLine: true } },
    { text: "Thesis-grade models: I derive every equation by hand — V&V of outputs over line-by-line code review", options: { bullet: true } },
  ], { x: 9.5, y: 4.9, w: 3.1, h: 1.75, fontSize: 11, paraSpaceAfter: 3 });
  s.addNotes("1:15. Walk up the ladder. Emphasis on rung 3: plots turn hundreds of numbers into one picture. The figures show the fixed state — present as the view that made it visible. My contribution is the engineering model, so V&V of outputs matters more than reviewing code line by line.");

  // =====================================================================
  pres.addSection({ title: "Failures" });
  const failCard = (x, w, y, h, when, title, wrong, caught, learned) => {
    s.addShape(S.OVAL, { x: x + 0.15, y: 1.86, w: 0.2, h: 0.2, fill: { color: RED }, line: { color: RED } });
    box(s, { x, y, w, h, fill: { color: WHITE }, lineColor: LGREY, shadow: shadow(), objectName: "Failure: " + title });
    T(s, [
      { text: when, options: { fontSize: 12, color: GREY, breakLine: true } },
      { text: title, options: { fontSize: 15, bold: true, breakLine: true } },
      { text: "What went wrong", options: { fontSize: 11, bold: true, color: RED, breakLine: true } },
      { text: wrong, options: { fontSize: 12, breakLine: true } },
      { text: "How I caught it", options: { fontSize: 11, bold: true, color: RED, breakLine: true } },
      { text: caught, options: { fontSize: 12, breakLine: true } },
      { text: "What changed in my workflow", options: { fontSize: 11, bold: true, color: RED, breakLine: true } },
      { text: learned, options: { fontSize: 12, bold: true, color: DGREY } },
    ], { x: x + 0.15, y: y + 0.15, w: w - 0.3, h: h - 0.3, paraSpaceAfter: 4 });
  };
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Failures" });
  head(s, "Failures, all semester long (1/2)", "Not one failure — a steady drip, each one taught me something");
  arrow(s, 0.6, 1.96, 12.73, 1.96, { color: LGREY, width: 2 });
  [
    ["Sept · website", "The Konami code", "Built the 10-key code but told me 8 keys. The secret link: 1 pixel wide, three clicks.", "It just didn't work — found after several debugging sessions.", "Test the feature myself; don't accept the agent's summary of what it built"],
    ["Sept–Oct · everywhere", "Thought loops", "The 4.5 / 4.6 / 5.0 agents got stuck thinking in circles, making no progress.", "Reading the output as it streamed.", "Moved to the 5.5 generation; Sonnet 5.5 at minimal thinking"],
    ["Oct · new fuels", "Noisy thermo tables", "Ethanol, ethane, ethylene values: right order of magnitude — plus random noise.", "Re-derived from NIST by hand. Agent: ~30 min. Me: 2–3 days.", "Physical data comes from a cited source (NIST), with a comment in the file on how each value was derived"],
    ["Sept–Nov · everywhere", "Oversized edits", "Huge edits in one tool call: 5-min request cap, ~15 min to write → timeout, unwritten work lost.", "Harness errors: 98 timeouts in 40 sessions, every month [logs].", "Small edits written to disk as you go; bounded pieces per subagent, time limit in the prompt, re-launch once smaller"],
  ].forEach((c, i) => failCard(0.6 + i * 3.08, 2.85, 2.2, 4.55, ...c));
  s.addNotes("0:50. Each became a rule (next slides). Thought loops are why I read agent output as it ran — part of the 55% review time.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Failures" });
  head(s, "Failures, all semester long (2/2)", "Tests check what you thought to ask; plots and plausibility checks catch what you didn't");
  arrow(s, 0.6, 1.96, 12.73, 1.96, { color: LGREY, width: 2 });
  [
    ["Oct–Nov · TBW", "Reinvented the wing", "Wrote TBW-specific methods instead of reusing TASOPT's main-wing solutions: a solid-metal strut (not cap-and-web); strut drag skipping the airfoil database.", "Tests passed, but results looked off → \"Why this option? Why not the existing method?\"", "The question gate: the agent lists ambiguities before coding, and I decide"],
    ["Oct–Nov · TBW", "1,000-line diffs", "~70 steps. Asking for too much at once gave 1,000+ line diffs I couldn't trace back to a request.", "Lost the thread in review.", "Atomize: one bounded step per session"],
    ["Nov · runtime", "\"This will take a few hours\"", "The real job took ~5 min. Each run started a fresh Julia session, recompiling TASOPT (40–60 s) every time.", "The estimate made no sense, so I looked at how it was running code.", "One persistent Julia session per agent (jlsession.sh)"],
  ].forEach((c, i) => failCard(0.6 + i * 4.1, 3.9, 2.2, 4.55, ...c));
  s.addNotes("1:25 (incl. the old rewired-workflow slide time). Every rule in my workflow is a scar. The codemap row lives on the tools slide. TBW: the tests passed because nobody had a test for details that weren't in the plan. Speaker-note extras: Haiku's TOML reader (\"the emoji should have told me\"), relaxed cryo tolerances, single-use one-line helpers from test agents (see backup).");


  // =====================================================================
  pres.addSection({ title: "Gains & costs" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Gains & costs" });
  head(s, "Gains & costs (1/2): the receipt", "What it bought me — and what it cost");
  T(s, "415", { x: 0.6, y: 1.7, w: 2.6, h: 1.0, fontSize: 60, bold: true, color: RED, valign: "middle" });
  T(s, "commits across TASOPT branches since 1 Sept", { x: 3.2, y: 1.85, w: 4.4, h: 0.7, fontSize: 14, color: DGREY, valign: "middle" });
  T(s, [
    { text: "What I couldn't have done last semester", options: { bold: true, color: RED, fontSize: 16, breakLine: true } },
    { text: "New capability in areas I'd never worked in: CF composite tanks (laminate theory, Basquin fatigue), TBW, folding wingtips", options: { bullet: true, breakLine: true } },
    { text: "New fuels, D8 compatibility, side & front views", options: { bullet: true, breakLine: true } },
    { text: "A reusable pipeline: folding wingtips \"went smoothly thanks to the pipeline\"", options: { bullet: true, breakLine: true } },
    { text: "PRs migrating to my own fork as the thesis baseline", options: { bullet: true } },
  ], { x: 0.6, y: 3.0, w: 7.0, h: 3.6, fontSize: 14, paraSpaceAfter: 6 });
  const receipt = [
    "  PARLEY API · 10 SEP – 23 NOV", "-------------------------------", "Sessions I started         240", "Subagent runs              476", "My messages             ~1,100",
    "Model calls             17,941", "Tokens                  1.21 B", "  of which cache reads    94 %", "-------------------------------",
    "Sonnet 5.5        $371    54 %", "Opus 5.5          $168    24 %", "Opus 5            $ 53", "Sonnet 4.6        $ 44", "Sonnet 5          $ 28", "Haiku 4.5/5.5     $ 23", "OpenAI/Gemini     $  1",
    "-------------------------------", "This laptop       $689", "Website build*    $ 20", "TOTAL            ≈$710", "-------------------------------",
    "Cap/mo $100 → $150 → ~$250-300", "TBW worktree alone  $366", "     THANK YOU · IHTFP",
  ];
  box(s, { shape: S.RECTANGLE, x: 8.2, y: 1.55, w: 4.5, h: 4.75, fill: { color: WHITE }, lineColor: LGREY, shadow: shadow(), objectName: "Receipt" });
  T(s, receipt.join("\n"), { x: 8.35, y: 1.65, w: 4.2, h: 4.55, fontFace: "Courier New", fontSize: 11, lineSpacingMultiple: 0.95 });
  T(s, "* Website built on another laptop with Sonnet 5.0; its tokens are not counted above (≈40 M at Sonnet 5.0's average rate here).", { x: 8.2, y: 6.35, w: 4.5, h: 0.55, fontSize: 11, italic: true, color: GREY });
  s.addNotes("0:45. Read the receipt top to bottom quickly. 94% of tokens are cheap cache reads (backup B2). TBW alone was over half the spend.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Gains & costs" });
  head(s, "Gains & costs (2/2): where my time went", "The agent did the typing — I did the judging");
  s.addChart(pres.charts.DOUGHNUT, [{ name: "Time", labels: ["Reviewing code & agent output", "Answering agent questions", "Implementation plans", "Learning the tools"], values: [55, 35, 5, 5] }],
    Object.assign({ x: 0.6, y: 1.65, w: 4.4, h: 4.3, holeSize: 55, showPercent: true, showValue: false, showLegend: true, legendPos: "b", legendFontSize: 11, dataLabelFontSize: 11, dataLabelColor: "FFFFFF",
      chartColors: [HEX.red, HEX.dgrey, HEX.lgrey, HEX.grey], showTitle: true, title: "My time", titleFontSize: 14, titleColor: HEX.text }, chartFonts));
  T(s, "Reviewing includes reading output as it streamed, to check agents stayed on course", { x: 0.6, y: 6.0, w: 4.4, h: 0.55, fontSize: 12, italic: true, color: GREY, align: "center" });
  s.addChart(pres.charts.BAR, [{ name: "Chance (%)", labels: ["<3", "3–5", "5–10", "10–15", "15–30", "30–60", ">60"], values: [37.2, 22.3, 17.4, 5.5, 12.2, 4.4, 1.1] }],
    Object.assign({ x: 5.25, y: 1.65, w: 4.5, h: 4.3, barDir: "col", chartColors: [HEX.red], showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 11, dataLabelColor: HEX.text, dataLabelFormatCode: '0"%"',
      showLegend: false, showTitle: true, title: "Place your bets: when will the agent finish?", titleFontSize: 14, titleColor: HEX.text, catAxisLabelFontSize: 11, catAxisLabelColor: HEX.dgrey,
      valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showCatAxisTitle: true, catAxisTitle: "subagent run time (min) · odds from 476 runs", catAxisTitleFontSize: 11, catAxisTitleColor: HEX.dgrey }, chartFonts));
  T(s, "Median 4 min — but 1 in 6 runs took over 15 min, 1 in 20 over 30. The house always wins: you wait.", { x: 5.25, y: 6.0, w: 4.5, h: 0.55, fontSize: 12, italic: true, color: GREY, align: "center" });
  box(s, { x: 10.0, y: 1.65, w: 2.7, h: 4.9, fill: { color: PALE }, lineColor: PALE, objectName: "Pact scorecard" });
  T(s, [
    { text: "PACT SCORECARD", options: { bold: true, color: RED, fontSize: 12, breakLine: true } },
    { text: "Website", options: { bold: true, fontSize: 15, breakLine: true } },
    { text: "KEPT — zero code written by me", options: { fontSize: 12, color: RED, bold: true, breakLine: true } },
    { text: "TASOPT", options: { bold: true, fontSize: 15, breakLine: true } },
    { text: "BENT — mostly within the clean-up clause:", options: { fontSize: 12, color: DGREY, bold: true, breakLine: true } },
    { text: "thermo input values", options: { bullet: true, fontSize: 12, breakLine: true } },
    { text: "comments", options: { bullet: true, fontSize: 12, breakLine: true } },
    { text: "removing unit tests", options: { bullet: true, fontSize: 12, breakLine: true } },
    { text: "flagging single-use one-line functions", options: { bullet: true, fontSize: 12 } },
  ], { x: 10.15, y: 1.8, w: 2.4, h: 4.6, paraSpaceAfter: 6 });
  s.addNotes("0:45. Frame the right chart as a gamble: every time I hit enter, I placed a bet on how long the run would take. Odds from 476 subagent runs in the logs. 90% of my time was review and answering questions. Before the 5.5 models, older agents got stuck in thought loops, so I read output as it ran. Scorecard: callback to the September pact.");

  // ---- 10. Field guide ----
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Gains & costs" });
  head(s, "A field guide to the models", "They have personalities");
  [
    ["Opus 5.5", "Habitat: planning, scoping, writing skills", "Gives subagents clear names and visual cues in the harness. Struggled with a high-level TBW aerodynamics plan."],
    ["Sonnet 5.5", "Habitat: everyday workhorse — 54 % of spend", "Strong at bite-sized implementation; asks good questions, but overlapping numbering (Q1 / Step 1 / 1a). Don't let it write skills."],
    ["Sonnet 5.0", "Habitat: built the website (~5 min, ~$1–1.5)", "Pushed to GitHub while I asked for step-by-step guidance — \"the repo was empty\"."],
    ["4.5 / 4.6 / 5.0", "Habitat: the pre-5.5 era", "Prone to thought loops with no progress. Pricier per token and needs more attempts."],
    ["Haiku 4.5 / 5.5", "Habitat: cheap and fast", "Creates new files instead of integrating, hard-codes assumptions, emoji everywhere."],
    ["ChatGPT (web)", "Habitat: thinking partner", "Scopes steps and drafts prompts outside the terminal."],
  ].forEach(([n, h, b], i) => {
    const x = 0.6 + (i % 3) * 4.12, y = 1.7 + Math.floor(i / 3) * 2.6;
    box(s, { x, y, w: 3.9, h: 2.4, fill: { color: WHITE }, lineColor: LGREY, shadow: shadow(), objectName: "Field guide: " + n });
    T(s, [{ text: n, options: { bold: true, fontSize: 18, color: RED, breakLine: true } }, { text: h, options: { italic: true, fontSize: 12, color: GREY, breakLine: true } }, { text: b, options: { fontSize: 12 } }], { x: x + 0.2, y: y + 0.15, w: 3.5, h: 2.1, paraSpaceAfter: 6 });
  });
  s.addNotes("0:40. Cut first if running long. Optional: Parley cost-vs-intelligence Pareto (3 Nov): Haiku 5.5 and Opus 5.5 on the frontier, Haiku only below 100k tokens.");

  // =====================================================================
  pres.addSection({ title: "Adopt & close" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Adopt & close" });
  head(s, "One thing to adopt", "For a labmate or a PI");
  T(s, "Break the work into steps small enough to review — and make the agent question you before it continues", { x: 0.6, y: 1.7, w: 7.4, h: 1.5, fontSize: 24, bold: true });
  const pts = [
    [fa.FaCut, "Small steps", "If you can't trace a diff back to one request, the step was too big."],
    [fa.FaQuestion, "Agent asks, you decide", "Your prompt can stay short. \"If it has to be fully descriptive, why didn't you just implement it?\""],
    [fa.FaClock, "Judgement moves earlier", "Decisions happen before code exists — the cheapest point in the loop."],
  ];
  for (const [i, [ic, h, b]] of pts.entries()) {
    const y = 3.4 + i * 0.95;
    await iconCircle(s, ic, 0.6, y, 0.6);
    T(s, [{ text: h, options: { bold: true, fontSize: 15, breakLine: true } }, { text: b, options: { fontSize: 13, color: DGREY } }], { x: 1.4, y: y - 0.05, w: 6.6, h: 0.85 });
  }
  box(s, { x: 8.6, y: 1.7, w: 4.1, h: 4.1, fill: { color: TINT }, lineColor: TINT, objectName: "Aside: map" });
  T(s, [
    { text: "MY BIGGEST WIN", options: { bold: true, color: RED, fontSize: 12, breakLine: true } },
    { text: "For a large existing codebase: give the agent a map", options: { bold: true, fontSize: 18, breakLine: true } },
    { text: "$2–3 → <$1", options: { bold: true, fontSize: 40, color: RED, breakLine: true } },
    { text: "per small step with tasopt-codemap", options: { fontSize: 13, color: DGREY } },
  ], { x: 8.85, y: 1.95, w: 3.6, h: 3.6, paraSpaceAfter: 8 });
  T(s, "The agent writes the code. You still own the physics.", { x: 0.6, y: 6.2, w: 12.1, h: 0.5, fontSize: 20, italic: true, color: RED, align: "center", valign: "middle" });
  s.addNotes("0:45. Back to the flowchart one last time if you like: both of my gates.");

  // ---- Closing: summary + Q&A ----
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Adopt & close" });
  head(s, "In one slide", "The agent writes the code. You still own the physics.");
  [
    ["1 · Problem", "Fuel choice reshapes the whole aircraft; no tool sweeps 13 fuels × 4 configurations consistently"],
    ["2 · Setup", "A gated loop — the agent asks, I decide; codemap + code-guidelines"],
    ["3 · Verification", "Fail-first tests, regression guard, plots, re-derivation; benchmarks next"],
    ["4 · Failures", "A steady drip — each one became a rule in the workflow"],
    ["5 · Gains & costs", "≈ $710, 1.2 B tokens; 90 % of my time reviewing and answering questions"],
    ["6 · Adopt", "Small reviewable steps; make the agent question you before it continues"],
  ].forEach(([h, b], i) => {
    const x = 0.6 + (i % 3) * 4.12, y = 1.65 + Math.floor(i / 3) * 1.5;
    box(s, { x, y, w: 3.9, h: 1.35, fill: { color: PALE }, lineColor: PALE, objectName: "Summary " + h });
    T(s, [{ text: h, options: { bold: true, color: RED, fontSize: 13, breakLine: true } }, { text: b, options: { fontSize: 12 } }], { x: x + 0.15, y: y + 0.1, w: 3.6, h: 1.15, paraSpaceAfter: 3 });
  });
  T(s, `Made with pi · Opus 5.5 at medium thinking · whole deck (skeleton + build) < $${Math.ceil(stats.cost)} · ${stats.tokensM} M tokens (${stats.cachePct} % cache reads) · ${stats.calls} model calls`, { x: 0.6, y: 4.75, w: 12.1, h: 0.3, fontSize: 12, color: GREY, align: "center", objectName: "Made with pi" });
  T(s, "No AI agent was harmed in the making of this slide deck — or during the whole semester.", { x: 0.6, y: 5.1, w: 12.1, h: 0.35, fontSize: 13, italic: true, color: DGREY, align: "center" });
  box(s, { x: 2.65, y: 5.65, w: 8.0, h: 1.1, fill: { color: RED }, lineColor: RED, objectName: "Q&A" });
  T(s, [{ text: "Questions?", options: { bold: true, fontSize: 30, breakLine: true } }, { text: "Bjarni Örn Kristinsson · 16.893", options: { fontSize: 13 } }], { x: 2.65, y: 5.65, w: 8.0, h: 1.1, color: WHITE, align: "center", valign: "middle" });
  s.addNotes("Leave this up during Q&A so people can read the summary.");

  // =====================================================================
  pres.addSection({ title: "Backup" });
  // B1
  s = pres.addSlide({ masterName: "BACKUP", sectionTitle: "Backup" });
  head(s, "B1 · The code-guidelines loop", "One plan step, as the parent agent runs it");
  const steps = ["Test subagent writes minimal tests", "Parent runs them: new tests must fail for the right reason", "Impl subagent writes code — no test edits without approval", "Parent reviews the diff and runs tests itself", "Timeout → re-launch once, smaller; else ask me"];
  steps.forEach((t, i) => {
    const x = 0.6 + i * 2.45;
    s.addShape(S.CHEVRON, { x, y: 1.8, w: 2.4, h: 1.5, fill: { color: i % 2 ? C.accent6 : TINT }, line: { color: WHITE }, objectName: "Step " + (i + 1) });
    T(s, [{ text: String(i + 1), options: { bold: true, fontSize: 18, color: RED, breakLine: true } }, { text: t, options: { fontSize: 11 } }], { x: x + 0.45, y: 1.85, w: 1.55, h: 1.4, align: "center", valign: "middle" });
  });
  T(s, [
    { text: "Rules pasted into every subagent prompt", options: { bold: true, color: RED, fontSize: 16, breakLine: true } },
    { text: "Use tasopt-codemap before any grep or file read", options: { bullet: true, breakLine: true } },
    { text: "Minimal change; keep single-use operations inline", options: { bullet: true, breakLine: true } },
    { text: "Small, focused edits — a timeout loses all unwritten work", options: { bullet: true, breakLine: true } },
    { text: "One persistent Julia session per cwd; don't run tests after every edit", options: { bullet: true, breakLine: true } },
    { text: "One writer per worktree; parallel only in waves with no file overlap", options: { bullet: true, breakLine: true } },
    { text: "Defaults: Sonnet 5.5, minimal thinking, 1 h time limit; descriptive run names", options: { bullet: true } },
  ], { x: 0.6, y: 3.65, w: 12.1, h: 3.1, fontSize: 14, paraSpaceAfter: 5 });
  s.addNotes("Excerpt of ~/.pi/agent/skills/code-guidelines/SKILL.md.");

  // B2
  s = pres.addSlide({ masterName: "BACKUP", sectionTitle: "Backup" });
  head(s, "B2 · Token anatomy", "Cache reads: 94 % of tokens, but only 34 % of the cost");
  const tokLabels = ["Cache read", "Cache write", "Output", "Input"];
  const barOpts = (title, fmt) => Object.assign({ barDir: "bar", chartColors: [HEX.red], showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 11, dataLabelColor: HEX.text, dataLabelFormatCode: fmt,
    showLegend: false, showTitle: true, title, titleFontSize: 14, titleColor: HEX.text, catAxisLabelFontSize: 12, catAxisLabelColor: HEX.dgrey, valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" }, catAxisOrientation: "maxMin" }, chartFonts);
  s.addChart(pres.charts.BAR, [{ name: "Tokens (M)", labels: tokLabels, values: [1144.0, 45.7, 21.9, 1.6] }], Object.assign({ x: 0.6, y: 1.7, w: 5.9, h: 4.2 }, barOpts("Tokens (millions)", "#,##0.0")));
  s.addChart(pres.charts.BAR, [{ name: "Cost ($)", labels: tokLabels, values: [237.9, 206.5, 246.8, 0.7] }], Object.assign({ x: 6.8, y: 1.7, w: 5.9, h: 4.2 }, barOpts("Cost (US$)", "$#,##0")));
  T(s, "Output is 2 % of tokens but 36 % of cost; cache writes are 4 % of tokens but 30 % of cost. Long sessions that re-read context are cheap per token, but writing new context isn't. Source: pi session logs, 716 files.", { x: 0.6, y: 6.05, w: 12.1, h: 0.7, fontSize: 12, color: DGREY });
  s.addNotes("Per-model $/M tokens derived from logs; the Parley cost-guidance page needs a login.");

  // B3
  s = pres.addSlide({ masterName: "BACKUP", sectionTitle: "Backup" });
  head(s, "B3 · Sandbox & harness lessons", "nono, pi updates and API keys");
  const b3 = [
    [fa.FaShieldAlt, "nono sandbox", "Sandboxed agents tried dozens of ways to reach the internet or GitHub to fix minor issues — time and money spent on things they couldn't access.", "Fix: the system prompt says \"only the cwd, no internet\". Agents now rarely stray."],
    [fa.FaSyncAlt, "pi update regression", "A pi update (21 Sept) broke all bash commands; a first revert didn't help.", "Fix: revert to the early-Sept version; everything worked again."],
    [fa.FaKey, "Budget & API keys", "Budget not reset (2 Oct), key stopped working (10 Oct), old terminals stayed unauthorised (13 Oct).", "Fix: cap raised; a new terminal session clears a stale key."],
  ];
  for (const [i, [ic, h, p, f]] of b3.entries()) {
    const x = 0.6 + i * 4.12;
    box(s, { x, y: 1.7, w: 3.9, h: 4.9, fill: { color: WHITE }, lineColor: LGREY, shadow: shadow(), objectName: "B3 " + h });
    await iconCircle(s, ic, x + 0.25, 1.9);
    T(s, h, { x: x + 1.0, y: 1.95, w: 2.75, h: 0.5, fontSize: 17, bold: true, valign: "middle" });
    T(s, [{ text: p, options: { fontSize: 13, breakLine: true } }, { text: f, options: { fontSize: 13, bold: true, color: RED } }], { x: x + 0.25, y: 2.75, w: 3.4, h: 3.7, paraSpaceAfter: 10 });
  }

  // B4
  s = pres.addSlide({ masterName: "BACKUP", sectionTitle: "Backup" });
  head(s, "B4 · More side views", "From the plotting-new-perspectives branch");
  [["stickfig_sv_D8_wide.png", "D8 double-bubble, wide-body"], ["stickfig_sv_cryo_input_H2.png", "Liquid-H₂ cryo tank"], ["stickfig_sv_cryo_input_CH4.png", "Liquid-CH₄ cryo tank"], ["stickfig_sv_default_regional.png", "Regional, Jet-A"]].forEach(([f, cap], i) => {
    const x = 1.2 + (i % 2) * 6.0, y = 1.6 + Math.floor(i / 2) * 2.7, w = 4.93;
    s.addImage({ path: "figures/" + f, x, y, w, h: w / 2.1429, altText: "TASOPT side view: " + cap });
    T(s, cap, { x, y: y + 2.32, w, h: 0.28, fontSize: 12, italic: true, color: GREY, align: "center" });
  });

  // B5
  s = pres.addSlide({ masterName: "BACKUP", sectionTitle: "Backup" });
  head(s, "B5 · More failures", "The ones that didn't make the main slides");
  arrow(s, 0.6, 1.96, 12.73, 1.96, { color: LGREY, width: 2 });
  [
    ["Sept · TOML I/O", "A reader nobody needed", "Haiku 4.5 wrote a TOML reader — Julia already parses TOML. Sonnet 5.0 then went in circles on the I/O architecture.", "\"The sheer volume of emoji should have told me.\" Compared against existing packages.", "Tight scoping; Haiku only for cheap, contained work"],
    ["Sept · cryo speed-up", "Relaxed tolerances", "Looser solver tolerances looked faster on paper but made TASOPT unstable.", "Instability in practice, despite good numbers on paper.", "Incremental, test-gated changes"],
    ["Nov · unit tests", "Helpers for everything", "Test agents pushed one-line, single-use calculations into new subfunctions.", "Code review; I cleaned them up by hand.", "code-guidelines rule: keep single-use operations inline"],
  ].forEach((c, i) => failCard(0.6 + i * 4.1, 3.9, 2.2, 4.55, ...c));

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})();
