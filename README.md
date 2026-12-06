# BLOCKLAND — prototype voxel 3D

Un jeu navigateur 3D de construction en blocs, inspiré des jeux voxel. Aucune installation ni compte n'est nécessaire pour jouer.

## Jouer en ligne

**https://blockland-voxel.onrender.com**

Le site est publié sur Render depuis la branche `main`. Tableau de bord : https://dashboard.render.com/static/srv-dcatfbe8bjmc73bcmi30.

## Commandes

| Touche | Action |
|---|---|
| `Z` ou `W` | Avancer dans la direction regardée |
| `S` | Reculer |
| `Q` ou `A` | Aller à gauche |
| `D` | Aller à droite |
| Flèches directionnelles | Déplacement |
| Souris | Regarder autour de soi |
| Espace | Sauter |
| Maj | Courir |
| Clic gauche | Casser le bloc visé |
| Clic droit | Poser le bloc sélectionné |
| Molette de la souris | Bloc suivant / précédent |
| `R` / `F` | Bloc suivant / précédent |
| `1` à `9` (rangée AZERTY ou pavé numérique) | Choisir directement un matériau |
| `M` | Faire apparaître / retirer le compagnon GPT-6 qui suit le joueur |
| `H` | Afficher/masquer la légende des touches |
| `P` | Sauvegarder maintenant |
| Échap | Libérer la souris et mettre en pause |

Sur un clavier AZERTY, utilise ZQSD. Pour changer le bloc tenu, tourne la molette ou utilise R/F ; la rangée numérique et le pavé numérique fonctionnent aussi.

## Générateur de terrain

Le terrain est calculé dans le module indépendant `terrain-generator.js`. Il utilise un bruit déterministe lissé à plusieurs échelles pour former des plaines, des collines, des zones forestières et désertiques, ainsi que des bassins de lacs.

Le point de départ est placé dans un village sûr et plat avec quatre maisons, une place, des chemins et un puits central. Le générateur renvoie une carte de blocs et des fonctions de hauteur et de biome, indépendamment du moteur de rendu.

## Fonctions du prototype

- Monde de blocs généré de façon procédurale.
- Village de départ et terrain multi-biomes.
- Déplacement à la première personne, saut, gravité et collisions.
- Destruction et placement de 9 matériaux, sélection à la molette ou avec R/F.
- Compagnon voxel GPT-6 à apparition avec M, piloté par une IA locale de suivi autonome.
- Cycle jour/nuit et interface HUD.
- Sauvegarde locale automatique.
- API de contrôle de test exposée via `window.blocklandAPI`.

## Lancer en local

Les modules JavaScript ont besoin d'un serveur HTTP. Depuis ce dossier :

```bash
python -m http.server 8000
```

Ouvre ensuite http://localhost:8000.

Three.js est chargé depuis jsDelivr.

## Croquis

- [Figma — croquis interface](https://www.figma.com/design/dZ0WcOnzBECFHH91TKA7O6)
- La planche Canva de concept est liée dans la conversation ChatGPT.
