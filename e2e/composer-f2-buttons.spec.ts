/**
 * F2, button emphasis, in the default build (docs/repositioning/d1-publication/f2/F2.md). The shadcn/ui catalog used
 * to carry three values for Button's six variants, so outline, secondary and destructive were drawn alike, ghost and
 * link alike, and a dialog's trigger and confirm had no emphasis to draw. F2 carries each of the six one to one, the
 * trigger's from the Button inside it, and the confirm's from the alert-dialog's declared `actionVariant`.
 *
 * Checked here as a person sees it, in Chromium: the colours actually painted on Preview's canvas, in its light and
 * dark modes, on a page, on a card and in a dialog; the contrast of each label against what is painted behind it
 * (4.5:1), by computation and by axe; the keyboard focus ring (2px, 2px off the button, 3:1 against the gap and against
 * the surface around it); and that a press still dispatches what it did. The six appear together in no shipped
 * example, so a project file brings three, the way a teammate's project or a model's screen would.
 *
 * This is browser emulation, not a device and not a screen reader: the manual Safari, iOS and VoiceOver scripts carry
 * those checks, and none of them has been run here.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { newProject } from "./support/composer-browser";
import { whatIsCut } from "./support/fit";

const CANVAS = '[data-project-canvas="composer"]';
const REFERENCE = fileURLToPath(new URL("../apps/composer/shadcn-v3-project/", import.meta.url));
/** The contract's six variants, and the name each button carries in the fixtures. */
const SIX = ["default", "secondary", "outline", "destructive", "ghost", "link"] as const;
const label = (variant: string) => `${variant[0]!.toUpperCase()}${variant.slice(1)} action`;
const six = () => SIX.map((variant) => ({ component: "button", props: { variant }, text: label(variant) }));

/** The shipped shadcn/ui project, plus the six buttons on a page (a form), on a card, and in a dialog's footer. */
function sixButtonProject(): Record<string, unknown> {
  const contract = JSON.parse(readFileSync(`${REFERENCE}shadcn-ui.dspack.json`, "utf8")) as Record<string, any>;
  const profile = JSON.parse(readFileSync(`${REFERENCE}shadcn-v3.profile.json`, "utf8")) as Record<string, unknown>;
  const copyOf = (id: string, as: string, name: string) => {
    const copy = JSON.parse(JSON.stringify(contract.examples.find((e: any) => e.id === id)));
    copy.id = as;
    copy.name = name;
    return copy;
  };
  const onPage = copyOf("ex.expense-report-form", "ex.f2-page", "Six buttons on a page");
  onPage.surface.root.children = [...onPage.surface.root.children.filter((c: any) => c.component !== "button"), ...six()];
  const onCard = copyOf("ex.order-detail-summary", "ex.f2-card", "Six buttons on a card");
  onCard.surface.root.children.find((c: any) => c.component === "card-footer").children = six();
  const inDialog = copyOf("ex.invite-teammates-dialog", "ex.f2-dialog", "Six buttons in a dialog");
  const content = inDialog.surface.root.children.find((c: any) => c.component === "dialog-content");
  const footer = content.children.find((c: any) => c.component === "dialog-footer");
  footer.children = [...footer.children.filter((c: any) => c.component !== "button"), ...six()];
  contract.examples = [...contract.examples, onPage, onCard, inDialog];
  return { composerProjectExport: "0.1", exportedAt: new Date(0).toISOString(), name: "Six buttons", description: "Every Button variant the shadcn/ui catalog declares.", previewRegistry: "shadcn", contract, profile };
}

async function openPreview(page: Page) {
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("registry-shadcn").click();
}

