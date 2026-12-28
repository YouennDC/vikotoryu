# Vikotoryu

Un shoot'em up roguelike en pixel art pour téléphone, à jouer au pouce : trois univers, dix vaisseaux, dix dragons.

**Installer sur Android :** ouvrir [Vikotoryu.apk](https://github.com/YouennDC/vikotoryu/blob/main/Vikotoryu.apk), toucher le bouton de téléchargement, puis ouvrir le fichier. Les versions suivantes arrivent toutes seules dans le jeu.

- `game/` : le jeu (Phaser 4, JavaScript). `node bots.mjs 40 normal hayabusa habitue 0 2` fait jouer les robots de test.
- `version.txt` : la liste des fichiers et leurs empreintes, lue par l'appli au lancement.
- `android/` : l'appli qui affiche le jeu. `build.sh` la fabrique, avec la clé de signature, qui n'est pas ici.
- `art/` : les scripts qui dessinent toutes les images.

## Publier une version

1. Changer `VERSION` dans `game/js/main.js`.
2. `python3 android/version.py game 7 2 "Ce qui change" version.txt`
3. Envoyer sur `main`. Les téléphones la proposent au lancement suivant.
