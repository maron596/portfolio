async function injectFragment(url, target, position = "beforeend") {
  try {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} (${url})`);
    }
    const html = await res.text();
    target.insertAdjacentHTML(position, html);
  } catch (err) {
    console.error("[include.js]", err);
  }
}

// <head> はなるべく早く差し込む
const headPromise = injectFragment(
  "/portfolio/components/head.html",
  document.head,
  "beforeend"
);

document.addEventListener("DOMContentLoaded", async () => {
  await headPromise;

  const headerPlaceholder = document.querySelector('[data-include="header"]');
  if (!headerPlaceholder) return;

  // プレースホルダーごと差し替えたい場合は beforeend ではなく outerHTML / replaceWith を使う
  await injectFragment(
    "/portfolio/components/header.html",
    headerPlaceholder,
    "afterend"
  );
  headerPlaceholder.remove();
});