async function importSix(page: Page, size = { width: 1440, height: 900 }) {
  await page.setViewportSize(size);
  await page.goto("/");
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("import-project-input").setInputFiles({ name: "buttons.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(sixButtonProject()), "utf8") });
  await expect(page.getByTestId("project-context")).toContainText("Six buttons");
  await openPreview(page);
}

async function shipped(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await newProject(page, "shadcn", "Buttons");
  await openPreview(page);
}

async function show(page: Page, surface: string, button: string): Promise<Locator> {
  await page.getByTestId(`surface-${surface}`).click();
  const canvas = page.locator(CANVAS);
  await expect(canvas.getByRole("button", { name: button, exact: true })).toBeVisible();
  return canvas;
}

/** Switch Preview's canvas to the given mode (the toggle reads "canvas: light" or "canvas: dark"). */
async function canvasMode(page: Page, mode: "light" | "dark") {
  const toggle = page.getByRole("button", { name: /^canvas: (light|dark)$/ });
  if ((await toggle.textContent())?.trim() !== `canvas: ${mode}`) await toggle.click();
  await expect(toggle).toHaveText(`canvas: ${mode}`);
}

/**
 * What is painted for one button: its fill and ink as the browser composites them (a translucent fill over whatever
 * is behind it), the surface around it, the contrast of its label, its size, and its focus ring when it has one. Every
 * colour is read back from a canvas pixel, so oklch, color-mix and alpha all resolve to what is on screen.
 */
function painted(button: Locator) {
  return button.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((a) => a.finished.catch(() => undefined)));
    const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
    const rgba = (css: string): Rgba => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "rgba(0,0,0,0)";
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      // Un-premultiplied by the canvas already; alpha as 0..1.
      return [r!, g!, b!, a! / 255];
    };
    const over = (top: Rgba, under: Rgba): Rgba => {
      const a = top[3] + under[3] * (1 - top[3]);
      if (a === 0) return [0, 0, 0, 0];
      const mix = (i: 0 | 1 | 2) => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a;
      return [mix(0), mix(1), mix(2), a];
    };
    /** The opaque colour painted behind `from`'s own content: its backgrounds and its ancestors', composited. */
    const behind = (from: Element | null): Rgba => {
      const layers: Rgba[] = [];
      for (let n: Element | null = from; n; n = n.parentElement) {
        const c = rgba(getComputedStyle(n).backgroundColor);
        if (c[3] > 0) layers.push(c);
        if (c[3] === 1) break;
      }
      let out: Rgba = [255, 255, 255, 1];
      for (const layer of layers.reverse()) out = over(layer, out);
      return out;
    };
    const lum = (c: Rgba) => {
      const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
    };
    const ratio = (a: Rgba, b: Rgba) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
      return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
    };
    const hex = (c: Rgba) => `#${[c[0], c[1], c[2]].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

    const cs = getComputedStyle(el);
    const fill = behind(el);
    const surface = behind(el.parentElement);
    const ink = over(rgba(cs.color), fill);
    // The ring: box-shadows with no offset and no blur. Tailwind draws the offset gap as one (its spread is the
    // offset) and the ring as another (its spread is offset + width).
    const rings = cs.boxShadow
      .split(/,(?![^(]*\))/)
      .map((s) => s.trim().match(/^(.*?)\s(-?[\d.]+)px\s(-?[\d.]+)px\s(-?[\d.]+)px\s(-?[\d.]+)px$/))
      .filter((m): m is RegExpMatchArray => !!m && Number(m[2]) === 0 && Number(m[3]) === 0 && Number(m[4]) === 0 && Number(m[5]) > 0 && rgba(m[1]!)[3] > 0)
      .map((m) => ({ spread: Number(m[5]), colour: over(rgba(m[1]!), surface) }))
      .sort((a, b) => a.spread - b.spread);
    const gap = rings[0];
    const ring = rings[1];
    const box = el.getBoundingClientRect();
    return {
      tag: el.tagName,
      type: el.getAttribute("type"),
      fill: hex(fill),
      ink: hex(ink),
      surface: hex(surface),
      filled: ratio(fill, surface) > 1.02,
      border: Number.parseFloat(cs.borderTopWidth) > 0 ? hex(over(rgba(cs.borderTopColor), surface)) : null,
      underline: cs.textDecorationLine.includes("underline"),
      text: ratio(ink, fill),
      width: Math.round(box.width),
      height: Math.round(box.height),
      opacity: cs.opacity,
      pointerEvents: cs.pointerEvents,
      outline: cs.outlineStyle,
      focus: ring && gap ? { gap: gap.spread, width: ring.spread - gap.spread, ringVsGap: ratio(ring.colour, gap.colour), ringVsSurface: ratio(ring.colour, surface), ring: hex(ring.colour) } : null,
      focusVisible: el.matches(":focus-visible"),
    };
  });
}

/** The theme's tokens as painted on this canvas, composited over the page. */
const tokens = (canvas: Locator) =>
  canvas.evaluate((root) => {
    const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
    const host = root.querySelector("[data-a2ui-component]")?.parentElement ?? root;
    const hex = (css: string) => {
      const p = document.createElement("span");
      p.style.backgroundColor = css;
      host.appendChild(p);
      const resolved = getComputedStyle(p).backgroundColor;
      p.remove();
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = resolved;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return `#${[r!, g!, b!].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
    };
    return { primary: hex("var(--primary)"), secondary: hex("var(--secondary)"), destructive: hex("var(--destructive)"), background: hex("var(--background)"), card: hex("var(--card)"), foreground: hex("var(--foreground)") };
  });

