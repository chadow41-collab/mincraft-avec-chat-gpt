# BLOCKLAND — jeu voxel multijoueur

BLOCKLAND est un jeu navigateur 3D de construction en blocs. La branche principale contient une carte déterministe, un pack de textures pixel-art, un skin joueur, des modèles Blockbench éditables et un serveur multijoueur Node.js / Socket.IO.

## Jouer en ligne

Le serveur multijoueur est publié ici : **https://blockland-multiplayer.onrender.com**. Le jeu, le client Socket.IO et le serveur WebSocket sont servis sur le même domaine.

## Démarrer une partie multijoueur

1. Ouvre [BLOCKLAND Online](https://blockland-multiplayer.onrender.com) et clique sur **MULTIJOUEUR** en haut à droite.
2. Choisis ton pseudo et le code du salon (par défaut **VILLAGE**).
3. Clique sur **REJOINDRE**.
4. Un ami ouvre la même adresse, saisit le même code de salon et rejoint.
5. Les positions des joueurs, le chat et les blocs posés/cassés sont synchronisés.

Le serveur accepte jusqu'à 12 joueurs par salon. Les codes de salon sont insensibles à la casse. Les blocs modifiés sont partagés entre les joueurs d'un même salon.

## Commandes clavier AZERTY

| Touche | Action |
|---|---|
| Z ou W | Avancer dans la direction regardée |
| S | Reculer |
| Q ou A | Aller à gauche |
| D | Aller à droite |
| Flèches directionnelles | Déplacement |
| Souris | Regarder autour de soi |
| Espace | Sauter |
| Maj | Courir |
| Clic gauche | Casser le bloc visé |
| Clic droit | Poser le bloc sélectionné |
| Molette | Bloc suivant / précédent |
| R | Bloc suivant |
| E | Se reposer dans le lit du village (récupère tous les cœurs et passe au matin) |
| F | Basculer entre première et troisième personne (skin visible) |
| 1 à 9 | Sélection directe des neuf premiers blocs |
| H | Afficher/masquer la légende |
| P | Sauvegarder localement |
| M | Compagnon GPT-6 (mode expérimental/local) |
| Échap | Libérer la souris / pause |

## Monde fixe — plus de génération aléatoire

Le générateur indépendant terrain-generator.js dessine une carte avec une graine/version fixes : 31415926 / atlas-1. La disposition du monde ne dépend pas de Math.random() ou d'une graine aléatoire.

Le générateur contient des biomes définis par coordonnées, des collines et crêtes dessinées par fonctions déterministes, des lacs à positions fixes et des arbres placés à la main. Le village est construit à des coordonnées fixes avec quatre maisons, une place, un puits et des chemins. Les autres points d'intérêt sont une tour de guet, une entrée de mine, un pont et les zones de forêt, neige et désert.

Le point de départ est toujours (0, 7, 8) en position de joueur, près du puits du village.

## Village vivant et graphismes

La scène utilise un ciel en dégradé avec étoiles nocturnes, un cycle jour/nuit, un éclairage directionnel et des ombres douces. Les lanternes du village s'allument davantage à la tombée de la nuit.

Le village accueille un golem de fer modélisé en pièces cubiques (armure, lianes et rose) et quatre villageois avec vêtements, chapeaux et professions distincts. Les villageois suivent un circuit fixe autour de la place et ont une animation de marche et de repos. Ces créatures sont des personnages d'ambiance locaux, visibles par tous les joueurs qui chargent la même carte ; elles ne sont pas encore des entités de combat ou d'interaction.

La scène a aussi reçu un éclairage plus clair et une brume plus douce. Trois moutons voxel parcourent un petit circuit fixe dans le pré à côté du village, avec une animation de tête et de pattes. Un lit en bois, matelas ivoire, couverture turquoise et oreiller est installé dans la maison en pierre. Les dix cœurs du HUD représentent désormais les vrais points de vie : une chute importante inflige des dégâts, un flash rouge et une perte de cœurs ; tomber dans le vide entraîne le retour au village. Approche-toi du lit et appuie sur **E** pour récupérer toute ta vie et passer au matin. La vie est sauvegardée localement.

## Textures, skin et Blockbench

Le pack pixel-art contient 16 tuiles détaillées de 32×32 pixels :
- herbe (dessus et côté), terre et pierre ;
- écorce, rondin (anneaux) et feuillage ;
- sable, brique, verre, eau, pavé et planches ;
- neige, glace et cristal.

Les textures actives sont regroupées dans assets/textures/blockland-atlas-v2.svg. Les 14 matériaux du jeu utilisent cet atlas avec filtrage nearest-neighbour et rendu pixel net. L'ancienne image PNG reste dans le dépôt comme version de secours.

Le skin joueur 64×64 est assets/skins/blockland-explorer.png (tenue vert émeraude, liseré doré, pantalon bleu ardoise et bottes sombres).

Deux projets Blockbench natifs sont fournis :
- assets/blockbench/Blockland_Blocks.bbmodel — atlas et blocs cubiques éditables, mis à jour avec les nouvelles textures.
- assets/blockbench/Blockland_Explorer.bbmodel — modèle cubique éditable de l'explorateur.
- assets/blockbench/Blockland_Sheep.bbmodel — modèle cubique éditable du mouton.
- assets/blockbench/Blockland_Bed.bbmodel — modèle cubique éditable du lit du village.

Pour les ouvrir dans Blockbench Web :
1. Ouvre https://web.blockbench.net/
2. Choisis **Open Model** (ou **File → Open Model**, raccourci Ctrl+O).
3. Sélectionne le fichier .bbmodel téléchargé depuis ce dépôt.

Blockbench Web peut être utilisé pour créer et modifier les modèles sans compte. Le fichier PNG du skin peut être téléchargé séparément et importé comme texture de skin.

## Lancer le serveur multijoueur en local

Prérequis : Node.js 20 ou plus récent.

Commande d'installation : npm install
Commande de démarrage : npm start

Ouvre ensuite http://localhost:10000. Le point de santé du serveur est http://localhost:10000/healthz.

Le serveur sert le jeu, les textures, le client Socket.IO et les connexions WebSocket à partir du même port.

## Déploiement Render

Le dépôt contient package.json et multiplayer-server.mjs. Crée un service **Web Service** relié à ce dépôt avec :
- Runtime : Node
- Build command : npm install
- Start command : npm start
- Region : Frankfurt (ou région proche des joueurs)
- Instance : Free pour tests entre amis ; offre payante conseillée pour des sessions publiques régulières.

Render prend en charge les connexions WebSocket entrantes sur les Web Services. La formule gratuite peut s'endormir après une période sans activité et le système de fichiers du service est éphémère.

## Limites actuelles du prototype multijoueur

- 12 joueurs maximum par salon, 40 salons en mémoire.
- Positions, chat et edits de blocs partagés en temps réel.
- Les changements de blocs sont conservés en mémoire du serveur uniquement : ils sont perdus si le processus redémarre, si le service gratuit s'endort/redémarre ou lors d'un redéploiement.
- Les villageois et le golem sont des personnages d'ambiance : pas encore de combat, d'échanges, de quêtes ou d'IA de foule.
- Pas encore de comptes, inventaire persistant, sauvegarde de monde en base de données, crafting ou protection de parcelles.
- Les collisions restent gérées principalement côté navigateur ; le serveur contrôle les coordonnées, le débit des événements et la portée des modifications de blocs.

## Structure du dépôt

- index.html — client Three.js et interface.
- terrain-generator.js — carte fixe et points d'intérêt.
- multiplayer-server.mjs — serveur HTTP et Socket.IO.
- assets/textures/ — atlas pixel-art.
- assets/skins/ — skin du joueur.
- assets/blockbench/ — projets Blockbench éditables.
- server.mjs — serveur local expérimental du pilote IA visuel.
- start-blockland-ai.bat — lanceur Windows de ce pilote expérimental.
