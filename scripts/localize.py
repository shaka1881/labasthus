"""Generate localized, crawlable HTML and the sitemap from French pages and catalogs."""
from html import escape, unescape
from html.parser import HTMLParser
from pathlib import Path
import json
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
DOMAIN = "https://www.labasthus.com"
LANGUAGES = {"fr": "Français", "en": "English", "de": "Deutsch", "nl": "Nederlands",
             "es": "Español", "it": "Italiano"}
REGIONS = {"fr": "FR", "en": "GB", "de": "DE", "nl": "NL", "es": "ES", "it": "IT"}
PAGES = {}
for file in sorted(PUBLIC.rglob("*.html")):
    relative = file.relative_to(PUBLIC)
    if relative.parts[0] in LANGUAGES:
        continue
    path = "/" if relative.as_posix() == "index.html" else "/" + relative.with_suffix("").as_posix()
    PAGES[path] = file

UI = [
    "Langue", "Choisissez une date de départ après l’arrivée.",
    "Indiquez un groupe de 70 personnes maximum.", "Envoi en cours…",
    "Votre demande a bien été envoyée. Nous vous répondrons par e-mail pour les disponibilités et le devis.",
    "L’envoi n’a pas abouti. Réessayez ou écrivez à contact@labasthus.com.",
    "Envoyer ma demande", "Avis {current} sur {total}",
    "L’envoi est momentanément indisponible. Écrivez-nous à contact@labasthus.com.",
    "Ouvrez le formulaire sur le site de La Basthus.",
    "Rechargez la page pour envoyer le formulaire.",
    "Vérifiez votre demande et raccourcissez le message si nécessaire.",
    "Rechargez la page et réessayez.", "Indiquez votre prénom.", "Indiquez votre nom.",
    "Vérifiez votre adresse e-mail.", "Vérifiez votre numéro de téléphone.",
    "Choisissez une date d’arrivée à partir d’aujourd’hui.",
    "Choisissez un type de séjour dans la liste.",
    "Limitez votre message à 2 000 caractères.", "Indiquez un nombre de participants valide.",
]


def local_path(path, lang):
    return path if lang == "fr" else "/" + lang + path


def translatable(text):
    return bool(re.search(r"[A-Za-zÀ-ÿ]", text)) and not re.fullmatch(
        r"(?:La Basthus|JossMoz|La Dame de Savon|Instagram|Facebook|YouTube|WhatsApp|"
        r"Katharina|Joss|Colline|Yann|Elena|Rémi|Oskar|Sidonie|Louis|"
        r"31 montée de Barret le Haut|05300 Barret-sur-Méouge(?:, Hautes-Alpes)?|"
        r"[\w.+-]+@[\w.-]+\.[a-z]+)", text)


class Localizer(HTMLParser):
    def __init__(self, path, lang, catalog):
        super().__init__(convert_charrefs=False)
        self.path, self.lang, self.catalog = path, lang, catalog
        self.output, self.missing = [], set()
        self.pending = ""
        self.script = False
        self.schema = False

    def translate(self, text):
        core = text.strip()
        if not translatable(core) or self.lang == "fr":
            return text
        if core not in self.catalog:
            self.missing.add(core)
            return text
        start = len(text) - len(text.lstrip())
        end = len(text.rstrip())
        return text[:start] + self.catalog[core] + text[end:]

    def handle_data(self, data):
        self.pending += data

    def handle_entityref(self, name):
        self.pending += "&" + name + ";"

    def handle_charref(self, name):
        self.pending += "&#" + name + ";"

    def flush(self):
        if not self.pending:
            return
        if self.schema and self.lang != "fr":
            data = json.loads(self.pending)
            for item in data.get("@graph", []):
                if item.get("@type") == "BreadcrumbList":
                    for crumb in item["itemListElement"]:
                        crumb["name"] = self.translate(crumb["name"])
                        crumb["item"] = DOMAIN + local_path(urlsplit(crumb["item"]).path, self.lang)
                if item.get("@type") == "Event":
                    item["name"] = self.translate(item["name"])
                    item["description"] = self.translate(item["description"])
                    item["url"] = DOMAIN + local_path(self.path, self.lang)
            self.output.append("\n" + json.dumps(data, ensure_ascii=False, indent=2).replace("<", "\\u003c") + "\n  ")
        elif self.script or self.lang == "fr":
            self.output.append(self.pending)
        else:
            self.output.append(escape(self.translate(unescape(self.pending)), quote=False))
        self.pending = ""

    def handle_starttag(self, tag, attrs):
        self.flush()
        values = dict(attrs)
        if tag == "script":
            self.script = True
            self.schema = values.get("type") == "application/ld+json"
        if self.lang == "fr":
            self.output.append(self.get_starttag_text())
            return
        for key in ("alt", "aria-label", "title", "placeholder"):
            if key in values:
                values[key] = self.translate(values[key])
        if tag == "html":
            values["lang"] = self.lang
        if tag == "meta":
            key = values.get("name") or values.get("property") or values.get("itemprop")
            if key in ("description", "og:description", "og:title", "og:image:alt", "twitter:description",
                       "twitter:title", "twitter:image:alt", "name"):
                values["content"] = self.translate(values["content"])
            elif key in ("og:url", "twitter:url", "url"):
                values["content"] = DOMAIN + local_path(self.path, self.lang)
            elif key == "og:locale":
                values["content"] = self.lang + "_" + REGIONS[self.lang]
        if tag == "link" and values.get("rel") == "canonical":
            values["href"] = DOMAIN + local_path(self.path, self.lang)
        if tag == "a" and (href := values.get("href", "")).startswith("/") and not href.startswith("//"):
            path = urlsplit(href).path
            if path in PAGES:
                values["href"] = local_path(path, self.lang) + href[len(path):]
        if tag == "script" and values.get("src") == "/reservation.js":
            self.output.append(f'<script defer src="/i18n/{self.lang}.js"></script>\n  ')
        joined = "".join(f' {k}="{escape(v, quote=True)}"' if v is not None else f" {k}"
                         for k, v in values.items())
        self.output.append(f"<{tag}{joined}>")

    def handle_endtag(self, tag):
        self.flush()
        if tag == "script":
            self.script = self.schema = False
        self.output.append(f"</{tag}>")

    def handle_decl(self, decl):
        self.flush()
        self.output.append(f"<!{decl}>")

    def handle_comment(self, data):
        self.flush()
        self.output.append(f"<!--{data}-->")


