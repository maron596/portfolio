async function injectFragment(url, target, position = "beforeend") {
  const res = await fetch(url);
  if (!res.ok) return;
  const html = await res.text();
  target.insertAdjacentHTML(position, html);
}

document.addEventListener("DOMContentLoaded", async () => {
  const headerPlaceholder = document.querySelector("[data-include='header']");
  if (headerPlaceholder) {
    await injectFragment("/portfolio/components/header.html", headerPlaceholder, "afterbegin");
  }
});

// <head> はDOM構築中なるべく早く差し込む
(async () => {
  await injectFragment("/portfolio/components/head.html", document.head, "beforeend");
})();