const reviews = document.querySelector("#avis-liste");
const controls = document.querySelector(".review-controls");
const position = controls.querySelector(".review-position");
const [previous, next] = controls.querySelectorAll("button");
const [firstCard, secondCard] = reviews.children;
const singleCard = window.matchMedia("(max-width: 560px)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function cardStep() {
  return secondCard.offsetLeft - firstCard.offsetLeft;
}

function updateControls() {
  const end = reviews.scrollWidth - reviews.clientWidth;
  controls.hidden = end <= 1;
  previous.disabled = reviews.scrollLeft <= 1;
  next.disabled = reviews.scrollLeft >= end - 1;
  if (singleCard.matches) {
    const current = Math.round(reviews.scrollLeft / cardStep()) + 1;
    const pattern = window.labasthusMessages?.["Avis {current} sur {total}"] ?? "Avis {current} sur {total}";
    const label = pattern.replace("{current}", current).replace("{total}", reviews.children.length);
    if (position.textContent !== label) position.textContent = label;
  } else {
    position.textContent = "";
  }
}

function moveReviews(direction) {
  const step = cardStep();
  const current = Math.round(reviews.scrollLeft / step);
  reviews.scrollTo({
    left: (current + direction) * step,
    behavior: reducedMotion.matches ? "instant" : "smooth",
  });
}

previous.addEventListener("click", () => moveReviews(-1));
next.addEventListener("click", () => moveReviews(1));
reviews.addEventListener("scroll", updateControls, { passive: true });
window.addEventListener("resize", updateControls);
updateControls();
reviews.classList.add("review-track-enhanced");
