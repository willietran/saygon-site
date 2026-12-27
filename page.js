const all = (query, root = document) => [...root.querySelectorAll(query)];
const one = (query, root = document) => root.querySelector(query);
const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// People: they blink, and they move the mouth while their voice plays, as in the app.

const syllables = ["half", "open", "half", "open", "calm", "half", "open", "half", "calm"];

for (const place of all("[data-person] .portrait, [data-face]")) {
  const name = place.dataset.face ?? place.closest("[data-person]").dataset.person;
  const layer = (part, group = "") => `<use class="${group}" href="#${name}-${part}"/>`;
  place.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${layer("body")}
    <g class="head">${layer("head")}${layer("calm", "face")}</g>${layer("dashes", "dashes")}${layer("hand", "hand")}</svg>`;
  const face = one(".face", place);
  place.show = (mood) => face.setAttribute("href", `#${name}-${mood}`);
  if (!isCalm) setInterval(() => {
    if (place.classList.contains("talking")) return;
    place.show("blink");
    setTimeout(() => place.show("calm"), 170);
  }, 3600 + Math.random() * 1800);
}

/** Returns what ends it. */
function moveMouth(place) {
  let beat = 0;
  const mouth = setInterval(() => place.show(syllables[beat++ % syllables.length]), 165);
  place.classList.add("talking");
  return () => {
    clearInterval(mouth);
    place.classList.remove("talking");
    place.show("calm");
  };
}

let playing;
function say(sound, place) {
  playing?.pause();
  const audio = (playing = new Audio(`sound/${sound}.mp3`));
  if (place) audio.onended = audio.onpause = moveMouth(place);
  audio.play().catch(() => audio.onpause?.());
  return audio;
}

// The goose looks at the pointer.
addEventListener("pointermove", ({ clientX, clientY }) => {
  const eye = one(".eye"), { left, top, width, height } = eye.getBoundingClientRect();
  const x = clientX - left - width / 2, y = clientY - top - height / 2, far = Math.hypot(x, y) || 1;
  eye.style.setProperty("--x", `${(1.6 * x) / far}px`);
  eye.style.setProperty("--y", `${(1.6 * y) / far}px`);
}, { passive: true });

one(".goose").onclick = ({ currentTarget: goose }) => {
  goose.classList.remove("hop");
  goose.offsetWidth; // Without this, the browser does not start the same animation again.
  goose.classList.add("hop");
};

// The voice line. It runs through the page, and each sentence that a visitor can play has its own. These are the melodies
// of the recordings in `sound`, measured by the app's PitchTracker: 40 heights from -1 to 1.

const voices = {
  answer: [-.47, -.53, -.55, -.43, -.2, .01, .12, .19, .29, .39, .43, .34, .13, -.023, -.079, -.1, -.12, -.15, -.16, -.15, -.12, -.02, .18, .35, .2, -.28, -.79, -1, -.84, -.5, -.21, -.027, .12, .3, .53, .75, .93, 1, .96, .88],
  "dinner-her": [-.041, -.15, -.38, -.67, -.89, -1, -1, -.88, -.58, -.11, .42, .85, 1, .9, .66, .4, .17, -.037, -.18, -.23, -.2, -.17, -.12, .046, .35, .58, .6, .48, .39, .35, .33, .3, .17, -.12, -.48, -.75, -.84, -.8, -.71, -.65],
  "dinner-you": [-.85, -.87, -.94, -1, -.95, -.78, -.53, -.26, -.045, .059, .07, .039, .014, .014, .012, -.0057, -.0035, .013, -.031, -.19, -.47, -.74, -.88, -.85, -.73, -.59, -.45, -.3, -.16, -.044, .0082, -.02, -.086, -.16, -.25, -.27, -.12, .25, .69, 1],
  "phone-her": [.028, -.046, -.11, -.15, -.19, -.31, -.5, -.72, -.9, -1, -.96, -.71, -.29, .13, .35, .38, .36, .33, .22, .04, -.18, -.46, -.72, -.85, -.74, -.44, -.058, .27, .45, .49, .5, .57, .69, .85, 1, 1, .73, .21, -.41, -.85],
  "phone-you": [-.47, -.54, -.66, -.85, -1, -.91, -.59, -.25, -.073, -.024, -.016, -.0099, -.0041, .0017, .0064, .0012, -.03, -.083, -.11, -.0046, .24, .5, .65, .7, .75, .82, .92, 1, 1, .85, .59, .39, .25, .042, -.19, -.33, -.37, -.35, -.34, -.36],
  "tet-you": [-.19, -.23, -.27, -.2, .015, .21, .26, .18, .018, -.2, -.48, -.77, -.98, -1, -.87, -.65, -.4, -.18, .036, .28, .49, .53, .4, .19, .022, -.075, -.13, -.18, -.24, -.32, -.46, -.65, -.84, -.99, -.98, -.68, -.14, .43, .82, 1],
  "tet-her": [-1, -.85, -.62, -.32, .079, .48, .68, .68, .62, .55, .48, .42, .35, .28, .22, .15, .082, .016, -.049, -.11, -.16, -.19, -.14, -.024, .065, .059, -.011, -.03, .13, .46, .79, .97, 1, .95, .81, .46, .04, -.14, .0021, .19],
};

