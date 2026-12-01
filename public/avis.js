const reviews = document.querySelector("#avis-liste");
const controls = document.querySelector(".review-controls");
const [previous, next] = controls.querySelectorAll("button");

function updateControls() {
  const end = reviews.scrollWidth - reviews.clientWidth;
  previous.disabled = reviews.scrollLeft <= 1;
  next.disabled = reviews.scrollLeft >= end - 1;
}

function moveReviews(direction) {
  const [first, second] = reviews.children;
  const distance = second.offsetLeft - first.offsetLeft;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  reviews.scrollBy({ left: distance * direction, behavior: reducedMotion ? "instant" : "smooth" });
}

previous.addEventListener("click", () => moveReviews(-1));
next.addEventListener("click", () => moveReviews(1));
reviews.addEventListener("scroll", updateControls, { passive: true });
window.addEventListener("resize", updateControls);
updateControls();
controls.hidden = false;
