// EDIT THESE TWO LISTS.
// Channel slug = last part of the channel URL: are.na/your-name/THIS-PART (public channels only).
const CHANNELS = ["arena-influences"];
const WORDS = ["threshold", "salt", "receipt", "orchard", "static", "key", "window", "borrowed"];

// Paste your form service link between the quotes to turn on submissions (e.g. https://formspree.io/f/abc123).
const SUBMIT_URL = "";

const API = "https://api.are.na/v3";
const PER = 50;
const $ = id => document.getElementById(id);
const pick = list => list[Math.floor(Math.random() * list.length)];
const pages = {};

async function get(path) {
  const res = await fetch(API + path);
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

async function randomImage() {
  const slug = pick(CHANNELS);
  const url = n => `/channels/${encodeURIComponent(slug)}/contents?per=${PER}&page=${n}`;
  let first;
  if (!pages[slug]) { first = await get(url(1)); pages[slug] = first.meta.total_pages; }
  for (let tries = 0; tries < 3; tries++) {
    const n = 1 + Math.floor(Math.random() * pages[slug]);
    const res = n === 1 && first ? first : await get(url(n));
    const images = res.data.filter(b => b.type === "Image" && b.image);
    if (images.length) return { block: pick(images), slug };
  }
  throw new Error("no images");
}

async function show() {
  $("again").disabled = true;
  $("credit").textContent = "pulling an image from are.na…";
  try {
    const { block, slug } = await randomImage();
    const img = $("image");
    img.src = block.image.medium.src;
    img.alt = block.image.alt_text || block.title || "image from are.na";
    img.hidden = false;
    const link = document.createElement("a");
    link.href = "https://www.are.na/block/" + block.id;
    link.textContent = block.title || "untitled";
    $("credit").replaceChildren(link, ` · from the channel “${slug}” · added by ${block.connection?.connected_by?.name || block.user?.name || "unknown"}`);
  } catch (e) {
    $("image").hidden = true;
    $("credit").textContent = "Couldn’t reach are.na. Wait a minute, then try another image.";
  }
  $("again").disabled = false;
}

function newWord() {
  const current = $("word").textContent;
  $("word").textContent = pick(WORDS.filter(w => w !== current));
}

$("again").onclick = show;
$("newword").onclick = newWord;
try { $("draft").value = localStorage.getItem("gp-draft") || ""; } catch (e) {}
$("draft").oninput = () => { try { localStorage.setItem("gp-draft", $("draft").value); } catch (e) {} };
$("save").onclick = () => {
  const text = `${$("draft").value}\n\n---\nimage: ${$("credit").textContent} ${$("credit").querySelector("a")?.href || ""}\nword: ${$("word").textContent}\n`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  a.download = "green-pills-draft.txt";
  a.click();
};
$("submission").onsubmit = async event => {
  event.preventDefault();
  const form = event.target;
  const status = $("status");
  if (!SUBMIT_URL) {
    status.textContent = "Submissions aren’t open yet. Your draft has not been sent; download it to keep a copy.";
    return;
  }
  form.elements.image.value = `${$("credit").textContent} ${$("credit").querySelector("a")?.href || ""}`;
  form.elements.word.value = $("word").textContent;
  const button = form.querySelector('[type="submit"]');
  button.disabled = true;
  status.textContent = "sending…";
  try {
    const res = await fetch(SUBMIT_URL, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(res.status);
    form.reset();
    try { localStorage.removeItem("gp-draft"); } catch (e) {}
    status.textContent = "Sent. Thank you.";
  } catch (e) {
    status.textContent = "That didn’t send. Your draft is still here; try again or download it.";
  }
  button.disabled = false;
};
newWord();
show();