const contrastByAxe = async (page: Page) =>
  (await new AxeBuilder({ page }).include(`${CANVAS} button`).withRules(["color-contrast"]).analyze()).violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html} ${n.failureSummary?.split("\n").pop()?.trim()}`));

/** Move keyboard focus onto `button`, by the keyboard: `:focus-visible` is what a keyboard user gets. */
async function tabTo(page: Page, button: Locator) {
  await button.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
}

const PLACES = [
  ["a page", "ex.f2-page"],
  ["a card", "ex.f2-card"],
  ["a dialog", "ex.f2-dialog"],
] as const;

for (const mode of ["light", "dark"] as const) {
  for (const [place, surface] of PLACES) {
    test(`the six variants on ${place}, canvas ${mode}: six different buttons, each label 4.5:1 on what is painted behind it`, async ({ page }) => {
      await importSix(page);
      await canvasMode(page, mode);
      const canvas = await show(page, surface, label("default"));
      const theme = await tokens(canvas);
      const looks: Record<string, Awaited<ReturnType<typeof painted>>> = {};
      for (const variant of SIX) looks[variant] = await painted(canvas.getByRole("button", { name: label(variant), exact: true }));

      // Six different drawings.
      expect(new Set(Object.values(looks).map((l) => `${l.fill}|${l.ink}|${l.border}|${l.underline}|${l.filled}`)).size).toBe(6);
      // Each is shadcn/ui's own treatment, in the theme's own colours.
      expect(looks.default!.fill).toBe(theme.primary);
      expect(looks.secondary!.fill).toBe(theme.secondary);
      expect(looks.outline!.border).not.toBeNull();
      // In the light theme, the canvas colour: shadcn/ui's fill for it. In the dark theme the outline has no fill of
      // its own and shows what it is on: the card on a card, which is lighter than the dark canvas ("Download invoice",
      // below, was a well darker than its card); the panel in a dialog; and on a page whatever the page paints, which
      // in Preview is Composer's own dark canvas, a shade off the theme's.
      if (mode === "light") expect(looks.outline!.fill).toBe(theme.background);
      else {
        expect(looks.outline!.filled).toBe(false);
        expect(looks.outline!.fill).toBe(looks.outline!.surface);
        if (place === "a card") expect(looks.outline!.fill).toBe(theme.card);
        if (place === "a dialog") expect(looks.outline!.fill).toBe(theme.background);
      }
      expect(looks.destructive!.filled).toBe(true);
      expect(looks.destructive!.fill).not.toBe(looks.default!.fill);
      expect(looks.destructive!.fill).not.toBe(looks.secondary!.fill);
      if (mode === "light") expect(looks.destructive!.fill).toBe(theme.destructive);
      else expect(looks.destructive!.fill).not.toBe(theme.destructive); // softened, so its white label reads
      expect(looks.ghost!.filled).toBe(false);
      expect(looks.ghost!.border).toBeNull();
      expect(looks.ghost!.underline).toBe(false);
      expect(looks.link!.filled).toBe(false);
      expect(looks.link!.border).toBeNull();
      expect(looks.link!.ink).toBe(theme.primary);

      // Every label reads: 4.5:1 against what is painted behind it, by computation and by axe.
      for (const variant of SIX) expect(looks[variant]!.text, `${variant} label on ${place}, ${mode}`).toBeGreaterThanOrEqual(4.5);
      expect(await contrastByAxe(page)).toEqual([]);

      // A link-styled button is still a button, with the whole of a button's target.
      for (const variant of SIX) {
        expect(looks[variant]!.tag).toBe("BUTTON");
        expect(looks[variant]!.type).toBe("button");
        expect(looks[variant]!.height, `${variant} height`).toBe(36);
        expect(looks[variant]!.width, `${variant} width`).toBeGreaterThanOrEqual(44);
      }
    });

    test(`keyboard focus on ${place}, canvas ${mode}: a 2px ring, 2px off the button, 3:1 against the gap and the surface`, async ({ page }) => {
      await importSix(page);
      await canvasMode(page, mode);
      const canvas = await show(page, surface, label("default"));
      for (const variant of SIX) {
        const button = canvas.getByRole("button", { name: label(variant), exact: true });
        await tabTo(page, button);
        const look = await painted(button);
        expect(look.focusVisible, `${variant}: keyboard focus`).toBe(true);
        expect(look.outline, `${variant}: the ring replaces the outline`).toBe("none");
        expect(look.focus, `${variant}: a ring is drawn`).not.toBeNull();
        expect(look.focus!.width, `${variant}: ring width`).toBe(2);
        expect(look.focus!.gap, `${variant}: ring offset`).toBe(2);
        expect(look.focus!.ringVsGap, `${variant}: ring against the gap`).toBeGreaterThanOrEqual(3);
        expect(look.focus!.ringVsSurface, `${variant}: ring against the surface`).toBeGreaterThanOrEqual(3);
      }
    });
  }

  test(`hover, canvas ${mode}: each of the six answers the pointer, and its label still reads`, async ({ page }) => {
    await importSix(page);
    await canvasMode(page, mode);
    const canvas = await show(page, "ex.f2-card", label("default"));
    for (const variant of SIX) {
      const button = canvas.getByRole("button", { name: label(variant), exact: true });
      await page.mouse.move(0, 0);
      const rest = await painted(button);
      await button.hover();
      const hover = await painted(button);
      expect(`${hover.fill}|${hover.ink}|${hover.underline}`, `${variant} hover`).not.toBe(`${rest.fill}|${rest.ink}|${rest.underline}`);
      expect(hover.text, `${variant} label under the pointer`).toBeGreaterThanOrEqual(4.5);
    }
  });

  test(`shipped confirmations, canvas ${mode}: the delete triggers and confirms are destructive, Cancel is outlined, and all read`, async ({ page }) => {
    await shipped(page);
    await canvasMode(page, mode);
    for (const [surface, trigger, confirm, cancel] of [
      ["ex.delete-account-confirmation", "Delete account", "Delete account", "Cancel"],
      ["ex.delete-project-confirmation", "Delete project", "Delete project and all data", "Keep project"],
    ] as const) {
      const canvas = await show(page, surface, cancel);
      const alert = canvas.getByRole("alertdialog");
      const opener = canvas.locator('button[aria-haspopup="dialog"]');
      await expect(opener).toHaveText(trigger);
      const [t, c, k] = [await painted(opener), await painted(alert.getByRole("button", { name: confirm, exact: true })), await painted(alert.getByRole("button", { name: cancel, exact: true }))];
      const theme = await tokens(canvas);
      for (const [what, look] of [["trigger", t], ["confirm", c]] as const) {
        expect(look.filled, `${surface} ${what} is filled`).toBe(true);
        expect(look.fill, `${surface} ${what} is not the primary`).not.toBe(theme.primary);
        expect(look.fill, `${surface} ${what} is not the secondary`).not.toBe(theme.secondary);
        expect(look.text, `${surface} ${what} label`).toBeGreaterThanOrEqual(4.5);
      }
      expect(t.fill).toBe(c.fill);
      if (mode === "light") expect(c.fill).toBe(theme.destructive);
      expect(k.border, `${surface} cancel is outlined`).not.toBeNull();
      expect(k.fill).toBe(theme.background);
      expect(k.text).toBeGreaterThanOrEqual(4.5);
      expect(await contrastByAxe(page)).toEqual([]);
    }
  });

  test(`shipped triggers and buttons, canvas ${mode}: Invite people is the primary; Download invoice is outlined and Start a return secondary`, async ({ page }) => {
    await shipped(page);
    await canvasMode(page, mode);
    let canvas = await show(page, "ex.invite-teammates-dialog", "Invite people");
    let theme = await tokens(canvas);
    const invite = await painted(canvas.getByRole("button", { name: "Invite people", exact: true }));
    expect(invite.fill).toBe(theme.primary);
    expect(invite.text).toBeGreaterThanOrEqual(4.5);
    // Its close control stays outlined, and its action stays the primary.
    expect((await painted(canvas.getByRole("button", { name: "Cancel", exact: true }))).border).not.toBeNull();
    expect((await painted(canvas.getByRole("button", { name: "Send invitations" }))).fill).toBe(theme.primary);

    canvas = await show(page, "ex.order-detail-summary", "Download invoice");
    theme = await tokens(canvas);
    const [invoice, ret] = [await painted(canvas.getByRole("button", { name: "Download invoice" })), await painted(canvas.getByRole("button", { name: "Start a return" }))];
    expect(invoice.border).not.toBeNull();
    expect(invoice.fill).toBe(theme.card);
    expect(ret.fill).toBe(theme.secondary);
    expect(ret.border).toBeNull();
    expect(await contrastByAxe(page)).toEqual([]);
  });
}

test("a press does what it did: the destructive confirm dispatches the dialog's own action, by the keyboard too; the trigger and Cancel dispatch nothing", async ({ page }) => {
  await shipped(page);
  const canvas = await show(page, "ex.delete-account-confirmation", "Cancel");
  const alert = canvas.getByRole("alertdialog");
  await canvas.locator('button[aria-haspopup="dialog"]').click();
  await alert.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByTestId("action-log")).toHaveCount(0);
  const confirm = alert.getByRole("button", { name: "Delete account", exact: true });
  await tabTo(page, confirm);
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("action-log")).toHaveText("actions dispatched: delete_account");
});

test("a link-styled button is pressed like any other, by pointer and by keyboard, and underlines under the pointer", async ({ page }) => {
  await importSix(page);
  const canvas = await show(page, "ex.f2-card", label("link"));
  const link = canvas.getByRole("button", { name: label("link"), exact: true });
  await expect(canvas.getByRole("link")).toHaveCount(0);
  await page.mouse.move(0, 0);
  expect((await painted(link)).underline).toBe(false);
  await link.hover();
  expect((await painted(link)).underline).toBe(true);
  await link.click();
  await expect(page.getByTestId("action-log")).toContainText("actions dispatched:");
  const after = await page.getByTestId("action-log").innerText();
  await tabTo(page, link);
  await page.keyboard.press("Space");
  await expect(page.getByTestId("action-log")).not.toHaveText(after);
});

for (const mode of ["light", "dark"] as const) {
  // The shadcn/ui profile carries Button's `variant` only: its `disabled` does not reach the catalog (as before F2; it
  // belongs to catalog expansion), so no screen can bring a disabled button to this canvas. The renderer disables the
  // element when a message says so (f2-button-emphasis.test.tsx); what the browser then draws is measured here by
  // disabling the drawn element itself.
  test(`disabled, canvas ${mode}: a disabled button is dimmed to half, keeps its own treatment, and takes no pointer, no keyboard focus and no press`, async ({ page }) => {
    await importSix(page);
    await canvasMode(page, mode);
    const canvas = await show(page, "ex.f2-card", label("default"));
    const enabled: Record<string, Awaited<ReturnType<typeof painted>>> = {};
    for (const variant of SIX) enabled[variant] = await painted(canvas.getByRole("button", { name: label(variant), exact: true }));
    for (const variant of SIX) {
      const button = canvas.getByRole("button", { name: label(variant), exact: true });
      await button.evaluate((el) => ((el as HTMLButtonElement).disabled = true));
      await expect(button).toBeDisabled();
      const look = await painted(button);
      expect(look.opacity, `${variant}: dimmed`).toBe("0.5");
      expect(look.pointerEvents, `${variant}: takes no pointer`).toBe("none");
      // Dimmed, not redrawn: the same fill, ink, border and size as the live button.
      expect(`${look.fill}|${look.ink}|${look.border}|${look.width}x${look.height}`, `${variant}: its own treatment`).toBe(`${enabled[variant]!.fill}|${enabled[variant]!.ink}|${enabled[variant]!.border}|${enabled[variant]!.width}x${enabled[variant]!.height}`);
      await button.click({ force: true });
    }
    await expect(page.getByTestId("action-log")).toHaveCount(0);
    // The keyboard passes over all six.
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      expect(await canvas.locator("button:disabled:focus").count()).toBe(0);
    }
  });

  test(`pressed, canvas ${mode}: a button held down is drawn as it is under the pointer (shadcn/ui states no pressed style), and a pointer press draws no ring`, async ({ page }) => {
    await importSix(page);
    await canvasMode(page, mode);
    const canvas = await show(page, "ex.f2-card", label("default"));
    for (const variant of SIX) {
      const button = canvas.getByRole("button", { name: label(variant), exact: true });
      await button.hover();
      const hover = await painted(button);
      await page.mouse.down();
      const held = await painted(button);
      await page.mouse.up();
      expect(`${held.fill}|${held.ink}|${held.border}|${held.underline}`, `${variant} held`).toBe(`${hover.fill}|${hover.ink}|${hover.border}|${hover.underline}`);
      expect(held.text, `${variant} label while held`).toBeGreaterThanOrEqual(4.5);
      expect(held.focusVisible, `${variant}: no keyboard ring for a pointer press`).toBe(false);
      expect(held.focus, `${variant}: no ring drawn`).toBeNull();
    }
  });
}

test("at 390px the six still read and still show their ring", async ({ page }) => {
  await importSix(page, { width: 390, height: 844 });
  await canvasMode(page, "dark");
  const canvas = await show(page, "ex.f2-card", label("default"));
  for (const variant of SIX) {
    const button = canvas.getByRole("button", { name: label(variant), exact: true });
    await button.scrollIntoViewIfNeeded();
    await tabTo(page, button);
    const look = await painted(button);
    expect(look.text, `${variant} label`).toBeGreaterThanOrEqual(4.5);
    expect(look.focus?.ringVsSurface ?? 0, `${variant} ring`).toBeGreaterThanOrEqual(3);
    expect(look.height).toBe(36);
  }
});

test("where colours are forced the ring is not drawn, so each button shows an outline instead; otherwise the ring is the only indicator", async ({ page }) => {
  await importSix(page);
  const canvas = await show(page, "ex.f2-card", label("default"));
  const indicator = (button: Locator) =>
    button.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { style: cs.outlineStyle, width: Number.parseFloat(cs.outlineWidth), offset: Number.parseFloat(cs.outlineOffset) };
    });
  for (const variant of SIX) {
    const button = canvas.getByRole("button", { name: label(variant), exact: true });
    await tabTo(page, button);
    // Composer's own `:focus-visible` outline (green, 2.4:1 on a light canvas) is not drawn around the ring.
    expect((await indicator(button)).style, `${variant}: no outline beside the ring`).toBe("none");
    await page.emulateMedia({ forcedColors: "active" });
    expect(await indicator(button), `${variant}: an outline where colours are forced`).toEqual({ style: "solid", width: 2, offset: 2 });
    await page.emulateMedia({ forcedColors: "none" });
  }
});

/**
 * S1 (the F2 review, docs/repositioning/d1-publication/f2-composer-acceptance-review/REVIEW.md, sections 6 and 15).
 * F2 gives a dialog's actions shadcn/ui's Button, which does not wrap its label, and the dialog's footer was a row that
 * does not wrap either: at phone width the project-deletion example grew 38 px wider than its canvas and cut its own
 * text and confirm at first sight. The footer now lets its actions take a line each when the dialog's own width
 * cannot hold them side by side; where it can, nothing moves. Measured from the drawing's own width, not the window's.
 */
const CONFIRMATIONS = [
  ["ex.delete-project-confirmation", "Keep project", "Delete project and all data"],
  ["ex.delete-account-confirmation", "Cancel", "Delete account"],
] as const;

/** The two actions' boxes in the alert dialog: cancel first in the DOM, then the confirm. */
const actions = (canvas: Locator, cancel: string, confirm: string) =>
  Promise.all([cancel, confirm].map(async (name) => (await canvas.getByRole("alertdialog").getByRole("button", { name, exact: true }).boundingBox())!));

for (const width of [360, 390, 768]) {
  test(`S1, ${width}px: each shipped confirmation and the invitation dialog fit Preview's canvas, with every word, both actions and their rings in view`, async ({ page }) => {
    await shipped(page);
    await page.setViewportSize({ width, height: 844 });
    for (const [surface, cancel, confirm] of [...CONFIRMATIONS, ["ex.invite-teammates-dialog", "Invite people", "Invite people"] as const]) {
      const canvas = await show(page, surface, cancel);
      await canvas.evaluate((el) => el.scrollTo(0, 0));
      const fit = await whatIsCut(canvas);
      expect(fit.cut, `${surface} at ${width}px: nothing cut`).toEqual([]);
      expect(fit.ringCut, `${surface} at ${width}px: no ring cut`).toEqual([]);
      // At 360px the project-deletion dialog's longest label (206px; shadcn/ui's Button does not wrap its label) and
      // three nested paddings (canvas, card, dialog) are 8px wider than the canvas: the card's own 24px padding and
      // border reach past the edge, while every word, action and ring stays in view (above). `main` was 79px wider.
      expect(fit.overflow, `${surface} at ${width}px: nothing but padding beyond the canvas`).toBeLessThanOrEqual(width < 390 ? 23 : 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (surface === "ex.invite-teammates-dialog") {
        if (!(await canvas.getByRole("dialog").isVisible())) await canvas.getByRole("button", { name: "Invite people", exact: true }).click();
        await expect(canvas.getByRole("dialog")).toBeVisible();
        const open = await whatIsCut(canvas);
        expect(open.cut, `the open invitation dialog at ${width}px`).toEqual([]);
        expect(open.ringCut).toEqual([]);
        continue;
      }
      // Read in the order the keyboard takes: the cancel before the confirm, above it or to its left.
      const [k, c] = await actions(canvas, cancel, confirm);
      expect(k!.y < c!.y - 1 || (Math.abs(k!.y - c!.y) <= 1 && k!.x < c!.x), `${surface}: cancel reads before the confirm`).toBe(true);
      const keep = canvas.getByRole("alertdialog").getByRole("button", { name: cancel, exact: true });
      await tabTo(page, keep);
      await page.keyboard.press("Tab");
      await expect(canvas.getByRole("alertdialog").getByRole("button", { name: confirm, exact: true })).toBeFocused();
    }
  });
}