/** A soft curve that bends at each point. */
const path = (points) => points.reduce((curve, [x, y], index) => {
  const next = points[index + 1];
  return curve + (next ? `Q${x} ${y} ${(x + next[0]) / 2} ${(y + next[1]) / 2}` : `L${x} ${y}`);
}, `M${points[0]}`);

for (const line of all("[data-sound]")) {
  const melody = voices[line.dataset.sound];
  line.insertAdjacentHTML("beforeend", `<svg class="tune" aria-hidden="true"><path/><path pathLength="1"/></svg>`);
  const tune = one(".tune", line), now = tune.lastChild;
  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = tune;
    const curve = path(melody.map((high, step) => [3 + ((width - 6) * step) / 39, height / 2 - high * (height / 2 - 3)]));
    for (const part of tune.children) part.setAttribute("d", curve);
  }).observe(tune);
  line.onclick = () => {
    const audio = say(line.dataset.sound);
    audio.onplaying = () => now.animate({ strokeDashoffset: [1, 0], opacity: [1, 1] }, audio.duration * 1000);
  };
}

/** A thick line has no place for each small move of a voice. */
function calm(melody, times) {
  for (; times; times--)
    melody = melody.map((high, step) => ((melody[step - 1] ?? high) + 2 * high + (melody[step + 1] ?? high)) / 4);
  return melody;
}

/** The line goes from one edge of the section to the other, behind a picture and never behind text. */
function flow(river) {
  const section = river.parentElement, width = section.clientWidth;
  const lines = all("path", river), isWide = width > 820, top = section.getBoundingClientRect().top;
  const thick = Math.max(48, Math.min(150, width * .095)) * (lines.length > 1 ? .6 : 1), apart = thick * 1.15;
  const box = all(river.dataset.through, section).find((thing) => thing.clientHeight).getBoundingClientRect(), middle = box.top - top + box.height / 2;
  const across = (step) => -thick + ((width + 2 * thick) * step) / 39;
  let points;
  if (river.dataset.voice === "flat") {
    // At first the voice is flat and unsure. Then it goes up.
    const low = isWide ? one("form", section).getBoundingClientRect().bottom - top + thick / 2 + 56 : middle + box.height * .3;
    const start = isWide ? .42 : .25;
    points = Array.from({ length: 40 }, (_, step) => {
      const share = Math.max(0, Math.min(1, (step / 39 - start) / (1 - start)));
      return [across(step), low + Math.sin(step * .9) * thick * .09 * (1 - share) - (3 - 2 * share) * share ** 2 * box.height * .62];
    });
  } else {
    const melody = calm(voices[river.dataset.voice], isWide ? 8 : 24), most = Math.max(...melody.map(Math.abs));
    const room = (box.height - thick - apart * (lines.length - 1)) / 2;
    points = melody.map((high, step) => [across(step), middle - (high / most) * Math.min(room, width * .16)]);
  }
  // The picture is only as high as the line, because the line is drawn while the picture comes into view.
  const highs = points.map(([, y]) => y), edge = (thick + apart * (lines.length - 1)) / 2;
  const start = Math.min(...highs) - edge, height = Math.max(...highs) + edge - start;
  river.setAttribute("viewBox", `0 ${start} ${width} ${height}`);
  Object.assign(river.style, { top: `${start}px`, height: `${height}px`, strokeWidth: thick });
  // At the end, a second voice goes along with the first one.
  lines.forEach((line, index) => line.setAttribute("d", path(points.map(([x, y]) => [x, y + (index - (lines.length - 1) / 2) * apart]))));
}

// Two words that differ only in the tone. The line follows Cô Lan's voice, and her face is at its tip. The numbers are the
// pitch of her own recordings, measured by the app's PitchTracker, in semitones above 200 Hz.

