# La Basthus

Site du gîte et formulaire de demande de réservation. La branche `dev` est déployée en aperçu Cloudflare avec `npx wrangler preview`.

## Développement

Lancer `npx wrangler dev` puis ouvrir l’adresse indiquée. Sans configuration d’envoi, le formulaire valide la saisie et signale que l’envoi est indisponible.

## Activer l’envoi de l’aperçu dev

1. Vérifier un domaine d’envoi dans Resend. Un sous-domaine dédié comme `envoi.labasthus.com` permet d’ajouter les entrées DNS d’envoi sans toucher aux entrées MX de la boîte OVH.
2. Dans Cloudflare Workers → labasthus → Previews → dev, définir le secret `RESEND_API_KEY` et la variable `RESERVATION_FROM_EMAIL` avec une adresse de ce domaine vérifié, par exemple `reservation@envoi.labasthus.com`. Utiliser une clé d’envoi limitée à ce domaine et la garder hors du dépôt.
3. Envoyer une demande de test depuis l’aperçu et contrôler sa réception dans `contact@labasthus.com`. Le visiteur est en Reply-To pour faciliter la réponse depuis OVH.

Le formulaire collecte les informations nécessaires au devis et transmet la demande à la boîte existante via Resend. Le Worker ne conserve pas de copie et retourne un succès après acceptation de l’e-mail par Resend. Avant la mise en ligne publique, vérifier les mentions de confidentialité et de conservation, et configurer une limite de requêtes pour `POST /api/reservation` sur le domaine de production.

## Référencement

La compétence [SEO La Basthus](.agents/skills/seo-labasthus/SKILL.md) s’applique à chaque modification de contenu. Le sitemap et les URL canoniques désignent le domaine public. Le Worker ajoute `X-Robots-Tag: noindex` aux réponses d’aperçu.

Lors de la bascule du domaine public sur cette version, vérifier la propriété Google Search Console, puis soumettre `https://www.labasthus.com/sitemap.xml`. Contrôler ensuite les pages indexées et les anciennes URL redirigées.
