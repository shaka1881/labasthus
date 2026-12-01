const messageFor = (text) => window.labasthusMessages?.[text] ?? text;
const form = document.querySelector("#booking-form");
const status = document.querySelector("#form-status");
const submit = form.querySelector("button");
const { arrivee, depart, adultes, enfants, nourrissons, type } = form.elements;

function todayInFrance() {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${date.year}-${date.month}-${date.day}`;
}

function validateStay() {
  const nextDay = new Date(`${arrivee.value}T12:00:00Z`);
  if (Number.isFinite(nextDay.getTime())) {
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    depart.min = nextDay.toISOString().slice(0, 10);
  } else {
    depart.min = arrivee.min;
  }
  depart.setCustomValidity(depart.value && depart.value < depart.min
    ? messageFor("Choisissez une date de départ après l’arrivée.") : "");
  const guests = Number(adultes.value) + Number(enfants.value) + Number(nourrissons.value);
  adultes.setCustomValidity(guests > 70 ? messageFor("Indiquez un groupe de 70 personnes maximum.") : "");
}

arrivee.min = todayInFrance();
validateStay();
form.addEventListener("input", validateStay);
for (const link of document.querySelectorAll("[data-stay]")) {
  link.addEventListener("click", () => { type.value = link.dataset.stay; });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  validateStay();
  if (!form.reportValidity()) return;

  submit.disabled = true;
  submit.textContent = messageFor("Envoi en cours…");
  status.removeAttribute("data-error");
  status.textContent = "";

  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json();
    if (!response.ok) {
      status.dataset.error = "";
      status.textContent = messageFor(result.message);
      if (result.field && form.elements.namedItem(result.field)) {
        const input = form.elements.namedItem(result.field);
        input.focus();
        input.setCustomValidity(messageFor(result.message));
        input.reportValidity();
        input.addEventListener("input", () => input.setCustomValidity(""), { once: true });
        return;
      }
    } else {
      form.reset();
      validateStay();
      status.textContent = messageFor("Votre demande a bien été envoyée. Nous vous répondrons par e-mail pour les disponibilités et le devis.");
    }
  } catch {
    status.dataset.error = "";
    status.textContent = messageFor("L’envoi n’a pas abouti. Réessayez ou écrivez à contact@labasthus.com.");
  } finally {
    submit.disabled = false;
    submit.textContent = messageFor("Envoyer ma demande");
  }
  status.focus();
});