const words = [
  { word: "má", meaning: "mom", sound: "rising", melody: [1.6, 1.5, 1.4, 1.3, 1.3, 1.3, 1.3, 1.2, 1.1, 1, 1, 1.1, 1.2, 1.7, 2, 2.9, 3.5, 4.8, 5.6, 7, 7.6, 8.1, 8.1, 8.1] },
  { word: "ma", meaning: "ghost", sound: "level", melody: [1.7, 1.5, 1.5, 1.3, 1, 1, .6, .4, .4, .1, -.1, -.1, -.2, -.2, -.4, -.6, -.6, -.8, -1, -1, -1.3, -1.5, -1.5, -1.7] },
];
for (const word of words) word.melody = calm(word.melody, 3);
const stage = one(".voice"), speaker = one(".portrait", stage);
speaker.insertAdjacentHTML("beforeend", `<svg class="ghost" viewBox="0 0 100 100" aria-hidden="true"><use href="#ghost"/></svg>`);
one(".picks").innerHTML = words.map(({ word, meaning, sound }) => `<button><svg viewBox="0 0 100 100" aria-hidden="true">${
  sound === "level" ? `<use href="#ghost"/>` : ["body", "head", "calm"].map((part) => `<use href="#lan-${part}"/>`).join("")
}</svg><span><b lang="vi">${word}</b>${meaning}</span></button>`).join("");
const picks = all(".picks button");
let frame, pause, calmDown, isSeen;

/** Draws the first part of the word. The share goes from 0 to 1. */
function drawVoice(melody, share) {
  const { clientWidth: width, clientHeight: height } = stage, end = share * 23, whole = Math.floor(end);
  const at = (high, step) => [width * (.16 + (.68 * step) / 23), height * (.68 - high * .061)];
  const high = melody[whole] + ((melody[whole + 1] ?? melody[whole]) - melody[whole]) * (end - whole);
  const points = [[-99, at(melody[0], 0)[1]], ...melody.slice(0, whole + 1).map(at), at(high, end)];
  const [x, y] = points.at(-1);
  one("path", stage).setAttribute("d", path(points));
  speaker.style.translate = `${x}px ${y}px`;
}

/** With a sound, the line goes along with it. Without one, the visitor only sees how it goes. */
function speak(index, audio) {
  const { melody, sound } = words[index], start = performance.now();
  cancelAnimationFrame(frame);
  clearTimeout(pause);
  calmDown?.();
  calmDown = audio ? undefined : moveMouth(speaker);
  picks.forEach((pick, place) => pick.setAttribute("aria-pressed", place === index));
  speaker.classList.remove("ghosted");
  (function draw() {
    const share = isCalm || audio?.ended ? 1 : Math.min(1, audio ? audio.currentTime / audio.duration || 0 : (performance.now() - start) / 1000);
    drawVoice(melody, share);
    if (share < 1) return (frame = requestAnimationFrame(draw));
    calmDown?.();
    speaker.classList.toggle("ghosted", sound === "level");
    if (!audio && !isCalm) pause = setTimeout(function next() {
      if (isSeen) speak(1 - index);
      else pause = setTimeout(next, 500);
    }, 2000);
  })();
}
picks.forEach((pick, index) => {
  pick.onclick = () => {
    const audio = say(words[index].sound, speaker);
    // A little slower, so that the eye can follow.
    audio.playbackRate = .7;
    speak(index, audio);
  };
});
new ResizeObserver(() => drawVoice(words[picks.findIndex((pick) => pick.ariaPressed === "true")]?.melody ?? words[0].melody, 1)).observe(stage);
new IntersectionObserver(([{ isIntersecting }]) => (isSeen = isIntersecting)).observe(stage);
speak(0);

for (const river of all(".river")) new ResizeObserver(() => flow(river)).observe(river.parentElement);

// Two cities

const sentence = [["Bố", "Ba"], ["mẹ", "má"], "ơi,", ["vào", "vô"], "đây", "ăn", ["quả", "trái"], ["dứa", "thơm"], ["này!", "nè!"]];
function show(city) {
  one(".sentence").innerHTML = sentence
    .map((word, index) => (Array.isArray(word) ? `<span class="other" style="--i:${index}">${word[city]}</span>` : `<span>${word}</span>`))
    .join(" ");
}
for (const city of all("[name=city]")) city.onchange = () => show(+city.value);
show(+one("[name=city]:checked").value);

// The pile of cards

