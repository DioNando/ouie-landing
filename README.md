# Ouïe

Page de démonstration autour d'un casque audio en 3D : il se démonte au défilement, montre comment un courant devient un son, se remonte, change de couleur et joue un rythme.

Vue 3, Three.js et GSAP. Le casque et les lettres sont générés par des scripts Python dans Blender. Le son est synthétisé par le navigateur, sans fichier audio.

**[Voir la page](https://dionando.github.io/ouie-landing/)**

## Lancer

```
npm install
npm run dev
```

`npm run build` produit le site dans `dist/`.

## Où régler quoi

| Quoi | Fichier |
|---|---|
| Angle, zoom et ouverture à chaque moment du défilement | `src/scene/poses.js` |
| Nom, texte et position des pièces | `src/scene/pieces.js` |
| Coloris | `src/scene/coloris.js` |
| Rythme et notes | `src/son.js` |

## Refaire les modèles

Il faut Blender 5.3 et, pour la police, `pip install fonttools brotli skia-pathops`.

```
blender -b --factory-startup -P modele/casque.py
python modele/police.py node_modules/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2 modele/anybody.ttf
blender -b --factory-startup -P modele/lettres.py
npm run modele
```

Police des titres : [Anybody](https://fonts.google.com/specimen/Anybody), sous licence OFL.
