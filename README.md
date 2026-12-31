# lsrihari22.github.io

My portfolio: **https://lsrihari22.github.io**

Every shape on the page is the same cloud of particles, moved between a black hole, a network of services, a chain
link, an event network, a checklist and a tunnel as you scroll. Each project has a button that shows what it does: cause an
outage and find the culprit, expire the link, break a receiver, receive a document.

![The opening screen, with a black hole made of particles](public/og.png)

## How it works

- `src/shapes.ts` places the particles for each shape once, at load.
- `src/shaders.ts` moves and colours them on the graphics card, so scrolling only changes a few numbers.
- `src/scene.ts` sets up Three.js and lowers the quality by itself if frames are slow.
- `src/main.ts` handles scrolling and text effects (GSAP, Lenis).

The page is plain HTML first. It can be read without JavaScript or 3D graphics, and it has a calm version for people who
prefer less motion.

## Run it

Needs Node 22.

```sh
npm install
npm run dev
npm run build && npm test   # browser tests, with an accessibility scan
```

Pushes to `main` are tested, then published to GitHub Pages.
