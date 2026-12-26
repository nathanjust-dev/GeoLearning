# GeoLearning

Application web pour apprendre le traçage en chaudronnerie : l'élève construit lui-même le développé d'une pièce, à la règle et au compas.

**État : étape 1 sur 8.** La base du projet est en place, aucun niveau n'est encore jouable.

## Installer (une seule fois)

1. Installer [Node.js](https://nodejs.org) (version « LTS », 22.12 ou plus récente) et [Git](https://git-scm.com).
2. Récupérer le projet et ses dépendances :

```bash
git clone https://github.com/nathanjust-dev/GeoLearning.git
cd GeoLearning
git switch claude/practical-goldberg-1nxkco
npm install
```

## Lancer l'application

```bash
npm run dev
```

Ouvrir ensuite l'adresse affichée, en général <http://localhost:5173>. Pour arrêter : `Ctrl + C`.

## Récupérer une nouvelle étape

```bash
git pull
npm install
```

## Vérifier

| Commande | Rôle |
|---|---|
| `npm test` | Lance les tests automatiques |
| `npm run build` | Vérifie le code et prépare la version à mettre en ligne |

## Où trouver quoi

- `src/` : le code de l'application
- [docs/decisions.md](docs/decisions.md) : les décisions prises
- [docs/plan.md](docs/plan.md) : les étapes de développement
- [docs/pieces.md](docs/pieces.md) : le catalogue des pièces
- [docs/sources.md](docs/sources.md) : les sources
- [docs/questions-ouvertes.md](docs/questions-ouvertes.md) : ce qui reste à trancher
