# La Basthus

Site du gîte et formulaire de demande de réservation. La branche `dev` est déployée en aperçu Cloudflare avec `npx wrangler preview`.

## Développement

Lancer `npx wrangler dev` puis ouvrir l’adresse indiquée. Wrangler simule l’envoi en local.

## Envoi des demandes de réservation

Le binding `EMAIL` de Cloudflare Email Sending est déclaré dans `wrangler.jsonc` pour la production et l’aperçu. Il envoie depuis `welcome@labasthus.com` vers la boîte OVH `contact@labasthus.com`. Le visiteur est en Reply-To pour faciliter la réponse.

Dans Cloudflare Email Sending, activer le domaine d’envoi `labasthus.com` et, si le compte l’exige, vérifier `contact@labasthus.com` comme destinataire. Conserver les entrées MX d’OVH pour la réception. Le formulaire confirme la demande quand Cloudflare accepte l’e-mail. Pour vérifier la livraison, envoyer une demande clairement identifiée comme test depuis le site et contrôler sa réception dans la boîte OVH.

## Référencement

La compétence [SEO La Basthus](.agents/skills/seo-labasthus/SKILL.md) s’applique à chaque modification de contenu. Le sitemap et les URL canoniques désignent le domaine public. Le Worker ajoute `X-Robots-Tag: noindex` aux réponses d’aperçu.

Lors de la bascule du domaine public sur cette version, vérifier la propriété Google Search Console, puis soumettre `https://www.labasthus.com/sitemap.xml`. Contrôler ensuite les pages indexées et les anciennes URL redirigées.

## Langues

Le français reste à la racine. Les versions anglaise, allemande, néerlandaise, espagnole et italienne sont sous `/en/`, `/de/`, `/nl/`, `/es/` et `/it/`. Le menu de langue garde la page équivalente.

Modifier d’abord la page française, puis ses entrées dans `translations/*.json`. Lancer `python3 scripts/localize.py` avec Python 3.12 ou supérieur pour régénérer les pages, les messages d’interface et le sitemap. Le script signale les traductions manquantes et fonctionne sans accès réseau. Garder les valeurs de formulaire stables au-delà de leur libellé traduit.
