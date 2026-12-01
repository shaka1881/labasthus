const mailbox = "contact@labasthus.com";
const unavailable = "L’envoi est momentanément indisponible. Écrivez-nous à contact@labasthus.com.";
const stayTypes = new Set(["Stage ou retraite", "Séjour associatif", "Famille ou amis", "Résidence artistique", "Autre"]);

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function todayInFrance() {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${date.year}-${date.month}-${date.day}`;
}

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(`${value}T12:00:00Z`));
}

async function readForm(request) {
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let length = 0;
  let text = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    length += value.byteLength;
    if (length > 8192) {
      await reader.cancel();
      throw new Error("Form payload too large");
    }
    text += decoder.decode(value, { stream: true });
  }
}

async function reservation(request, env) {
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  }
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return json({ message: "Ouvrez le formulaire sur le site de La Basthus." }, 403);
  }
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") {
    return json({ message: "Rechargez la page pour envoyer le formulaire." }, 415);
  }

  let form;
  try {
    form = await readForm(request);
    if (!form || typeof form !== "object" || Array.isArray(form)) throw new Error("Invalid form");
  } catch {
    return json({ message: "Vérifiez votre demande et raccourcissez le message si nécessaire." }, 400);
  }

  const field = (name) => typeof form[name] === "string" ? form[name].trim() : "";
  const invalid = (name, message) => json({ field: name, message }, 422);
  if (field("website")) return json({ message: "Rechargez la page et réessayez." }, 400);
  const prenom = field("prenom");
  const nom = field("nom");
  const email = field("email");
  const telephone = field("telephone");
  const arrivee = field("arrivee");
  const depart = field("depart");
  const type = field("type");
  const message = field("message");
  if (!prenom || prenom.length > 80 || /[\r\n]/.test(prenom)) return invalid("prenom", "Indiquez votre prénom.");
  if (!nom || nom.length > 80 || /[\r\n]/.test(nom)) return invalid("nom", "Indiquez votre nom.");
  if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return invalid("email", "Vérifiez votre adresse e-mail.");
  if (!/^[\d+(). -]{7,32}$/.test(telephone) || telephone.replace(/\D/g, "").length < 7) return invalid("telephone", "Vérifiez votre numéro de téléphone.");
  if (!isDate(arrivee) || arrivee < todayInFrance()) return invalid("arrivee", "Choisissez une date d’arrivée à partir d’aujourd’hui.");
  if (!isDate(depart) || depart <= arrivee) return invalid("depart", "Choisissez une date de départ après l’arrivée.");
  if (type && !stayTypes.has(type)) return invalid("type", "Choisissez un type de séjour dans la liste.");
  if (message.length > 2000) return invalid("message", "Limitez votre message à 2 000 caractères.");

  const counts = {};
  for (const name of ["adultes", "enfants", "nourrissons"]) {
    const raw = field(name) || (name === "adultes" ? "" : "0");
    if (!/^\d{1,2}$/.test(raw) || Number(raw) > 70 || (name === "adultes" && Number(raw) === 0)) {
      return invalid(name, "Indiquez un nombre de participants valide.");
    }
    counts[name] = Number(raw);
  }
  if (counts.adultes + counts.enfants + counts.nourrissons > 70) {
    return invalid("adultes", "Indiquez un groupe de 70 personnes maximum.");
  }
  if (!env.RESEND_API_KEY || !env.RESERVATION_FROM_EMAIL) {
    return json({ message: unavailable }, 503);
  }

  const yesNo = (name) => field(name) === "oui" ? "Oui" : "Non";
  const text = [
    `Prénom : ${prenom}`,
    `Nom : ${nom}`,
    `E-mail : ${email}`,
    `Téléphone : ${telephone}`,
    "",
    `Arrivée : ${formatDate(arrivee)}`,
    `Départ : ${formatDate(depart)}`,
    `Dates flexibles : ${yesNo("flexible")}`,
    `Adultes : ${counts.adultes}`,
    `Enfants (2 à 16 ans) : ${counts.enfants}`,
    `Nourrissons (moins de 2 ans) : ${counts.nourrissons}`,
    `Type de séjour : ${type || "Non précisé"}`,
    `Draps : ${yesNo("draps")}`,
    `Ménage : ${yesNo("menage")}`,
    "",
    `Autre demande : ${message || "Aucune précision"}`,
  ].join("\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.RESERVATION_FROM_EMAIL,
        to: [mailbox],
        reply_to: email,
        subject: "La Basthus | Nouvelle demande de réservation",
        text,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return json({ message: unavailable }, 502);
    return json({ ok: true });
  } catch {
    return json({ message: unavailable }, 502);
  }
}

const formerPages = new Map([
  ["/accueil-labasthus", "/"],
  ["/qui-sommesnous", "/le-projet"],
  ["/evenements-liste", "/evenements"],
  ["/reserver", "/#reservation"],
  ["/contact", "/#acces"],
]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    if (path === "/api/reservation") return reservation(request, env);
    if (formerPages.has(path)) return Response.redirect(new URL(formerPages.get(path), url), 301);

    const response = await env.ASSETS.fetch(request);
    if (url.hostname === "www.labasthus.com" || url.hostname === "labasthus.com") return response;

    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
