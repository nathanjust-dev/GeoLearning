# Vidéos courtes

Fabrique des vidéos verticales (1080 × 1920, 30 images/s) pour YouTube Shorts et TikTok, à partir des tracés de l'application. Rien dans `src/` n'est modifié : le script lit seulement les tracés, les calculs et les couleurs.

```bash
bash videos/installer.sh
```

```bash
node videos/produire.mjs tangentes-point
```

Il faut aussi `npm install`, `ffmpeg`, Python 3, Playwright avec Chromium et la police Inter. L'installation télécharge la voix Kokoro (environ 350 Mo) et une petite reconnaissance vocale (70 Mo), qui donne l'instant de chaque mot.

| Fichier | Rôle |
|---|---|
| `scenes/*.json` | Le texte d'une vidéo : phrases en anglais et en français, gestes montrés, titres et hashtags. Il sert aux sous-titres et à la voix. |
| `constructions.mjs` | Constructions propres aux vidéos : ellipse à 24 points, cylindre coupé en biais et son enroulement |
| `produire.mjs` | Montage, images, encodage, sous-titres et texte de publication |
| `son.py` | Voix, et bruit de crayon calculé, donc libre de droits |
| `controles.mjs` | Contrôles par le calcul : une figure inexacte arrête la production |
| `sorties/` | Les fichiers produits, non enregistrés dans le dépôt |

- Dans une phrase, `*mot*` met le mot en orange. Chaque phrase fait 8 mots au maximum.
- Dans une phrase, `|` sépare les groupes de mots. Chacun s'affiche seul sur une ligne, à l'instant où la voix le dit.
- `cascade` : durée pour lancer de nombreux traits l'un après l'autre. `roule` : la tôle s'enroule pendant cette phrase.
- `--voix af_heart` change de voix, et `--voix am_michael+am_fenrir` en mélange deux. L'élan vient du débit (`DEBIT` dans `son.py`) et d'une lecture exclamative, sans changer les sous-titres. `--images 0,12.5` ne produit que des images fixes de contrôle, dans `videos/.cache/`.
- Si la phrase dure plus longtemps que le tracé, le tracé ralentit.
