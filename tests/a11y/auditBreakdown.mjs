import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const TARGET_URL = process.argv[2] || "http://localhost:3000/repo/anomalyco/blood";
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

const PORT = 9234;
const userDataDir = path.join(process.cwd(), ".next", "tmp-a11y-profile");
fs.mkdirSync(userDataDir, { recursive: true });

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
  async pressKey(key, code = key) {
    const vk =
      key === "Enter" ? 13 : key === " " ? 32 : key === "ArrowRight" ? 39 : key === "ArrowLeft" ? 37 : key === "Home" ? 36 : key === "End" ? 35 : 0;
    await this.send("Input.dispatchKeyEvent", {
      type: "rawKeyDown",
      key,
      code,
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
      code,
      windowsVirtualKeyCode: vk,
      nativeVirtualKeyCode: vk,
    });
  }
  close() {
    this.ws.close();
  }
}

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

  await client.send("Page.navigate", { url: TARGET_URL });
  // Wait for client hydration and GitHub signals fetch to settle
  await new Promise((r) => setTimeout(r, 4500));

  // Open Full Breakdown using keyboard (Enter on trigger button)
  const triggerExists = await client.eval(`
    (() => {
      const btn = [...document.querySelectorAll('button')].find(b => /full breakdown/i.test(b.textContent || ''));
      if (!btn) return false;
      btn.focus();
      return document.activeElement === btn;
    })()
  `);
  assert.equal(triggerExists, true, "Full breakdown toggle button must exist and be focusable");
  await client.pressKey("Enter");
  await new Promise((r) => setTimeout(r, 600));

  // Assert expanded and inspect semantic structure
  const semantics = await client.eval(`
    (() => {
      const section = document.querySelector('section[aria-label="Full breakdown"]');
      const toc = section?.querySelector('nav[aria-label="On this page"]');
      const tocLinks = [...(toc?.querySelectorAll('a[href^="#"]') || [])].map(a => a.getAttribute('href'));
      const headings = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map(h => Number(h.tagName.slice(1)));
      let skipped = false;
      for (let i = 1; i < headings.length; i++) {
        if (headings[i] - headings[i - 1] > 1) skipped = true;
      }
      const keyFactsDl = section?.querySelector('#key-facts')?.closest('section')?.querySelector('dl');
      const techStackDl = section?.querySelector('#tech-stack')?.closest('section')?.querySelector('dl');
      const useCasesUl = section?.querySelector('#use-cases')?.closest('section')?.querySelector('ul');
      const quickStartOl = section?.querySelector('#quick-start')?.closest('section')?.querySelector('ol');
      const faqDetails = [...(section?.querySelectorAll('#faq ~ div details') || [])];
      const codePres = [...(section?.querySelectorAll('pre[tabindex="0"]') || [])];
      const anchorLinks = [...(section?.querySelectorAll('h2 a[href^="#"]') || [])].map(a => ({
        label: a.getAttribute('aria-label'),
        glyphHidden: a.querySelector('[aria-hidden="true"]')?.textContent?.trim() === '#',
      }));
      const tabs = [...(section?.querySelectorAll('[role="tab"]') || [])].map(t => ({
        text: t.textContent?.trim(),
        selected: t.getAttribute('aria-selected'),
      }));
      const liveRegion = section?.querySelector('[aria-live="polite"]');
      return {
        tocLinks,
        skippedHeading: skipped,
        headingsSample: headings.slice(0, 12),
        hasKeyFactsDl: Boolean(keyFactsDl),
        hasTechStackDl: Boolean(techStackDl),
        hasUseCasesUl: Boolean(useCasesUl),
        hasQuickStartOl: Boolean(quickStartOl),
        faqCount: faqDetails.length,
        codePreCount: codePres.length,
        anchorLinks,
        tabs,
        hasLiveRegion: Boolean(liveRegion),
        breakdownText: section?.innerText?.slice(0, 2600) || '',
      };
    })()
  `);
  console.log("SEMANTICS:", JSON.stringify({ ...semantics, breakdownText: undefined }, null, 2));
  assert.ok(semantics.tocLinks.length >= 4, "Sticky TOC must link to breakdown sections");
  assert.equal(semantics.skippedHeading, false, `Heading hierarchy must never skip levels: ${semantics.headingsSample}`);
  assert.equal(semantics.hasKeyFactsDl, true, "Key Facts must use <dl>");
  assert.equal(semantics.hasTechStackDl, true, "Tech Stack must use <dl>");
  assert.equal(semantics.hasUseCasesUl, true, "Use Cases must use <ul>");
  assert.equal(semantics.hasQuickStartOl, true, "Quick Start steps must use <ol>");
  assert.ok(semantics.faqCount >= 2, "FAQ must use native <details>/<summary>");
  assert.ok(semantics.codePreCount >= 1, "Code blocks must be keyboard-scrollable <pre tabindex='0'>");
  assert.equal(semantics.hasLiveRegion, true, "Copy button must provide aria-live='polite' status region");
  for (const a of semantics.anchorLinks) {
    assert.ok(a.label && a.glyphHidden, `Anchor link must hide # and expose aria-label: ${JSON.stringify(a)}`);
  }

  // Keyboard navigation: Quick Start tabs (ArrowRight / ArrowLeft) if > 1 tab
  if (semantics.tabs.length > 1) {
    await client.eval(`document.querySelector('section[aria-label="Full breakdown"] [role="tab"][aria-selected="true"]').focus()`);
    await client.pressKey("ArrowRight");
    const afterRight = await client.eval(`document.querySelector('section[aria-label="Full breakdown"] [role="tab"][aria-selected="true"]')?.textContent?.trim()`);
    assert.notEqual(afterRight, semantics.tabs[0].text, "ArrowRight must activate next Quick Start tab");
    await client.pressKey("ArrowLeft");
    const afterLeft = await client.eval(`document.querySelector('section[aria-label="Full breakdown"] [role="tab"][aria-selected="true"]')?.textContent?.trim()`);
    assert.equal(afterLeft, semantics.tabs[0].text, "ArrowLeft must return to first Quick Start tab");
    console.log("KEYBOARD TABS: PASS (", semantics.tabs[0].text, "->", afterRight, "->", afterLeft, ")");
  }

  // Keyboard navigation: Copy button + aria-live="polite" announcement
  await client.eval(`document.querySelector('section[aria-label="Full breakdown"] button[aria-label^="Copy "]').focus()`);
  await client.pressKey("Enter");
  await new Promise((r) => setTimeout(r, 250));
  const copyStatus = await client.eval(`
    (() => {
      const status = document.querySelector('section[aria-label="Full breakdown"] [aria-live="polite"]')?.textContent?.trim();
      const btnText = document.querySelector('section[aria-label="Full breakdown"] button[aria-label^="Copy "]')?.textContent?.trim();
      return { status, btnText };
    })()
  `);
  assert.match(copyStatus.status || "", /copied/i, "aria-live region must announce Copied");
  console.log("KEYBOARD COPY: PASS", copyStatus);

  // Keyboard navigation: Native FAQ <details>/<summary>
  await client.eval(`document.querySelector('section[aria-label="Full breakdown"] summary').focus()`);
  await client.pressKey("Enter");
  const faqOpened = await client.eval(`document.querySelector('section[aria-label="Full breakdown"] details')?.open === true`);
  assert.equal(faqOpened, true, "Enter on <summary> must open native FAQ <details>");
  console.log("KEYBOARD FAQ: PASS");

  // Run axe-core WCAG 2.2 AA inside the expanded Full Breakdown region AND full page
  await client.eval(axeSource);
  const axeResult = await client.eval(`
    axe.run(document.querySelector('section[aria-label="Full breakdown"]'), {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
    }).then(r => ({
      passes: r.passes.length,
      violations: r.violations.map(v => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        nodes: v.nodes.map(n => ({ target: n.target, html: n.html.slice(0, 140), summary: n.failureSummary }))
      }))
    }))
  `);
  console.log("AXE BREAKDOWN:", JSON.stringify(axeResult, null, 2));
  assert.equal(
    axeResult.violations.length,
    0,
    `Expected 0 WCAG 2.2 AA violations in Full Breakdown, got ${axeResult.violations.length}`
  );

  // Also check full page WCAG 2.2 AA so we catch any surrounding issues
  const axePage = await client.eval(`
    axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
    }).then(r => ({
      passes: r.passes.length,
      violations: r.violations.map(v => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.length,
        sample: v.nodes[0]?.html?.slice(0, 120),
        summary: v.nodes[0]?.failureSummary,
      }))
    }))
  `);
  console.log("AXE FULL PAGE:", JSON.stringify(axePage, null, 2));

  console.log("\n=== LIVE BREAKDOWN PREVIEW (anomalyco/blood) ===\n" + semantics.breakdownText);
  client.close();
} finally {
  chrome.kill();
  try {
    fs.rmSync(userDataDir, { recursive: true, force: true });
  } catch {
    // ignore cleanup race on Windows
  }
}
