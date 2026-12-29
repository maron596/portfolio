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



function initWorkThumbFallback() {
  const imgs = document.querySelectorAll(".work-thumb img[data-fallback]");

  imgs.forEach((img) => {
    const thumb = img.closest(".work-thumb");

    img.addEventListener("load", () => {
      if (!img.currentSrc.startsWith("data:") && thumb) {
        thumb.classList.remove("is-placeholder");
      }
    });

    img.addEventListener(
      "error",
      () => {
        const fallback = img.dataset.fallback;
        if (!fallback) return;
        img.src = fallback;
        if (thumb) thumb.classList.add("is-placeholder");
      },
      { once: true }
    );

    if (img.complete && img.naturalWidth === 0 && img.dataset.fallback) {
      img.src = img.dataset.fallback;
      if (thumb) thumb.classList.add("is-placeholder");
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initWorkThumbFallback();
});