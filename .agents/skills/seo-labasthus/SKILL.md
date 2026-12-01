---
name: seo-labasthus
description: Vérifier et optimiser le référencement de La Basthus lors de chaque changement de contenu public, d’image, de tarif, d’événement, d’adresse ou d’URL.
---

# SEO La Basthus

1. Repère les pages touchées sous `public/` et les informations que plusieurs pages partagent. Répercute les modifications de tarif, capacité, adresse ou services partout où elles figurent, y compris dans les données structurées.
2. Relis le titre, la méta-description, le H1, les intitulés de liens et les textes alternatifs. Adapte-les à l’intention de la page, avec du français naturel et des faits vérifiés. Utilise selon le sujet « grand gîte », « hébergement de groupe », « location de gîte de groupe », « gîte 70 personnes », « stage », « séjour associatif », « privatisation », « Baronnies provençales », « Hautes-Alpes », « gorges de la Méouge » et « près de Sisteron ». Réserve Aix-en-Provence et Marseille aux infos d’accès.
3. Vérifie la cohérence entre le contenu visible, `title`, `description`, les balises Open Graph et X, et les métadonnées historiques `itemprop`. Utilise une photo pertinente, lisible au format 1200 × 630 et disponible à une URL HTTPS absolue de production. Aligne les dimensions déclarées sur le fichier.
4. Utilise l’URL canonique HTTPS sur `www.labasthus.com`. Ajoute chaque nouvelle page indexable à `public/sitemap.xml` et relie-la depuis une page existante. Lors d’un changement d’URL, mets en place une redirection permanente vers l’équivalent dans `worker.mjs`, puis mets à jour les liens internes et le sitemap. Conserve `X-Robots-Tag: noindex` sur les aperçus.
5. Mets à jour le JSON-LD seulement pour les informations visibles et vérifiées. Vérifie le JSON, les URL et le fil d’Ariane des pages secondaires.
6. Contrôle les liens et images touchés, la présence d’un seul H1 et d’une seule canonique par page, et l’absence de titres ou descriptions en double. Si possible, teste en HTTP avec Wrangler et vérifie le build Cloudflare après publication.
