const NS = "http://www.w3.org/2000/svg";
const CFG = {
    ramazan: { ic: ["fanus", "hilal", "star5", "sparkle"], n: 36, m: 18, g: 1 },
    "ramazan-start": { ic: ["fanus", "hilal", "star5", "sparkle"], n: 40, m: 20, g: 1, h: "pos-tl" },
    kandil: { ic: ["kandil", "star8", "sparkle"], n: 34, m: 18 },
    kadir: { ic: ["star5", "star8", "sparkle"], n: 48, m: 20, h: "pos-tr", s: 1, sm: 1 },
    bayram: { ic: ["fanus", "star8", "hilal", "sparkle"], n: 36, m: 18, g: 1, d: 1, tw: 1 },
};

function prng(seedStr) {
    let a = 2166136261;
    for (let i = 0; i < seedStr.length; i++) a = Math.imul(a ^ seedStr.charCodeAt(i), 16777619);
    a >>>= 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function useSvg(id, cls) {
    const svg = document.createElementNS(NS, "svg");
    if (cls) svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    const u = document.createElementNS(NS, "use");
    u.setAttribute("href", `#icon-${id}`);
    svg.appendChild(u);
    return svg;
}

const inClear = (x, y) => ((x - 50) / 22.5) ** 2 + ((y - 48) / 20) ** 2 < 1;

export function renderFestiveBackground(el, cat, dateKey = "2026-01-01") {
    if (!el) return;
    const c = CFG[cat];
    if (!c) { el.innerHTML = ""; return; }

    const r = prng(`${dateKey}:${cat}`);
    const total = typeof window !== "undefined" && window.innerWidth < 768 ? c.m : c.n;
    const frag = document.createDocumentFragment();
    const layers = ["far", "mid", "near"].map((k) => {
        const d = document.createElement("div");
        d.className = `festive-layer festive-layer-${k}`;
        frag.appendChild(d);
        return d;
    });

    for (let i = 0; i < total; i++) {
        const li = i % 3;
        const ic = c.ic[Math.floor(r() * c.ic.length)];
        let x = 3 + r() * 94, y = 6 + r() * 80;
        if (inClear(x, y)) { x = 3 + r() * 94; y = 6 + r() * 80; }

        const sz = Math.round((c.sm ? [10, 15, 22] : [16, 26, 38])[li] * (0.8 + r() * 0.45));
        const anim = ic === "kandil"
            ? "anim-flicker"
            : ic === "star5" || ic === "star8" || ic === "sparkle" || (c.tw && i % 2 === 0)
              ? "anim-twinkle"
              : "anim-float";
        const cls = `festive-icon ${anim}${c.d && i % 2 ? " alt-accent" : ""}${inClear(x, y) ? " in-clear-zone" : ""}`;
        const svg = useSvg(ic, cls);
        const dur = anim === "anim-flicker" ? 1.2 + r() * 0.6 : anim === "anim-twinkle" ? 2.5 + r() * 2 : 9 + r() * 5;
        svg.style.cssText = `left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${sz}px;height:${sz}px;--dur:${dur.toFixed(2)}s;--delay:${(-r() * dur).toFixed(2)}s${anim === "anim-float" ? `;--dx:${Math.round((r() - 0.5) * 16)}px` : ""}`;
        layers[li].appendChild(svg);
    }

    if (c.g) {
        const g = document.createElement("div");
        g.className = "festive-garland";
        [46, 108, 64, 42, 66, 114, 48].forEach((len, i) => {
            const drop = document.createElement("div");
            drop.className = `festive-lantern-drop${c.d && i % 2 ? " alt-accent" : ""}`;
            const dur = 5 + r() * 2;
            drop.style.cssText = `--dur:${dur.toFixed(2)}s;--delay:${(-r() * dur).toFixed(2)}s;--str-h:${len}px`;
            const s = document.createElement("span");
            s.className = "festive-lantern-string";
            drop.append(s, useSvg("fanus", "festive-lantern-svg"));
            g.appendChild(drop);
        });
        frag.appendChild(g);
    }

    if (c.h) frag.appendChild(useSvg("hilal", `festive-hero-hilal ${c.h}`));
    if (c.s) {
        const st = document.createElement("span");
        st.className = "festive-shooting-star";
        frag.appendChild(st);
    }
    const sky = document.createElement("div");
    sky.className = "festive-skyline";
    sky.appendChild(useSvg("mosque"));
    frag.appendChild(sky);

    el.innerHTML = "";
    el.appendChild(frag);
}