test("S1, 1440px: the desktop dialog is unchanged, its two actions side by side at the right of one row", async ({ page }) => {
  await shipped(page);
  for (const [surface, cancel, confirm] of CONFIRMATIONS) {
    const canvas = await show(page, surface, cancel);
    const [k, c] = await actions(canvas, cancel, confirm);
    expect(Math.abs(k!.y - c!.y), `${surface}: one row`).toBeLessThanOrEqual(1);
    expect(c!.x - (k!.x + k!.width), `${surface}: 8px between them`).toBeCloseTo(8, 0);
    expect(k!.height).toBe(36);
    expect(c!.height).toBe(36);
    // Right-aligned: the confirm ends where the dialog's content does (its 24px padding and 1px border).
    const panel = (await canvas.getByRole("alertdialog").boundingBox())!;
    expect(panel.x + panel.width - (c!.x + c!.width)).toBeCloseTo(25, 0);
    expect(await whatIsCut(canvas)).toEqual({ overflow: 0, cut: [], ringCut: [] });
  }
});

test("S1: in a wide window, a narrow drawing still fits: the footer follows the dialog's own width, not the window's", async ({ page }) => {
  await shipped(page);
  const canvas = await show(page, "ex.delete-project-confirmation", "Keep project");
  // A phone-width drawing inside a desktop window, as Build and the exhibits site can draw one.
  await canvas.evaluate((el) => {
    el.style.width = "340px";
    el.style.maxWidth = "340px";
    el.style.flex = "none";
  });
  expect(await page.evaluate(() => window.innerWidth)).toBe(1440);
  const fit = await whatIsCut(canvas);
  expect(fit.cut).toEqual([]);
  expect(fit.ringCut).toEqual([]);
  expect(fit.overflow).toBeLessThanOrEqual(1);
});

