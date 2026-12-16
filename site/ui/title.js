import { preview } from "./cover.js";
import { escape } from "./widgets.js";

const paths = {
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3Q12 12.5 12 14m0 3v.1",
  sound: "M11 4 5 9H2v6h3l6 5ZM15 8q4 4 0 8M18 5q7 7 0 14",
  mute: "M11 4 5 9H2v6h3l6 5ZM16 9l6 6m0-6-6 6",
  settings:
    "M10 2h4l.7 2.6 2 .9 2.4-1.1 2.5 3.5-1.8 2 .2 2.3 2 1.8-1.7 4-2.6-.5-2 1.5-.4 2.5H9L8.5 19l-2-1.5L4 18l-2-4 2-1.8.2-2.3-1.8-2 2.5-3.5 2.4 1.1 2-.9ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  fork: "M12 21v-5c0-6-8-4-8-12m-3 3 3-3 3 3m5 9c0-6 8-4 8-12m-3 3 3-3 3 3",
  share:
    "M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM9 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8.6 10.5l6.8-4M8.6 13.5l6.8 4",
  play: "M6 3v18l14-9Z",
  left: "m15 5-7 7 7 7",
  right: "m9 5 7 7-7 7",
  sliders: "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
};
export const icon = (id) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="${id === "play" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`;
const origin = { wisdom: "Ghana", heart: "Zanzibar", sky: "Nigeria", tide: "Japan", orchestra: "Germany", olives: "Baghdad" };
const logo = `<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2">
  ${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${30 * i} 24 24)" d="M24 1v6M20 10l4-3 4 3"/>`).join("")}
  <path d="M24 12c-7 0-12 5-12 12s5 12 12 12 12-5 12-12c0-6-5-10-10-10-6 0-10 4-10 10 0 5 4 8 8 8s8-3 8-8c0-4-3-6-6-6-4 0-6 3-6 6 0 2 2 4 4 4s4-2 4-4c0-1-1-2-2-2s-2 1-2 2"/>
</svg>`;

export function mountLibrary(root, { episodes, initial, saved, echoes, found, select, play, options, share }) {
  root.innerHTML = `<canvas class="backdrop" aria-hidden="true"></canvas>
    <header class="title-head">
      <h1>${logo}Hadithi</h1>
      <nav aria-label="Menu">
        <button id="title-chronicle" aria-label="Chronicle">${icon("book")}<span>Chronicle</span></button>
        <button id="title-help" aria-label="How to play">${icon("help")}<span>How to play</span></button>
        <button id="title-sources">Sources</button>
        <button class="circle" id="sound-link"></button>
        <button class="circle" id="title-settings" aria-label="Settings" title="Settings">${icon("settings")}</button>
      </nav>
    </header>
    <section class="feature" aria-label="Selected story">
      <div aria-live="polite" class="synopsis"></div>
      <div class="launch">
        <button class="begin">${icon("play")}<span></span></button>
        <button class="options">${icon("sliders")}<span></span></button>
        <button class="circle" id="share" aria-label="Share story" title="Share story">${icon("share")}</button>
      </div>
    </section>
    <section class="story-collection" aria-labelledby="collection-label">
      <div class="collection-head"><h2 id="collection-label">Choose a story</h2><div class="rule"></div>
        <button class="circle" id="prev-tale" aria-label="Previous story">${icon("left")}</button>
        <button class="circle" id="next-tale" aria-label="Next story">${icon("right")}</button></div>
      <div class="title-tales">${episodes
        .map(
          (ep) => `<button class="tale-card" data-tale="${ep.id}">
        <canvas class="tale-thumb" aria-hidden="true"></canvas>
        <span class="tale-origin">${origin[ep.id]}</span>
        <strong>${escape(ep.title.replace("\n", " "))}</strong>
        <span class="tale-progress">${echoes[ep.id].length ? "◈ " + echoes[ep.id].length : ""}</span>
      </button>`,
        )
        .join("")}</div>
    </section>`;
  const cards = [...root.querySelectorAll(".tale-card")];
  const rail = root.querySelector(".title-tales");
  const button = root.querySelector(".begin");
  cards.forEach((card, i) => preview(card.querySelector("canvas"), episodes[i].id));
  let index, stop;
  function show(i) {
    index = (i + cards.length) % cards.length;
    const ep = episodes[index];
    select(ep.id);
    cards.forEach((card, n) => {
      card.classList.toggle("focused", n === index);
      card.setAttribute("aria-pressed", String(n === index));
    });
    const active = cards[index];
    rail.scrollLeft = active.offsetLeft - (rail.clientWidth - active.clientWidth) / 2;
    const [first, last] = ep.title.split("\n");
    const total = Object.keys(ep.endings).length;
    root.dataset.feature = ep.id;
    stop?.();
    stop = preview(root.querySelector(".backdrop"), ep.id, true);
    root.querySelector(".synopsis").innerHTML = `<div class="origin"><i></i>${escape(ep.tradition)}</div>
      <h2>${escape(first)}${last ? ` <em>${escape(last)}</em>` : ""}</h2>
      <div class="facts"><span>${icon("clock")}${ep.duration}</span><b>·</b><span>${icon("fork")}${found[ep.id].length ? found[ep.id].length + "/" : ""}${total} endings</span><b>·</b>${escape(ep.genre)}</div>
      <p>${escape(ep.hook)}</p>`;
    button.dataset.start = ep.id;
    button.querySelector("span").textContent = saved(ep.id) ? "Continue" : "Play story";
    root.querySelector(".options span").textContent = saved(ep.id) ? "Start over" : "Options";
  }
  button.onclick = () => play(episodes[index].id);
  root.querySelector(".options").onclick = () => options(episodes[index].id);
  root.querySelector("#share").onclick = () => share(episodes[index]);
  cards.forEach((card, i) => (card.onclick = () => show(i)));
  root.querySelector("#prev-tale").onclick = () => show(index - 1);
  root.querySelector("#next-tale").onclick = () => show(index + 1);
  show(
    Math.max(
      0,
      episodes.findIndex((ep) => ep.id === initial),
    ),
  );
  return (step) => {
    const focusCard = cards.includes(document.activeElement);
    show(index + step);
    if (focusCard) cards[index].focus({ preventScroll: true });
  };
}
