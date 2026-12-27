# Parthiv Patel — Interactive Portfolio

Personal portfolio website and ATS-friendly resume for **Parthiv Patel** (*Creative Developer & Digital Product Builder*).

- **Live Website:** https://parthivptl.vercel.app
- **ATS Resume (PDF):** https://parthivptl.vercel.app/Parthiv-Patel-Resume.pdf

## Highlights & Interactive Architecture
- **Smooth Motion & Scroll Choreography:** Powered by **GSAP** (`ScrollTrigger`) and **Lenis** smooth scrolling with compositor-first transforms and reduced-motion fallbacks. A mouse wheel is smoothed until it feels like a touchpad (`wheel.js`); phones scroll natively (`native-scroll.js`).
- **Interactive Modules:**
  - **First screen:** "Draw me your idea." On black paper the visitor draws with a yellow pencil while the page loads. The line turns into Parthiv's outline, 3D glasses land on it, the drawing of him is finished, and the yellow comes in and makes him real (`preloader.js`, `outline.js`, `glasses3d.js`). If nobody draws, a light bulb draws itself. The drawing stays in the visitor's browser (`drawing.js`); on a reload it is used again, and "Draw again" in the hero starts over.
  - **Hero:** "I turn ideas into websites." The page exists twice, exactly on top of each other. Black is the idea: his name and he himself are only yellow pencil lines (`pencil.js`). Yellow is the real thing. The edge between them follows the pointer and swings like a string; on a phone you drag the round grip (`edge.js`, `half.css`). One lamp lights him (`portrait.js`, `lamp.js`). The visitor's drawing is on his bag; a click on it opens the paper again. Scrolling makes everything real and zooms into his sunglasses, where "How I see it" begins (`hero.js`). The pictures and their depth are listed in `figures.js`.
  - **How I see it:** Starts in the black of the lens. Look through 3D glasses and ordinary things turn into ideas (`see.js`).
  - **Selected Projects:** Full-screen cards that stack on scroll, each with its own animated scene (`cases.js`, `cases.css`) (`UDAAN`, `KAVIQ`, `Dcode Institute`, `KAVIQ Clinic Automation`, `AI-Powered Personal Knowledge Assistant`) and an accessible case study modal.
  - **About:** One line draws Parthiv, he turns real, and the same line runs round him and tells his story, then carries the visitor's drawing. The next chapter slides over him. The outline was traced from `parthiv-cut-primary.webp`, so a new photo needs a new outline (`about.js`).
  - **What I do:** One phone that turns round for every service and comes back with another screen to play with (`phone.js`, `sections.js`).
  - **My stack:** A 3D keyboard, one key per tool. The real keyboard works too, and one key should not be pressed (`keyboard.js`).
  - **Approach:** Scroll story of a chai app going from a note to launch (`approach.js`).
  - **Contact:** A letter that folds into a paper plane and flies off when it is sent (`post.js`, `plane.js`).
  - **Gift:** The thread of the page is woven into a cloth in the style of a Patan Patola. It holds the visitor's drawing and a sign made for this visit; the hour in Patan chooses the colour. Download or share it (`gift.js`). Nothing is sent anywhere.
  - **Last screen:** A cinema (`closing.js`, `ends.css`). The credits roll, then there is one more scene: he comes at you and leaves the screen, and the people in the seats duck.
  - **One thread:** A red thread with a needle runs beside the whole page, with a knot per chapter (`run.js`). It leaves the edge to draw Parthiv in About, and to weave the cloth.
  - **Light mode:** Slow phones draw fewer pixels, by themselves (`quality.js`). Preview: `/?lite=1`.
  - **Address on the posters:** `src/js/site.js`.
  - **Race day:** On Formula 1 race days a small car drives through the hero (`raceday.js`, dates for 2027 in `RACES`). Preview: `/?show=race`.
  - **11:11:** A heart next to the clock for one minute, morning and night (`isEleven` in `patan.js`). Preview: `/?show=heart`.
  - **Top bar:** A small live piece of the sky over Patan with the time, a "Let's talk" button, and on phones a full-screen menu in the colours of that sky (`menu.js`). The motion switch is in the footer.

## Tech Stack
- **Build & Runtime:** Vite (`^6.2.0`), Vanilla ES Modules, Semantic HTML5, Layered CSS3
- **Motion & UI:** GSAP (`^3.12.7`), Lenis (`^1.2.3`), Three.js, HTML5 Canvas 2D
- **Hosting:** Vercel (`vercel.json` + custom cache headers)

## Local Development
```bash
npm install
npm run dev      # Start local Vite dev server
npm run build    # Build production assets into dist/
npm run preview  # Preview compiled production build locally
```

## Contact
- **Email:** parthivp1403@gmail.com
- **GitHub:** https://github.com/parthiv14p
- **LinkedIn:** https://www.linkedin.com/in/parthiv-patel-40ba063a3
- **X:** https://x.com/Parthivp17
- **Instagram:** https://www.instagram.com/parthiv_ptl14

## Project pages and visits

- Every project has its own page at `/work/<slug>/`. `work-pages.js` makes them from `src/js/projects-data.js` each time Vite starts or builds; the `work/` folder is not in git.
- To show a "Visit the website" button, fill in `link` for that project in `src/js/projects-data.js`.
- `src/js/visits.js` counts visits with Vercel Web Analytics (no cookies). See the Analytics tab of the project on Vercel.
