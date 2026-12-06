# BLOCKLAND — jeu voxel 3D

Un jeu navigateur 3D de construction en blocs, inspiré des jeux voxel. Aucune installation n'est nécessaire pour la version publiée.

## Jouer en ligne

**https://blockland-voxel.onrender.com**

Le jeu public est publié sur Render depuis la branche `main`.

## Commandes AZERTY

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
| Molette | Bloc suivant / précédent |
| `R` / `F` | Bloc suivant / précédent |
| `1` à `9` | Choisir un bloc (rangée numérique ou pavé numérique) |
| `M` | Faire apparaître GPT-6 et lancer son pilotage IA (mode local requis) |
| `H` | Afficher/masquer la légende |
| `P` | Sauvegarder |
| Échap | Libérer la souris et mettre en pause |

## Générateur de terrain

Le terrain est calculé dans le module indépendant `terrain-generator.js`. Il utilise un bruit déterministe lissé à plusieurs échelles pour former plaines, collines, forêts et déserts, avec des bassins de lacs.

Le joueur apparaît dans un village plat avec quatre maisons, une place, des chemins et un puits central.

## Pilote IA visuel (Windows)

Le compagnon GPT-6 peut être piloté par un modèle OpenAI via un petit serveur local. Le navigateur envoie une capture JPEG du jeu environ toutes les 2 secondes, le serveur la transmet à l'API OpenAI Responses, puis le jeu applique l'action JSON renvoyée.

**Important :** ce pilote est un agent API séparé de la conversation ChatGPT. Il ne transfère pas automatiquement les images dans le fil de discussion actuel. Il nécessite une clé API OpenAI, facturée séparément de l'abonnement ChatGPT.

### Installation

1. Installe Node.js 20 ou plus récent : https://nodejs.org/
2. Télécharge ce dépôt avec **Code → Download ZIP**, puis décompresse-le.
3. Double-clique sur `start-blockland-ai.bat`. Au premier lancement, il crée le fichier `.env`.
4. Ouvre `.env` dans le Bloc-notes et colle ta clé dans `OPENAI_API_KEY`.
5. Enregistre le fichier, puis relance `start-blockland-ai.bat`.
6. Ouvre **http://localhost:8787** dans ton navigateur.
7. Clique sur **JOUER**, puis appuie sur **M**. Le bouton **GPT-6 : EN DIRECT** permet d'arrêter le pilote.

Crée ta clé API dans le tableau de bord OpenAI : https://platform.openai.com/api-keys.

### Modèle et coût

Le modèle par défaut est `gpt-6.1-terra`, choisi pour l'analyse visuelle. Tu peux modifier `OPENAI_MODEL` dans `.env` avec un modèle disponible sur ton compte API.

Les images sont réduites à 960×540 et envoyées avec le niveau de détail faible pour maîtriser le coût. Le cycle attend la fin de chaque réponse, puis prend l'image suivante environ deux secondes après. Si une réponse prend plus longtemps, le rythme ralentit pour éviter les requêtes simultanées.

Les images envoyées au modèle comptent dans la facturation API. Vérifie les tarifs avant de laisser le pilote tourner longtemps : https://platform.openai.com/pricing.

### Sécurité

- La clé API reste dans `.env`, sur ton ordinateur ; elle n'est jamais envoyée au navigateur.
- Le serveur écoute uniquement sur `127.0.0.1` (localhost), pas sur Internet.
- `.env` est ignoré par Git. Ne publie jamais ce fichier et ne partage pas ta clé.
- Le bouton **GPT-6 : EN DIRECT** arrête les appels API. Échap met le jeu en pause ; le pilote attend que la partie reprenne.
- La version Render publique ne peut pas appeler le serveur local : pour piloter GPT-6, ouvre la version locale à l'adresse `http://localhost:8787`.

## Lancer le jeu sans pilote IA

Tu peux aussi lancer un serveur statique local avec :

```bash
python -m http.server 8000
```

Puis ouvre http://localhost:8000. Cette méthode permet de jouer, mais pas de lancer le pilote IA.

## Croquis

- [Figma — croquis interface](https://www.figma.com/design/dZ0WcOnzBECFHH91TKA7O6)
