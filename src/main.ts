import "@fontsource-variable/archivo/standard.css";
import "./style.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { SceneHandle } from "./scene";

const root = document.documentElement;
const all = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const one = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const status = one(".status");

function readChoice() {
  try {
    return localStorage.getItem("motion");
  } catch {
    return null;
  }
}
const choice = readChoice();
const still = choice ? choice === "still" : matchMedia("(prefers-reduced-motion: reduce)").matches;
root.classList.toggle("still", still);

const motionButton = one<HTMLButtonElement>(".motion");
motionButton.setAttribute("aria-pressed", String(still));
motionButton.addEventListener("click", () => {
  try {
    localStorage.setItem("motion", still ? "full" : "still");
  } catch {
    status.textContent = "This browser blocks saved settings";
    return;
  }
  location.reload();
});

let space: SceneHandle | undefined;
const stages = all("[data-stage]");
const dims = all("[data-dim]");
const links = all<HTMLAnchorElement>(".bar nav a");

function measure() {
  const height = innerHeight;
  let stage = 0;
  let accent = "";
  for (const [index, element] of stages.entries()) {
    const top = element.getBoundingClientRect().top;
    const arrived = gsap.utils.clamp(0, 1, (height * 1.02 - top) / (height * 0.8));
    if (index > 0 && arrived > 0) stage = index - 1 + arrived;
    if (top < height * 0.55) accent = getComputedStyle(element).getPropertyValue("--accent");
  }
  let cover = 0;
  for (const element of dims) {
    const box = element.getBoundingClientRect();
    const seen = Math.min(box.bottom, height) - Math.max(box.top, 0);
    cover = Math.max(cover, seen / height);
  }
  const more = one(".more").getBoundingClientRect();
  if (more.top < height * 0.6 && more.bottom > height * 0.5) cover = Math.max(cover, 0.45);
  if (space) {
    space.state.stage = stage;
    space.state.dim = 1 - gsap.utils.clamp(0, 0.72, cover * 0.9);
    space.request();
  }
  const total = root.scrollHeight - height;
  one(".bar").style.setProperty("--read", String(total > 0 ? scrollY / total : 0));
  one(".bar").style.setProperty("--accent", accent);
  for (const link of links) {
    const box = one(link.hash).getBoundingClientRect();
    if (box.top < height * 0.5 && box.bottom > height * 0.5) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
}
addEventListener("scroll", measure, { passive: true });
addEventListener("resize", measure);

function splitLetters(element: HTMLElement) {
  const text = element.textContent ?? "";
  const spoken = document.createElement("span");
  spoken.className = "spoken";
  spoken.textContent = text;
  const visual = document.createElement("span");
  visual.setAttribute("aria-hidden", "true");
  visual.append(...text.split(" ").flatMap((word, index) => {
    const group = document.createElement("span");
    group.className = "word";
    group.append(...[...word].map((letter) => {
      const part = document.createElement("i");
      part.textContent = letter;
      return part;
    }));
    return index ? [" ", group] : [group];
  }));
  element.replaceChildren(spoken, visual);
  return [...visual.querySelectorAll<HTMLElement>("i")];
}

function toys() {
  let outage = 0;
  let expired = false;
  let broken = false;
  let done = 1;
  const label = (button: HTMLElement, text: string) => (button.querySelector("[data-label]")!.textContent = text);
  for (const button of all<HTMLButtonElement>("[data-toy]")) {
    button.addEventListener("click", () => {
      if (button.dataset.toy === "outage") {
        outage = (outage + 1) % 3;
        space?.outage(outage);
        label(button, ["Cause an outage", "Find the culprit", "Fix it"][outage]!);
        status.textContent = [
          "Fixed. Every service is fast again",
          "One service got slow, and five others slowed down with it",
          "Found it. The slow calls all lead to one service",
        ][outage]!;
      } else if (button.dataset.toy === "expire") {
        expired = !expired;
        space?.expire(expired);
        label(button, expired ? "Make a new link" : "Expire this link");
        status.textContent = expired ? "The link crumbled into dust" : "A new link formed";
      } else if (button.dataset.toy === "break") {
        broken = !broken;
        space?.breakLane(broken);
        label(button, broken ? "Fix the receiver" : "Break a receiver");
        status.textContent = broken ? "One receiver is down. Its events wait while the others keep flowing" : "The receiver is back and its events are flowing";
      } else {
        done = done >= 3 ? 0 : done + 1;
        space?.check(done);
        label(button, done >= 3 ? "Start again" : "Receive the next document");
        status.textContent = `${done} of 3 documents received`;
      }
    });
  }
}

function move() {
  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ lerp: 0.11, anchors: true });
  lenis.on("scroll", ({ velocity }: { velocity: number }) => {
    ScrollTrigger.update();
    if (space) space.state.speed = gsap.utils.clamp(-2.2, 2.2, velocity * 0.035);
  });
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  const stretchy = all("[data-stretch]").map((element) => ({ element, letters: splitLetters(element) }));
  gsap.from(stretchy.slice(0, 2).flatMap((entry) => entry.letters), {
    yPercent: 60, opacity: 0, rotationX: -80, duration: 1.3, stagger: 0.06, delay: 0.25, ease: "expo.out",
  });

  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let mouseX = -9999;
  let mouseY = -9999;
  const widths = new Map<HTMLElement, number>();
  gsap.ticker.add((time) => {
    for (const { element, letters } of stretchy) {
      const box = element.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) continue;
      const centers = letters.map((letter) => {
        const place = letter.getBoundingClientRect();
        return [place.left + place.width / 2, place.top + place.height / 2] as const;
      });
      letters.forEach((letter, index) => {
        const [x, y] = centers[index]!;
        const near = fine ? Math.exp(-((x - mouseX) ** 2 + (y - mouseY) ** 2) / (innerWidth * 0.11) ** 2) : 0;
        const goal = gsap.utils.clamp(62, 125, 91 + Math.sin(time * 1.1 + index * 0.85) * 9 + near * 34);
        const width = (widths.get(letter) ?? 91) + (goal - (widths.get(letter) ?? 91)) * 0.14;
        widths.set(letter, width);
        letter.style.setProperty("--w", width.toFixed(1));
        letter.style.setProperty("--g", (720 + (width - 80) * 4).toFixed(0));
      });
    }
  });

  for (const heading of all("[data-split]")) {
    gsap.from(splitLetters(heading), {
      yPercent: 110, rotationZ: () => gsap.utils.random(-28, 28), opacity: 0, duration: 1.1, stagger: 0.045, ease: "back.out(1.7)",
      scrollTrigger: { trigger: heading, start: "top 82%", toggleActions: "play none none reverse" },
    });
  }
  for (const element of all("[data-rise]")) {
    const inHero = element.closest(".hero");
    gsap.from(element, {
      y: 46, opacity: 0, duration: 1, ease: "expo.out", delay: inHero ? 0.9 : 0.1,
      ...(inHero ? {} : { scrollTrigger: { trigger: element, start: "top 92%" } }),
    });
  }
  for (const shot of all("[data-tilt]")) {
    gsap.fromTo(shot, { clipPath: "inset(18% 12% 18% 12% round 40px)", scale: 0.86, y: 90 }, {
      clipPath: "inset(-30% -30% -30% -30% round 0px)", scale: 1, y: 0, ease: "none",
      scrollTrigger: { trigger: shot, start: "top 100%", end: "top 38%", scrub: 0.6 },
    });
  }
  for (const number of all("[data-count]")) {
    const end = Number(number.dataset.count);
    const value = { now: 0 };
    gsap.to(value, {
      now: end, duration: 1.8, ease: "power3.out",
      onUpdate: () => { number.textContent = Math.round(value.now).toLocaleString("en-US"); },
      scrollTrigger: { trigger: number, start: "top 90%" },
    });
  }

  if (!fine) return;
  const cursor = one(".cursor");
  const cursorX = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
  const cursorY = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });
  addEventListener("pointermove", (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
    cursorX(mouseX);
    cursorY(mouseY);
    const target = (event.target as Element).closest?.("a, button");
    gsap.to(cursor, { opacity: 1, scale: target ? 1.9 : 1, duration: 0.3, overwrite: "auto" });
  }, { passive: true });
  root.addEventListener("pointerleave", () => gsap.to(cursor, { opacity: 0, duration: 0.3 }));

  for (const button of all("[data-magnet]")) {
    button.addEventListener("pointermove", (event) => {
      const box = button.getBoundingClientRect();
      button.style.setProperty("--bx", `${event.clientX - box.left}px`);
      button.style.setProperty("--by", `${event.clientY - box.top}px`);
      gsap.to(button, { x: (event.clientX - box.left - box.width / 2) * 0.22, y: (event.clientY - box.top - box.height / 2) * 0.3, duration: 0.4 });
    });
    button.addEventListener("pointerleave", () => gsap.to(button, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.35)" }));
  }
  for (const shot of all("[data-tilt]")) {
    shot.addEventListener("pointermove", (event) => {
      const box = shot.getBoundingClientRect();
      gsap.to(shot, {
        "--ry": `${((event.clientX - box.left) / box.width - 0.5) * 11}deg`,
        "--rx": `${(0.5 - (event.clientY - box.top) / box.height) * 9}deg`,
        duration: 0.6,
      });
    });
    shot.addEventListener("pointerleave", () => gsap.to(shot, { "--rx": "0deg", "--ry": "0deg", duration: 0.9 }));
  }
}

toys();
measure();
if (!still) move();
document.fonts.ready.then(() => {
  if (!still) ScrollTrigger.refresh();
  measure();
});

import("./scene").then(({ createScene }) => {
  space = createScene(one<HTMLCanvasElement>("#space"), still);
  root.classList.add("ready");
  measure();
}).catch((error: unknown) => {
  root.classList.add("no-webgl");
  console.warn("3D background is off:", error);
});