const parts = [
  ["Fundamentals", "Say new words out loud until they stick", "numbers", "tone", "peach"],
  ["Conversation", "Chat with Cô Lan or your friend Vy", "meal", "conversation", "pink"],
  ["Story", "Hear a story, then tell it back", "story", "story", "lilac"],
];
const pile = one(".pile"), video = one("#part");
let front = 0;
pile.innerHTML = parts.map(([name, text, picture, , color]) => `<article style="background:var(--${color})">
  <b>${name}</b><small style="color:inherit">${text}</small>
  <span class="portrait"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#${picture}"/></svg></span></article>`).join("");
one(".tabs").innerHTML = parts.map(([name]) => `<button>${name}</button>`).join("");
all(".tabs button").forEach((tab, index) => (tab.onclick = () => open(index)));

function layOut(pull = 0) {
  all("article", pile).forEach((card, index) => {
    const isFront = index === front, side = (index - front + parts.length) % parts.length === 1 ? 1 : -1;
    card.style.zIndex = isFront ? 1 : 0;
    card.style.transform = isFront
      ? `translateX(${pull}px) rotate(${pull / 22}deg)` : `translateX(${side * 13}%) rotate(${side * 9}deg) scale(.94)`;
  });
}
function open(index) {
  front = index;
  layOut();
  all(".tabs button").forEach((tab, place) => tab.setAttribute("aria-pressed", place === index));
  const [name, , , clip] = parts[index];
  video.poster = `video/${clip}.webp`;
  video.src = `video/${clip}.mp4`;
  video.ariaLabel = `Recording of the app: ${name}`;
  if (video.isSeen) video.play().catch(() => {});
}
let grip;
pile.onpointerdown = (event) => {
  grip = event.clientX;
  pile.setPointerCapture(event.pointerId);
  all("article", pile)[front].classList.add("held");
};
pile.onpointermove = (event) => { if (grip != null) layOut(event.clientX - grip); };
pile.onpointerup = pile.onpointercancel = (event) => {
  if (grip == null) return;
  const pull = event.type === "pointerup" ? event.clientX - grip : 0;
  grip = null;
  all("article", pile)[front].classList.remove("held");
  // A tap brings the next card, and a pull to the right brings the one before.
  if (Math.abs(pull) < 6 && event.type === "pointerup" || pull < -60) open((front + 1) % parts.length);
  else if (pull > 60) open((front + parts.length - 1) % parts.length);
  else layOut();
};

// Recordings play only while somebody can see them.

const watcher = new IntersectionObserver((entries) => {
  for (const { target: clip, isIntersecting } of entries) {
    clip.isSeen = isIntersecting && !isCalm;
    if (clip.isSeen) clip.play().catch(() => {});
    else clip.pause();
  }
}, { threshold: 0.25 });
for (const clip of all("video")) {
  clip.controls = isCalm;
  watcher.observe(clip);
}
open(0);

// The same sentence to two people

const lines = [
  [["<mark>Con</mark> thích ăn tôm.", "<mark>Tui</mark> thích ăn tôm."], "I like shrimp."],
  [["<mark>Cô</mark> đi chợ hông?", "<mark>Bồ</mark> đi chợ hông?"], "Are you going to the market?"],
  [["<mark>Cô</mark> nói lại giùm <mark>con</mark> nha.", "<mark>Bồ</mark> nói lại giùm <mark>tui</mark> nha."], "Please say that again for me."],
];
function speakTo(listener) {
  one("dl").innerHTML = lines.map(([words, english]) => `<div><dt lang="vi">${words[listener]}</dt><dd>${english}</dd></div>`).join("");
  all("[data-listener]").forEach((button, index) => button.setAttribute("aria-pressed", index === listener));
}
all("[data-listener]").forEach((button, index) => {
  button.onclick = () => {
    speakTo(index);
    say(button.dataset.person, one(".portrait", button));
  };
});
speakTo(0);

// The waitlist. When the app is in the App Store, put its address here, and a link takes the place of each form.

const appStore = "";

for (const form of all(".waitlist")) {
  const [button, note] = [one("button", form), one("p", form)];
  if (appStore) form.outerHTML = `<a class="button" href="${appStore}">Get Saygon</a>`;
  form.onsubmit = async (event) => {
    event.preventDefault();
    button.disabled = true;
    note.textContent = "One moment…";
    const reply = await fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)) })
      .then((reply) => reply.json(), () => ({ error: "That didn’t work. Try again." }));
    button.disabled = false;
    note.textContent = reply.error ?? "You’re on the list! We’ll email you when the iPhone app is ready.";
    if (!reply.error) form.classList.add("joined");
  };
}
