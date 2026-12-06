# BLOCKLAND — prototype voxel 3D

Un petit jeu de construction en blocs, jouable directement dans un navigateur moderne.

## Jouer

- Ouvre le site GitHub Pages du dépôt, une fois Pages activé.
- Clique sur **JOUER** puis autorise le verrouillage de la souris.
- **WASD** : marcher · **Souris** : regarder · **Espace** : sauter · **Maj** : courir.
- **Clic gauche** : casser un bloc · **Clic droit** : poser le bloc sélectionné.
- **1 à 9** : choisir un bloc · **H** : afficher l'aide · **P** : sauvegarder.
- **Échap** : libérer la souris et mettre en pause.

Le jeu est un site statique : aucune installation npm ni serveur de jeu n'est nécessaire. Three.js est chargé depuis jsDelivr.

## Lancer en local

Comme le jeu utilise des modules JavaScript, lance un petit serveur HTTP depuis ce dossier, puis ouvre son adresse dans le navigateur :

```bash
python -m http.server 8000
```

Puis visite http://localhost:8000.

## Jouer en ligne

Le prototype est publié sur Render : **https://blockland-voxel.onrender.com**. Le site se redéploie automatiquement à chaque nouveau commit sur `main`. Le tableau de bord du service est disponible à l'adresse https://dashboard.render.com/static/srv-dcatfbe8bjmc73bcmi30.

## Fonctions incluses

- Terrain voxel généré avec collines, sols, arbres et eau.
- Contrôles à la première personne, saut, gravité et collision.
- Destruction et placement de blocs avec sélection de 9 matériaux.
- Cycle jour/nuit, interface HUD et sauvegarde locale automatique.
- API de test navigateur exposée via `window.blocklandAPI`.

## Croquis

- [Fichier Figma — croquis interface](https://www.figma.com/design/dZ0WcOnzBECFHH91TKA7O6)
- La planche Canva de concept est liée dans la conversation ChatGPT.
