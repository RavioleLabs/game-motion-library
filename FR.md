# Raviole Motion

[Ouvrir les 262 animations](https://raviolelabs.github.io/game-motion-library/?lang=fr) · [Télécharger le catalogue CSV](docs/catalog.csv) · [Serveur MCP](README.md#mcp)

Recherche un geste comme « esquive », « galoper », « sprinter » ou « nager ». Le lecteur permet de tourner autour du mannequin, d’afficher les articulations et de ralentir la lecture. Les favoris restent dans ton navigateur.

- **Mannequin animé** fournit un GLB immédiatement visible.
- **Mouvement seul** fournit les nœuds et les pistes d’animation à recibler. Il est normal que ce fichier n’affiche aucun personnage.
- **Raccord** indique si les positions, rotations et échelles locales des deux extrémités correspondent. Vérifie aussi les pieds, la vitesse et les déplacements de la racine.
- **Vidéo** fournit un aperçu silencieux pour chaque animation et 20 exemples en 1080 × 1080.

Sur les 262 mouvements, 23 ont été créés par RavioleLabs. Les 239 autres sont signés Quaternius. Le filtre CC0 porte sur les pistes seules. Le mannequin et les animaux de Quaternius restent sous CC0. Nos ajouts et nos rendus sont sous CC BY 4.0. Copie le crédit dans la fiche et précise les modifications éventuelles. [Lire les licences](ASSETS.md).

```sh
npx --yes --package=https://github.com/RavioleLabs/game-motion-library/releases/download/v3.0.0/raviolelabs-game-motion-library-3.0.0.tgz motion-mcp search "cheval" --lang fr
```

Le serveur MCP se lance sur ton ordinateur. Aucun compte ni jeton de service n’est requis. Les recherches sont locales une fois l’outil installé. Le téléchargement des fichiers utilise une connexion Internet.
