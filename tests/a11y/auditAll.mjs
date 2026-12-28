import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = process.argv[2] || "http://127.0.0.1:3100";
const STRICT = process.argv.includes("--strict");

const CHROME_PATH = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));

if (!CHROME_PATH) {
  console.error("Chrome or Edge executable not found.");
  process.exit(1);
}

const axeSource = fs.readFileSync(
  path.join(process.cwd(), "node_modules", "axe-core", "axe.js"),
  "utf8"
);

const PORT = 9245;
const userDataDir = path.join(process.cwd(), ".next", "tmp-a11y-all-profile");
fs.mkdirSync(userDataDir, { recursive: true });

const ROUTES = [
  "/",
  "/trending",
  "/alternatives",
  "/alternatives/Notion",
  "/collections",
  "/collections?col=freelancers",
  "/areas",
  "/how",
  "/privacy",
  "/sitemap",
  "/repo/anomalyco/blood",
];

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const chrome = spawn(
  CHROME_PATH,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${userDataDir}`,
    "about:blank",
  ],
  { stdio: "ignore" }
);

async function waitForJson(url, retries = 40) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return res.json();
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const KEY_CODES = {
  Tab: 9,
  Enter: 13,
  Escape: 27,
  " ": 32,
  End: 35,
  Home: 36,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
};

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  async ready() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || "Eval error");
    }
    return res.result?.value;
  }
  async pressKey(key, modifiers = 0) {
    const vk = KEY_CODES[key] || 0;
    await this.send("Input.dispatchKeyEvent", {
      type: "rawKeyDown",
      key,
      code: key === " " ? "Space" : key,
      modifiers,
      windowsVirtualKeyCode: vk,
      nativeVirtualKeyCode: vk,
    });
    if (key === "Enter" || key === " ") {
      await this.send("Input.dispatchKeyEvent", {
        type: "char",
        text: key === "Enter" ? "\r" : " ",
        unmodifiedText: key === "Enter" ? "\r" : " ",
        windowsVirtualKeyCode: vk,
      });
    }
    await this.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key,
      code: key === " " ? "Space" : key,
      modifiers,
      windowsVirtualKeyCode: vk,
      nativeVirtualKeyCode: vk,
    });
  }
  close() {
    this.ws.close();
  }
}

async function runAxe(client) {
  await client.eval(axeSource);
  return client.eval(`
    axe.run(document, {
      runOnly: { type: 'tag', values: ${JSON.stringify(AXE_TAGS)} }
    }).then(r => ({
      passes: r.passes.length,
      violations: r.violations.map(v => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        count: v.nodes.length,
        samples: v.nodes.slice(0, 3).map(n => ({
          target: n.target.join(' '),
          html: n.html.slice(0, 140),
          summary: (n.failureSummary || '').replace(/\\s+/g, ' ').slice(0, 180)
        }))
      }))
    }))
  `);
}

let failures = 0;

try {
  const targets = await waitForJson(`http://127.0.0.1:${PORT}/json/list`);
  const pageTarget = targets.find((t) => t.type === "page") || targets[0];
  const client = new CdpClient(pageTarget.webSocketDebuggerUrl);
  await client.ready();
  await client.send("Page.enable");
  await client.send("Runtime.enable");
  await client.send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  console.log(`=== WCAG 2.2 AA AUDIT (${BASE_URL}) ===\n`);

  for (const theme of ["light", "dark"]) {
    console.log(`\n--- THEME: ${theme.toUpperCase()} ---`);
    await client.send("Page.navigate", { url: `${BASE_URL}/` });
    await new Promise((r) => setTimeout(r, 800));
    await client.eval(`localStorage.setItem('githunt:theme:v1', ${JSON.stringify(theme)})`);

    for (const route of ROUTES) {
      await client.send("Page.navigate", { url: `${BASE_URL}${route}` });
      await new Promise((r) => setTimeout(r, route === "/" ? 1500 : 1100));
      await client.eval(`
        document.documentElement.classList.toggle('dark', ${JSON.stringify(theme === "dark")});
      `);
      await new Promise((r) => setTimeout(r, 150));

      const axe = await runAxe(client);
      const extras = await client.eval(`
        (() => {
          const hasSkipLink = Boolean(document.querySelector('a[href="#main-content"]'));
          const hasMainId = Boolean(document.querySelector('main#main-content'));
          const hasFooter = Boolean(document.querySelector('footer'));
          const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => Number(h.tagName[1]));
          let skippedHeading = false;
          for (let i = 1; i < headings.length; i++) {
            if (headings[i] - headings[i - 1] > 1) skippedHeading = true;
          }
          const imgsWithoutAlt = [...document.querySelectorAll('img')].filter(img => !img.hasAttribute('alt')).length;
          return { hasSkipLink, hasMainId, hasFooter, skippedHeading, headings, imgsWithoutAlt };
        })()
      `);

      const status = axe.violations.length === 0 ? "PASS" : "FAIL";
      console.log(
        `[${status}] ${theme} ${route} | axe violations: ${axe.violations.length} (passes: ${axe.passes}) | skip:${extras.hasSkipLink} mainId:${extras.hasMainId} footer:${extras.hasFooter} skipH:${extras.skippedHeading} noAlt:${extras.imgsWithoutAlt}`
      );
      if (axe.violations.length > 0) {
        failures += axe.violations.length;
        for (const v of axe.violations) {
          console.log(`   - ${v.id} (${v.impact}, ${v.count} nodes): ${v.description}`);
          for (const s of v.samples) {
            console.log(`     * ${s.target} -> ${s.summary}`);
          }
        }
      }
      if (!extras.hasSkipLink || !extras.hasMainId || !extras.hasFooter || extras.skippedHeading || extras.imgsWithoutAlt > 0) {
        if (STRICT) failures += 1;
      }
    }
  }

  // --- KEYBOARD & INTERACTION CHECKS ---
  console.log("\n--- KEYBOARD & INTERACTION CHECKS ---");
  await client.eval(`localStorage.setItem('githunt:theme:v1', 'light')`);
  await client.send("Page.navigate", { url: `${BASE_URL}/` });
  await new Promise((r) => setTimeout(r, 1500));
  await client.eval(`document.documentElement.classList.remove('dark')`);

  const check = async (name, fn) => {
    try {
      const detail = await fn();
      console.log(`[PASS] ${name}${detail ? ` (${detail})` : ""}`);
    } catch (err) {
      failures += 1;
      console.log(`[FAIL] ${name}: ${err.message}`);
    }
  };

  // 1. Skip link on first Tab
  await check("Skip link first Tab -> #main-content", async () => {
    await client.eval(`document.body.focus(); window.scrollTo(0, 0);`);
    await client.pressKey("Tab");
    const active = await client.eval(`({ tag: document.activeElement?.tagName, href: document.activeElement?.getAttribute('href'), text: document.activeElement?.textContent?.trim() })`);
    if (active.href !== "#main-content") throw new Error(`Expected #main-content link, got ${JSON.stringify(active)}`);
    await client.pressKey("Enter");
    const after = await client.eval(`document.activeElement?.id || document.activeElement?.tagName`);
    if (after !== "main-content") throw new Error(`Expected focus on #main-content, got ${after}`);
    return active.text;
  });

  const waitForSelector = async (selector, timeoutMs = 4000) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const ok = await client.eval(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
      if (ok) return true;
      await new Promise((r) => setTimeout(r, 100));
    }
    return false;
  };

  // 2. LeftDrawer open, focus trap, Escape close, restore focus
  await check("LeftDrawer focus trap & Escape restore", async () => {
    await client.eval(`document.querySelector('button[aria-label="Open navigation menu"]').focus()`);
    await client.pressKey("Enter");
    if (!(await waitForSelector('[role="dialog"]'))) throw new Error("LeftDrawer dialog did not mount");
    await new Promise((r) => setTimeout(r, 250));
    const insideAfterOpen = await client.eval(`Boolean(document.activeElement?.closest('[role="dialog"]'))`);
    if (!insideAfterOpen) throw new Error("Focus did not move into LeftDrawer on open");
    // Shift+Tab from first element should wrap to last inside dialog
    await client.pressKey("Tab", 8);
    const insideAfterShiftTab = await client.eval(`Boolean(document.activeElement?.closest('[role="dialog"]'))`);
    if (!insideAfterShiftTab) throw new Error("Shift+Tab escaped LeftDrawer focus trap");
    await client.pressKey("Escape");
    await new Promise((r) => setTimeout(r, 200));
    const restored = await client.eval(`document.activeElement?.getAttribute('aria-label')`);
    if (restored !== "Open navigation menu") throw new Error(`Focus not restored to menu trigger, got ${restored}`);
    return "trapped & restored";
  });

  // 3. SearchModal open, combobox ArrowDown/Up, Escape restore, axe check
  await check("SearchModal combobox + focus trap + axe", async () => {
    await client.eval(`document.querySelector('button[aria-label^="Search ("]').focus()`);
    await client.pressKey("Enter");
    if (!(await waitForSelector('#modal-search-q'))) throw new Error("SearchModal dialog did not mount");
    await new Promise((r) => setTimeout(r, 250));
    const inputFocused = await client.eval(`document.activeElement?.id === 'modal-search-q'`);
    if (!inputFocused) throw new Error("SearchModal input did not receive focus");
    const axe = await runAxe(client);
    if (axe.violations.length > 0) {
      throw new Error(`SearchModal axe violations: ${axe.violations.map((v) => `${v.id}(${v.count}):${v.samples[0]?.target}`).join(", ")}`);
    }
    await client.pressKey("ArrowDown");
    const activeDesc = await client.eval(`document.getElementById('modal-search-q')?.getAttribute('aria-activedescendant')`);
    if (!activeDesc) throw new Error("ArrowDown did not set aria-activedescendant");
    await client.pressKey("Tab", 8);
    const stillInDialog = await client.eval(`Boolean(document.activeElement?.closest('[role="dialog"]'))`);
    if (!stillInDialog) throw new Error("Shift+Tab escaped SearchModal focus trap");
    await client.pressKey("Escape");
    await new Promise((r) => setTimeout(r, 200));
    const restored = await client.eval(`document.activeElement?.getAttribute('aria-label')`);
    if (!restored?.startsWith("Search (")) throw new Error(`Focus not restored to search trigger, got ${restored}`);
    return `activeDesc=${activeDesc}`;
  });

  // 4. SettingsModal open, focus trap, Escape restore, axe check
  await check("SettingsModal focus trap + Escape restore + axe", async () => {
    await client.eval(`document.querySelector('button[aria-label="Settings"]').focus()`);
    await client.pressKey("Enter");
    if (!(await waitForSelector('#settings-modal-title'))) throw new Error("SettingsModal dialog did not mount");
    await new Promise((r) => setTimeout(r, 250));
    const inside = await client.eval(`Boolean(document.activeElement?.closest('[role="dialog"]'))`);
    if (!inside) throw new Error("Focus did not move into SettingsModal");
    const axe = await runAxe(client);
    if (axe.violations.length > 0) {
      throw new Error(`SettingsModal axe violations: ${axe.violations.map((v) => `${v.id}(${v.count}):${v.samples[0]?.target}`).join(", ")}`);
    }
    const themePressed = await client.eval(`document.querySelectorAll('[role="dialog"] [aria-pressed]').length`);
    if (themePressed < 3) throw new Error(`Expected 3 aria-pressed theme buttons, got ${themePressed}`);
    await client.pressKey("Tab", 8);
    const stillInside = await client.eval(`Boolean(document.activeElement?.closest('[role="dialog"]'))`);
    if (!stillInside) throw new Error("Shift+Tab escaped SettingsModal");
    await client.pressKey("Escape");
    await new Promise((r) => setTimeout(r, 200));
    const restored = await client.eval(`document.activeElement?.getAttribute('aria-label')`);
    if (restored !== "Settings") throw new Error(`Focus not restored to Settings trigger, got ${restored}`);
    return "ok";
  });

  // 5. NewsletterModal open, focus trap, Escape restore, axe check
  await check("NewsletterModal focus trap + Escape restore + axe", async () => {
    await client.eval(`document.querySelector('button[aria-label="Newsletter"]').focus()`);
    await client.pressKey("Enter");
    if (!(await waitForSelector('#newsletter-modal-title'))) throw new Error("NewsletterModal dialog did not mount");
    await new Promise((r) => setTimeout(r, 250));
    const inside = await client.eval(`Boolean(document.activeElement?.closest('[role="dialog"]'))`);
    if (!inside) throw new Error("Focus did not move into NewsletterModal");
    const axe = await runAxe(client);
    if (axe.violations.length > 0) {
      throw new Error(`NewsletterModal axe violations: ${axe.violations.map((v) => `${v.id}(${v.count}):${v.samples[0]?.target}`).join(", ")}`);
    }
    await client.pressKey("Escape");
    await new Promise((r) => setTimeout(r, 200));
    const restored = await client.eval(`document.activeElement?.getAttribute('aria-label')`);
    if (restored !== "Newsletter") throw new Error(`Focus not restored to Newsletter trigger, got ${restored}`);
    return "ok";
  });

  // 6. Directory Sort dropdown keyboard navigation
  await check("Sort radiogroup keyboard nav & Escape restore", async () => {
    const ok = await client.eval(`
      (() => {
        const btn = [...document.querySelectorAll('button')].find(b => /^Sort:/.test((b.textContent || '').trim()));
        if (!btn) return false;
        btn.focus();
        return true;
      })()
    `);
    if (!ok) throw new Error("Sort button not found");
    await client.pressKey("Enter");
    await new Promise((r) => setTimeout(r, 200));
    const focusedRole = await client.eval(`document.activeElement?.getAttribute('role')`);
    if (focusedRole !== "radio") throw new Error(`Expected focus on radio option, got ${focusedRole}`);
    await client.pressKey("ArrowDown");
    const nextText = await client.eval(`document.activeElement?.textContent?.trim()`);
    await client.pressKey("Escape");
    await new Promise((r) => setTimeout(r, 150));
    const rest = await client.eval(`({ tag: document.activeElement?.tagName, label: document.activeElement?.getAttribute('aria-label'), text: (document.activeElement?.textContent || '').trim(), expanded: document.activeElement?.getAttribute('aria-expanded') })`);
    if (!rest.text.startsWith("Sort:")) throw new Error(`Focus not restored to Sort button, got ${JSON.stringify(rest)}`);
    return `moved to ${nextText}`;
  });

  // 7. AlternativesSearchBand marquee pause control & reduced-motion
  await check("Marquee pause button & reduced-motion preference", async () => {
    const btnFound = await client.eval(`
      (() => {
        const btn = document.querySelector('#search-band button[aria-pressed]');
        if (!btn) return null;
        return { label: btn.getAttribute('aria-label'), pressed: btn.getAttribute('aria-pressed') };
      })()
    `);
    if (!btnFound) throw new Error("Marquee pause/play toggle button not found");
    await client.eval(`document.querySelector('#search-band button[aria-pressed]').click()`);
    const afterClick = await client.eval(`
      (() => {
        const track = document.querySelector('.githunt-marquee-track');
        return getComputedStyle(track).animationPlayState;
      })()
    `);
    if (afterClick !== "paused") throw new Error(`Expected paused after toggle, got ${afterClick}`);

    await client.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    const reducedAnim = await client.eval(`getComputedStyle(document.querySelector('.githunt-marquee-track')).animationName`);
    if (reducedAnim !== "none") throw new Error(`Expected animationName=none under prefers-reduced-motion, got ${reducedAnim}`);
    await client.send("Emulation.setEmulatedMedia", { features: [] });
    return `paused=${afterClick}, reduced=${reducedAnim}`;
  });

  // 8. ShareMenu keyboard navigation on /repo/anomalyco/blood
  await check("ShareMenu arrow key nav & Escape restore", async () => {
    await client.send("Page.navigate", { url: `${BASE_URL}/repo/anomalyco/blood` });
    await new Promise((r) => setTimeout(r, 1200));
    const btnExists = await client.eval(`Boolean(document.querySelector('button[aria-label="Share"]'))`);
    if (!btnExists) throw new Error("Share button not found");
    await client.eval(`document.querySelector('button[aria-label="Share"]').focus()`);
    await client.pressKey("Enter");
    if (!(await waitForSelector('[role="menu"]'))) throw new Error("ShareMenu did not open");
    await new Promise((r) => setTimeout(r, 200));
    const role1 = await client.eval(`document.activeElement?.getAttribute('role')`);
    if (role1 !== "menuitem") throw new Error(`Expected focus on menuitem, got ${role1}`);
    const first = await client.eval(`document.activeElement?.textContent?.trim()`);
    await client.pressKey("ArrowDown");
    const second = await client.eval(`document.activeElement?.textContent?.trim()`);
    if (first === second) throw new Error("ArrowDown did not move focus to next menuitem");
    await client.pressKey("Escape");
    await new Promise((r) => setTimeout(r, 150));
    const restored = await client.eval(`document.activeElement?.getAttribute('aria-label')`);
    if (restored !== "Share") throw new Error(`Focus not restored to Share button, got ${restored}`);
    return `${first} -> ${second}`;
  });

  // 9. HomeHero combobox axe check when open
  await check("HomeHero combobox open axe check", async () => {
    await client.send("Page.navigate", { url: `${BASE_URL}/` });
    await new Promise((r) => setTimeout(r, 1500));
    await client.eval(`
      const input = document.getElementById('home-search-q');
      input.focus();
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'no');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    `);
    await new Promise((r) => setTimeout(r, 300));
    const expanded = await client.eval(`document.getElementById('home-search-q')?.getAttribute('aria-expanded')`);
    if (expanded !== "true") throw new Error(`Expected aria-expanded=true, got ${expanded}`);
    const axe = await runAxe(client);
    if (axe.violations.length > 0) {
      throw new Error(`HomeHero combobox axe violations: ${axe.violations.map((v) => `${v.id}(${v.count})`).join(", ")}`);
    }
    await client.pressKey("ArrowDown");
    const activeDesc = await client.eval(`document.getElementById('home-search-q')?.getAttribute('aria-activedescendant')`);
    if (!activeDesc) throw new Error("ArrowDown did not set aria-activedescendant on HomeHero");
    await client.pressKey("Escape");
    return `activeDesc=${activeDesc}`;
  });

  // 10. Touch target size check on / and /areas (desktop + mobile)
  await check("Minimum 24x24px target sizes (mobile 390x844)", async () => {
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    const smallTargets = [];
    for (const r of ["/", "/areas", "/collections"]) {
      await client.send("Page.navigate", { url: `${BASE_URL}${r}` });
      await new Promise((s) => setTimeout(s, 1000));
      const found = await client.eval(`
        (() => {
          const els = [...document.querySelectorAll('a, button, input, select, textarea, summary, [role="button"]')];
          const bad = [];
          for (const el of els) {
            if (el.closest('[aria-hidden="true"]')) continue;
            if (el.classList.contains('sr-only')) continue;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
            if (el.tagName === 'A' && style.display === 'inline') continue; // inline prose link exception
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.width < 24 || rect.height < 24) {
              bad.push({ tag: el.tagName, text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30), w: Math.round(rect.width), h: Math.round(rect.height) });
            }
          }
          return bad;
        })()
      `);
      for (const item of found) smallTargets.push({ route: r, ...item });
    }
    if (smallTargets.length > 0) {
      throw new Error(`${smallTargets.length} targets <24x24px: ${JSON.stringify(smallTargets.slice(0, 8))}`);
    }
    return "all >= 24x24px";
  });

  console.log(`\n=== SUMMARY: ${failures} failure(s) ===`);
  client.close();
  if (STRICT && failures > 0) process.exitCode = 1;
} finally {
  chrome.kill();
  try {
    fs.rmSync(userDataDir, { recursive: true, force: true });
  } catch {
    // ignore cleanup race on Windows
  }
}