def render(path, source, lang, catalog):
    parser = Localizer(path, lang, catalog)
    # Strip generated navigation and alternate links when French sources are regenerated.
    source = re.sub(r"\s*<!-- languages -->.*?<!-- /languages -->", "", source, flags=re.S)
    source = re.sub(r"\s*<!-- alternates -->.*?<!-- /alternates -->", "", source, flags=re.S)
    parser.feed(source)
    parser.close()
    parser.flush()
    html = "".join(parser.output)
    label = parser.translate("Langue")

    def flag(code):
        country = "gb" if code == "en" else code
        return f'<img class="language-flag" src="/images/flags/{country}.png" width="18" height="12" alt="">'

    links = "".join(f'<li><a href="{local_path(path, code)}" lang="{code}" hreflang="{code}"'
                    f'{(" aria-current=\"page\"" if code == lang else "")}>{flag(code)}{name}</a></li>'
                    for code, name in LANGUAGES.items())
    switch = (f'\n      <!-- languages -->\n      <details class="language-switch">'
              f'<summary aria-label="{escape(label)}: {LANGUAGES[lang]}">{flag(lang)}{lang.upper()}</summary>'
              f'<ul>{links}</ul></details>\n      <!-- /languages -->\n    ')
    html = re.sub(r"(</nav>\s*<a class=\"button button-green\"[^>]*>[^<]*</a>)\s*",
                  lambda match: match[1] + switch, html, count=1)
    alternates = "\n  <!-- alternates -->\n" + "".join(
        f'  <link rel="alternate" hreflang="{code}" href="{DOMAIN}{local_path(path, code)}">\n'
        for code in LANGUAGES) + f'  <link rel="alternate" hreflang="x-default" href="{DOMAIN}{path}">\n  <!-- /alternates -->\n'
    html = html.replace("</head>", alternates + "</head>", 1)
    for value in UI:
        parser.translate(value)
    return html, parser.missing


def build():
    sources = {path: file.read_text() for path, file in PAGES.items()}
    for lang in LANGUAGES:
        catalog = {} if lang == "fr" else json.loads((ROOT / "translations" / f"{lang}.json").read_text())
        for path, source in sources.items():
            html, missing = render(path, source, lang, catalog)
            if missing:
                raise ValueError(f"{lang} {path}: missing translations: {sorted(missing)}")
            filename = PAGES[path].relative_to(PUBLIC)
            target = PUBLIC / filename if lang == "fr" else PUBLIC / lang / filename
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(html)
        if lang != "fr":
            messages = {key: catalog.get(key, key) for key in UI}
            target = PUBLIC / "i18n" / f"{lang}.js"
            target.parent.mkdir(exist_ok=True)
            target.write_text("window.labasthusMessages = " + json.dumps(messages, ensure_ascii=False, indent=2) + ";\n")
    sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    for path in sorted(PAGES):
        for lang in LANGUAGES:
            sitemap += f"  <url><loc>{DOMAIN}{local_path(path, lang)}</loc></url>\n"
    (PUBLIC / "sitemap.xml").write_text(sitemap + "</urlset>\n")


if __name__ == "__main__":
    build()