/** A copy of the project-deletion example with other action labels, drawn in Preview at 390px. */
async function relabelled(page: Page, cancelText: string, confirmText: string): Promise<Locator> {
  const contract = JSON.parse(readFileSync(`${REFERENCE}shadcn-ui.dspack.json`, "utf8")) as Record<string, any>;
  const profile = JSON.parse(readFileSync(`${REFERENCE}shadcn-v3.profile.json`, "utf8")) as Record<string, unknown>;
  const copy = JSON.parse(JSON.stringify(contract.examples.find((e: any) => e.id === "ex.delete-project-confirmation")));
  copy.id = "ex.s1-long";
  copy.name = "Longer labels";
  const swap = (n: any): void => {
    if (n.component === "alert-dialog-cancel") n.text = cancelText;
    if (n.component === "alert-dialog-action") n.text = confirmText;
    for (const c of n.children ?? []) swap(c);
  };
  swap(copy.surface.root);
  contract.examples = [...contract.examples, copy];
  const project = { composerProjectExport: "0.1", exportedAt: new Date(0).toISOString(), name: "Longer labels", description: "S1", previewRegistry: "shadcn", contract, profile };
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("import-project-input").setInputFiles({ name: "long.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(project), "utf8") });
  await expect(page.getByTestId("project-context")).toContainText("Longer labels");
  await openPreview(page);
  await page.setViewportSize({ width: 390, height: 844 });
  return show(page, "ex.s1-long", cancelText);
}

test("S1: longer action labels at 390px take a line each rather than widening the dialog", async ({ page }) => {
  // Each label fits the phone-width dialog on its own; side by side they would not.
  const cancel = "Keep this project for now";
  const confirm = "Delete project and all data";
  const canvas = await relabelled(page, cancel, confirm);
  const [k, c] = await actions(canvas, cancel, confirm);
  expect(k!.y + k!.height <= c!.y, "the confirm takes the next line").toBe(true);
  expect(await whatIsCut(canvas)).toEqual({ overflow: 0, cut: [], ringCut: [] });
});

test("S1: a label longer than the phone-width dialog can hold widens it to that label only, never to the row", async ({ page }) => {
  // Inherited limit (the review's I2): shadcn/ui's Button keeps its label on one line, so a single label wider than
  // the dialog's room is wider than the canvas. With the footer wrapping, the dialog is as wide as its longest label,
  // not as wide as both labels side by side.
  const cancel = "Keep this project for now";
  const confirm = "Delete the project and every deploy";
  const canvas = await relabelled(page, cancel, confirm);
  const [k, c] = await actions(canvas, cancel, confirm);
  expect(k!.y + k!.height <= c!.y, "a line each").toBe(true);
  const panel = (await canvas.getByRole("alertdialog").boundingBox())!;
  expect(panel.width, "the dialog is its longest label plus its padding and border").toBeCloseTo(Math.max(k!.width, c!.width) + 50, 0);
});
