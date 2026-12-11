import type { CreditsModel } from "./model";
import { renderCreditsView } from "./render";

const sample: CreditsModel = {
  blocks: [
    {
      type: "follow",
      title: "Followers",
      credits: [
        { type: "follow", username: "alice" },
        { type: "follow", username: "bob" },
      ],
    },
    {
      type: "cheer",
      title: "Cheers",
      credits: [{ type: "cheer", username: "carol", amount: 250 }],
    },
  ],
};

describe("renderCreditsView (scroll)", () => {
  it("renders a full HTML document", () => {
    const html = renderCreditsView(sample);
    expect(html.toLowerCase().startsWith("<!doctype html>")).toBe(true);
    expect(html.toLowerCase()).toContain("</html>");
  });

  it("renders every block title and username", () => {
    const html = renderCreditsView(sample);
    expect(html).toContain("Followers");
    expect(html).toContain("alice");
    expect(html).toContain("bob");
    expect(html).toContain("Cheers");
    expect(html).toContain("carol");
  });

  it("renders the amount when a credit has one", () => {
    expect(renderCreditsView(sample)).toContain("250");
  });

  it("renders a tip in its currency, to the cent", () => {
    const model: CreditsModel = {
      blocks: [
        {
          type: "tip",
          title: "Tips",
          credits: [
            { type: "tip", username: "skittle", amount: 25, moneyFormat: "$#" },
            { type: "tip", username: "nils", amount: 12.5, moneyFormat: "# kr" },
            { type: "tip", username: "mixed", amount: 7 },
          ],
        },
      ],
    };
    const html = renderCreditsView(model);
    expect(html).toContain('<span class="credit__amount">$25.00</span>');
    expect(html).toContain('<span class="credit__amount">12.50 kr</span>');
    expect(html).toContain('<span class="credit__amount">7.00</span>');
  });

  it("reflects the scroll display mode", () => {
    expect(renderCreditsView(sample, { mode: "scroll" })).toContain('data-mode="scroll"');
  });

  it("keeps underscores in usernames (no markdown stripping in the HTML view)", () => {
    const model: CreditsModel = {
      blocks: [
        {
          type: "follow",
          title: "Followers",
          credits: [
            { type: "follow", username: "holms_b" },
            { type: "follow", username: "orbitalgun__" },
          ],
        },
      ],
    };
    const html = renderCreditsView(model);
    expect(html).toContain("holms_b");
    expect(html).toContain("orbitalgun__");
  });

  it("escapes HTML in usernames to prevent injection", () => {
    const model: CreditsModel = {
      blocks: [
        {
          type: "follow",
          title: "Followers",
          credits: [{ type: "follow", username: "<script>x" }],
        },
      ],
    };
    const html = renderCreditsView(model);
    expect(html).not.toContain("<script>x");
    expect(html).toContain("&lt;script&gt;x");
  });

  it("links the themeable stylesheet served on the route", () => {
    expect(renderCreditsView(sample)).toContain('href="/plugins/stream-end-credits/theme.css"');
  });
});

describe("renderCreditsView film flourish cards", () => {
  it("frames the credits with an intro and an outro flourish card", () => {
    const html = renderCreditsView(sample);
    expect(html).toContain("flourish--intro");
    expect(html).toContain("flourish--outro");
    expect(html).toContain("In Glorious Twitchicolor");
    expect(html).toContain("The End");
  });

  it("orders intro card → credit blocks → outro card", () => {
    const html = renderCreditsView(sample);
    expect(html.indexOf("flourish--intro")).toBeLessThan(html.indexOf("Followers"));
    expect(html.indexOf("Followers")).toBeLessThan(html.indexOf("flourish--outro"));
  });

  it("uses a sensible default title when none is configured", () => {
    // The default studio name contains an apostrophe, which is HTML-escaped in the output.
    expect(renderCreditsView(sample)).toContain("Tonight&#39;s Stream");
  });

  it("renders the configured studio/tagline, HTML-escaped", () => {
    const html = renderCreditsView(sample, { title: { studio: "My Show", tagline: "Tag <3" } });
    expect(html).toContain("My Show");
    expect(html).toContain("Tag &lt;3");
    expect(html).not.toContain("Tag <3");
  });

  it("shows the flourish cards in slideshow mode too (as slides)", () => {
    const html = renderCreditsView(sample, { mode: "slideshow" });
    expect(html).toContain("credits-slide flourish flourish--intro");
    expect(html).toContain("credits-slide flourish flourish--outro");
  });
});

describe("renderCreditsView timing (tunable via script params)", () => {
  it("emits the default crawl speed and slide dwell as body attributes when none configured", () => {
    const html = renderCreditsView(sample);
    expect(html).toContain('data-scroll-speed="60"');
    expect(html).toContain('data-slide-seconds="5"');
  });

  it("emits the configured crawl speed and slide dwell", () => {
    const html = renderCreditsView(sample, { timing: { scrollPxPerSecond: 120, slideSeconds: 8 } });
    expect(html).toContain('data-scroll-speed="120"');
    expect(html).toContain('data-slide-seconds="8"');
  });

  it("clamps out-of-range and garbage timing to sane bounds, falling back per field", () => {
    const html = renderCreditsView(sample, {
      // 0 px/s would freeze the roll; 9999 would be unreadable; NaN/undefined fall back.
      timing: { scrollPxPerSecond: 0, slideSeconds: 9999 },
    });
    expect(html).toContain('data-scroll-speed="10"'); // clamped up to SCROLL_PX_MIN
    expect(html).toContain('data-slide-seconds="120"'); // clamped down to SLIDE_SECONDS_MAX
  });

  it("the view script reads the timing attributes (so the params actually take effect)", () => {
    const html = renderCreditsView(sample);
    expect(html).toContain('getAttribute("data-scroll-speed")');
    expect(html).toContain('getAttribute("data-slide-seconds")');
  });
});

