# Sillage Capital

Démo bilingue d’un site vitrine de capital-risque. La marque, le portefeuille, l’équipe, les visuels et les offres sont illustratifs.

La démo est prévue à l’adresse [novaiaweb.com/cr](https://novaiaweb.com/cr). Le Worker dédié et ses deux routes sont définis dans deploy/wrangler.jsonc.

Depuis la racine du dépôt, démarrer un serveur statique avec Python 3.

    python -m http.server 8782 --bind 127.0.0.1 --directory site

Ouvrir [la démo](http://127.0.0.1:8782/), [la billetterie](http://127.0.0.1:8782/checkout.html) ou [l’administration](http://127.0.0.1:8782/admin.html).

Les formulaires et paiements sont simulés. Le navigateur conserve les modifications éditoriales et les transactions d’essai. L’administration permet de modifier les entrées existantes, de prévisualiser et de tester la publication. Les enregistrements vocaux sont des extraits de démonstration synthétisés, avec transcription.

Pour un hébergement statique, utiliser le dossier **site** comme racine. Il contient les pages, les données bilingues, les illustrations originales, les extraits audio et les polices sous licence SIL OFL.
