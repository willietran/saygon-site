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

let playing;
function say(sound, place) {
  playing?.pause();
  const audio = (playing = new Audio(`sound/${sound}.mp3`));
  if (!place) return audio.play().catch(() => {});
  let beat = 0;
  const mouth = setInterval(() => place.show(syllables[beat++ % syllables.length]), 165);
  place.classList.add("talking");
  const stop = () => {
    clearInterval(mouth);
    place.classList.remove("talking");
    place.show("calm");
  };
  audio.onended = audio.onpause = stop;
  audio.play().catch(stop);
}

for (const person of all(".stage .person"))
  person.onclick = () => say(person.dataset.person, one(".portrait", person));

// Everybody looks at the pointer.
addEventListener("pointermove", ({ clientX, clientY }) => {
  for (const head of all(".stage .head")) {
    const { left, width } = head.getBoundingClientRect();
    head.style.setProperty("--tilt", `${Math.max(-7, Math.min(7, (clientX - left - width / 2) / 90))}deg`);
  }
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

// The board. Each line is the pitch of Cô Lan's own recording, measured by the app's PitchTracker, in semitones above
// 200 Hz.

const words = [
  ["ma", "ghost", "level", [1.7, 1.5, 1.5, 1.3, 1, 1, .6, .4, .4, .1, -.1, -.1, -.2, -.2, -.4, -.6, -.6, -.8, -1, -1, -1.3, -1.5, -1.5, -1.7]],
  ["má", "mom", "rising", [1.6, 1.5, 1.4, 1.3, 1.3, 1.3, 1.3, 1.2, 1.1, 1, 1, 1.1, 1.2, 1.7, 2, 2.9, 3.5, 4.8, 5.6, 7, 7.6, 8.1, 8.1, 8.1]],
  ["mà", "but", "falling", [-1.8, -1.8, -1.8, -1.8, -1.9, -2.1, -2.7, -3, -3.3, -3.5, -3.8, -4.1, -4.5, -4.8, -5.2, -5.5, -5.8, -6, -6.3, -6.5, -6.5, -6.6, -6.6, -6.6]],
  ["mả", "grave", "dip", [1.7, 1.7, 2, 2, 2.2, 2.2, 2.2, 2.7, 2.7, 3.2, 3.2, 3.2, 3.7, 3.7, 3.7, 4.1, 4.1, 4.4, 4.4, 4.4, 4.5, 4.5, 4.6, 4.6]],
  ["mạ", "rice seedling", "low", [-2.4, -2.5, -2.5, -2.7, -2.9, -2.9, -3.3, -3.4, -3.6, -3.6, -3.6, -3.6, -3.6, -3.4, -3.2, -3.2, -2.9, -2.7, -2.5, -2.5, -2.5, -2.4, -2.4, -2.4]],
].map(([word, meaning, sound, line]) => ({ word, meaning, sound, line }));

const board = one(".board"), teacher = one(".verdict .portrait"), steps = 24, reach = 10;
/** A soft curve that bends at each point. */
const path = (points) => points.reduce((curve, [x, y], index) => {
  const next = points[index + 1];
  return curve + (next ? `Q${x} ${y} ${(x + next[0]) / 2} ${(y + next[1]) / 2}` : `L${x} ${y}`);
}, `M${points[0]}`);
const drawn = (line) => path(line.map((height, step) => [100 + (800 * step) / (steps - 1), 200 - (200 * height) / reach]));
let target = words[1];

one(".words").innerHTML = words
  .map(({ word, meaning }) => `<button><b lang="vi">${word}</b><small>${meaning}</small></button>`).join("");
all(".words button").forEach((button, index) => {
  button.onclick = () => {
    choose(words[index]);
    say(target.sound, teacher);
  };
});

function choose(word) {
  target = word;
  all(".words button").forEach((button, index) => button.setAttribute("aria-pressed", words[index] === word));
  for (const line of ["hers", "guide"]) one(`.${line}`).setAttribute("d", drawn(word.line));
  one(".yours").removeAttribute("d");
  board.classList.remove("right", "wrong");
  tell(`Draw “${word.word}”`, "The gray line is Cô Lan’s voice.");
}

function tell(title, text) {
  one(".verdict b").textContent = title;
  one(".verdict p span").textContent = text;
}

let points = [];
const place = ({ clientX, clientY }) => {
  const { left, top, width, height } = board.getBoundingClientRect();
  return [(1000 * (clientX - left)) / width, Math.max(0, Math.min(400, (400 * (clientY - top)) / height))];
};
board.onpointerdown = (event) => {
  board.setPointerCapture(event.pointerId);
  points = [place(event)];
  board.classList.remove("right", "wrong");
  board.classList.add("used");
  teacher.classList.add("listening");
};
board.onpointermove = (event) => {
  if (!points.length) return;
  // Time only goes forward.
  const next = place(event);
  if (next[0] > points.at(-1)[0]) points.push(next);
  one(".yours").setAttribute("d", path(points));
};
board.onpointerup = () => {
  const line = points;
  stopDrawing();
  if (line.length < 2 || line.at(-1)[0] - line[0][0] < 150) return tell("A little longer", "Draw from the left to the right.");
  judge(heights(line));
};
board.onpointercancel = stopDrawing;

function stopDrawing() {
  points = [];
  teacher.classList.remove("listening");
}

/** The heights of the visitor's line at the same steps as in Cô Lan's lines. */
function heights(line) {
  const [start, end] = [line[0][0], line.at(-1)[0]];
  return Array.from({ length: steps }, (_, step) => {
    const x = start + ((end - start) * step) / (steps - 1);
    const next = Math.max(1, line.findIndex((point) => point[0] >= x));
    const [[x1, y1], [x2, y2]] = [line[next - 1], line[next]];
    return ((200 - (y1 + ((y2 - y1) * (x - x1)) / (x2 - x1))) * reach) / 200;
  });
}

function judge(yours) {
  const distance = ({ line }) => line.reduce((sum, height, step) => sum + (height - yours[step]) ** 2, 0);
  const said = words.reduce((best, word) => (distance(word) < distance(best) ? word : best));
  const isRight = said === target;
  board.classList.add(isRight ? "right" : "wrong");
  if (isRight) all(".words button")[words.indexOf(said)].classList.add("done");
  if (all(".words .done").length === words.length) tell("All five!", "Now try it with your voice.");
  else if (isRight) tell(`That is “${said.word}”`, `It means “${said.meaning}”. Try another word.`);
  else if (target.word === "má" && said.word === "ma") tell("You said “ma”", "You just called your mom a ghost.");
  else tell(`You said “${said.word}”`, `That means “${said.meaning}”, not “${target.meaning}”.`);
  say(said.sound, teacher);
}
choose(target);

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
  ["Fundamentals", "Words and phrases, from memory", "numbers", "words", "peach"],
  ["Conversation", "She asks. You answer out loud.", "meal", "conversation", "pink"],
  ["Story", "Listen first. Then tell it back.", "story", "story", "lilac"],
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
      .then((reply) => reply.json(), () => ({ error: "That did not work. Try again." }));
    button.disabled = false;
    note.textContent = reply.error ?? "You are on the list. We will write to you.";
    if (!reply.error) form.classList.add("joined");
  };
}