describe("renderCreditsView (slideshow)", () => {
  it("reflects the slideshow display mode", () => {
    expect(renderCreditsView(sample, { mode: "slideshow" })).toContain('data-mode="slideshow"');
  });

  it("renders a slide per block with titles and usernames", () => {
    const html = renderCreditsView(sample, { mode: "slideshow" });
    expect(html).toContain("credits-slide");
    expect(html).toContain("Followers");
    expect(html).toContain("alice");
    expect(html).toContain("Cheers");
    expect(html).toContain("carol");
  });

  it("does not render the scroll container in slideshow mode", () => {
    expect(renderCreditsView(sample, { mode: "slideshow" })).not.toContain('id="credits-roll"');
  });
});

describe("renderCreditsView completion signal", () => {
  it("pings the complete route when the scroll finishes", () => {
    expect(renderCreditsView(sample, { mode: "scroll" })).toContain('fetch("complete"');
  });

  it("pings the complete route when the slideshow ends", () => {
    expect(renderCreditsView(sample, { mode: "slideshow" })).toContain('fetch("complete"');
  });
});

/**
 * Runs the page's own view script against a tiny fake browser, so the loop behaviour is checked
 * for real: frames are stepped by hand and `fetch("complete")` is the Credits Ended signal.
 */
function runViewScript(html: string, steps: number) {
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? "";
  const body = html.match(/<body([^>]*)>/)?.[1] ?? "";
  const attrs: Record<string, string> = {};
  for (const [, key, value] of body.matchAll(/([\w-]+)="([^"]*)"/g)) attrs[key] = value;

  const transforms: string[] = [];
  const roll = {
    offsetHeight: 400,
    style: {
      set transform(value: string) {
        transforms.push(value);
      },
    },
  };
  const slides = [0, 1, 2].map(() => {
    const classes = new Set<string>();
    return {
      classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) },
      classes,
    };
  });
  const mode = attrs["data-mode"];
  const document = {
    body: { getAttribute: (name: string) => attrs[name] ?? null },
    getElementById: () => (mode === "scroll" ? roll : null),
    querySelectorAll: () => (mode === "slideshow" ? slides : []),
  };
  let frames: Array<(now: number) => void> = [];
  let intervalFn = null as (() => void) | null;
  const fetch = jest.fn(() => Promise.resolve());
  const window = { innerHeight: 600, devicePixelRatio: 1 };
  new Function(
    "document",
    "window",
    "requestAnimationFrame",
    "fetch",
    "setInterval",
    "clearInterval",
    script,
  )(
    document,
    window,
    (fn: (now: number) => void) => frames.push(fn),
    fetch,
    (fn: () => void) => {
      intervalFn = fn;
      return 1;
    },
    () => {
      intervalFn = null;
    },
  );

  // Scroll: 1000px at 100px/s = 10s a pass. Step one second per frame.
  for (let i = 0; i <= steps; i++) {
    const pending = frames;
    frames = [];
    for (const fn of pending) fn(i * 1000);
    intervalFn?.();
  }
  return { fetch, transforms, slides };
}

describe("keep rolling (loop)", () => {
  it("is off by default", () => {
    expect(renderCreditsView(sample)).toContain('data-loop="false"');
  });

  it("is emitted when turned on", () => {
    expect(renderCreditsView(sample, { timing: { loop: true } })).toContain('data-loop="true"');
  });

  it("without it, the scroll ends once and signals Credits Ended", () => {
    const html = renderCreditsView(sample, { timing: { scrollPxPerSecond: 100 } });
    const { fetch, transforms } = runViewScript(html, 25);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(transforms.at(-1)).toBe("translate3d(0,-1000px,0)");
  });

  it("with it, the scroll starts again from the top and never signals the end", () => {
    const html = renderCreditsView(sample, { timing: { scrollPxPerSecond: 100, loop: true } });
    const { fetch, transforms } = runViewScript(html, 25);
    expect(fetch).not.toHaveBeenCalled();
    // Reached the end, then came round again: back at the top (0) partway through pass two.
    const ends = transforms.filter((t) => t === "translate3d(0,-1000px,0)").length;
    expect(ends).toBeGreaterThanOrEqual(2);
    expect(transforms).toContain("translate3d(0,-500px,0)");
  });

  it("with it, the slideshow goes back to the first slide and never signals the end", () => {
    const html = renderCreditsView(sample, { mode: "slideshow", timing: { loop: true } });
    // 3 fake slides; 7 ticks = two full rounds and one more.
    const { fetch, slides } = runViewScript(html, 6);
    expect(fetch).not.toHaveBeenCalled();
    expect(slides.filter((s) => s.classes.has("is-active"))).toHaveLength(1);
    expect(slides[1].classes.has("is-active")).toBe(true);
  });

  it("without it, the slideshow ends after the last slide", () => {
    const html = renderCreditsView(sample, { mode: "slideshow" });
    const { fetch } = runViewScript(html, 6);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("title copies for themes (data-text)", () => {
  it("repeats each heading's text in data-text, escaped, so a theme can draw a glow copy", () => {
    const html = renderCreditsView(sample, { title: { studio: `Say "hi" <3` } });
    expect(html).toContain('<h2 class="credits-block__title" data-text="Followers">Followers</h2>');
    expect(html).toContain('data-text="Say &quot;hi&quot; &lt;3"');
    expect(html).toContain('<h1 class="flourish__title" data-text="The End">The End</h1>');
  });
});
