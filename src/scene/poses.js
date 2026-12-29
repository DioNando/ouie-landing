/* Une pose décrit tout ce que voit la caméra.
   p ouverture · yaw/pitch/roll orientation · dl/dh demi-largeur et demi-hauteur à faire tenir à l'écran
   cx/cy point du casque placé au centre · ox/oy décalage à l'écran (fraction, vers la droite et le haut)
   sx/sy amplitude du suivi de la souris · foyer 1 = haut-parleur seul · etape 0 à 4 du trajet du son · nuit fond sombre · mot 1 = les lettres du hero sont parties */
export const DEPART = { p: 0, yaw: -.42, pitch: .06, roll: 0, dl: 1.3, dh: 1.72, cx: 0, cy: .66, ox: 0, oy: .055, sx: .85, sy: .38, foyer: 0, etape: 0, nuit: 0, mot: 0 };

/* Étapes clés : [section, position dans la section, pose, courbe]. La position 0 correspond au moment
   où le haut de la section touche le haut de l'écran, 1 à celui où le bas touche le bas.
   Une position négative ou > 1 déborde, en hauteurs d'écran. Chaque pose complète la précédente. */
const demonte = { yaw: -.62, pitch: .1, dl: 3.55, dh: 2.25, cx: .22, cy: .78, oy: .1, sx: .24, sy: .05 };
const haut = { yaw: -.62, pitch: .1, roll: -1.12, dl: 2, dh: 5.2, cx: .3, cy: .3, ox: 0, oy: .16, sx: .24, sy: .05 };

export const CLEFS = {
  paysage: [
    ['demontage', 0, { mot: 1 }],
    ['demontage', .22, { p: .42, ...demonte }, 'sine.inOut'],
    ['demontage', .55, { p: 1 }],
    ['demontage', 1, {}],
    // d'abord les pièces s'en vont en pleine lumière, ensuite la nuit tombe sur le haut-parleur
    ['son', -.55, { nuit: .12, foyer: .62, dl: 2.7, dh: 1.65, cx: 1.35, cy: .25, ox: .08 }, 'sine.in'],
    ['son', -.15, { nuit: 1, foyer: 1, yaw: -.7, dl: 1.95, dh: 1.1, cx: 1.85, cy: .04, ox: .18 }],
    ['son', 'e0', { foyer: 1, yaw: -.75, pitch: .16, dl: 1.75, dh: .95, cx: 1.95, cy: 0, ox: .2, oy: .02, sx: .3, sy: .12 }, 'sine.out'],
    ['son', 'e1', { etape: 1, yaw: -1.0, dl: 1.15, dh: .62, cx: 2.62, ox: .2 }, 'sine.inOut'],
    ['son', 'e2', { etape: 2, yaw: -.55, pitch: .22, dl: 1.1, dh: .58, cx: 1.72 }, 'sine.inOut'],
    ['son', 'e3', { etape: 3, yaw: -.2, pitch: .3, dl: 1.25, dh: .68, cx: 1.72 }, 'sine.inOut'],
    ['son', 'e4', { etape: 4, yaw: .82, pitch: .1, dl: 1.55, dh: .85, cx: 1.2, ox: .17, sx: .35 }, 'sine.inOut'],
    ['confort', -.45, { nuit: 0, foyer: 0, p: .5, yaw: .2, dl: 3, dh: 2.1, cx: 0, cy: .7, ox: .08, oy: .05 }, 'sine.inOut'],
    ['confort', 'c0', { p: 0, yaw: -.5, pitch: .08, dl: 1.7, dh: 1.75, cy: .66, ox: .17, oy: .02, sx: .5, sy: .2 }, 'sine.inOut'],
    ['confort', 'c1', { yaw: .92, pitch: .04, dl: 1.25, dh: .72, cx: .66, cy: .02, ox: -.12, sx: .22, sy: .1 }, 'sine.inOut'],
    ['confort', 'c2', { yaw: -.22, pitch: .1, dl: 1.75, dh: 1.75, cx: 0, cy: .72, ox: .17, sx: .4, sy: .15 }, 'sine.inOut'],
    ['couleurs', 0, { yaw: -.75, pitch: .06, dl: 1.3, dh: 1.8, cy: .66, ox: 0, oy: .055, sx: 1.5, sy: .35 }, 'sine.inOut'],
    ['couleurs', 1, {}],
    ['fin', 0, { nuit: 1, mot: 0, yaw: -.35, dh: 1.72, sx: .85 }, 'sine.inOut'],
  ],
  portrait: [
    ['demontage', 0, { mot: 1 }],
    ['demontage', .16, { p: .3, ...haut }, 'sine.inOut'],
    ['demontage', .55, { p: 1 }],
    ['demontage', 1, {}],
    ['son', -.55, { nuit: .12, foyer: .62, roll: -.8, dl: 1.6, dh: 3.4, cx: 1.35, cy: .15 }, 'sine.in'],
    ['son', -.15, { nuit: 1, foyer: 1, roll: -.3, dl: 1.1, dh: 1.7, cx: 1.85, cy: 0 }],
    ['son', 'e0', { foyer: 1, yaw: -.75, pitch: .2, roll: -.15, dl: 1.0, dh: 1.4, cx: 1.95, cy: 0, oy: .17, sx: .3, sy: .12 }, 'sine.out'],
    ['son', 'e1', { etape: 1, yaw: -1.0, dl: .52, dh: .9, cx: 2.62 }, 'sine.inOut'],
    ['son', 'e2', { etape: 2, yaw: -.55, pitch: .25, dl: .55, dh: .9, cx: 1.72 }, 'sine.inOut'],
    ['son', 'e3', { etape: 3, yaw: -.25, pitch: .3, dl: .62, dh: 1, cx: 1.75 }, 'sine.inOut'],
    ['son', 'e4', { etape: 4, yaw: .95, pitch: .1, dl: .85, dh: 1.3, cx: 1.2 }, 'sine.inOut'],
    ['confort', -.45, { nuit: 0, foyer: 0, p: .4, yaw: .2, roll: -.6, dl: 2.2, dh: 4, cx: 0, cy: .4 }, 'sine.inOut'],
    ['confort', 'c0', { p: 0, yaw: -.5, pitch: .08, roll: 0, dl: 1.5, dh: 2.3, cy: .66, oy: .17, sx: .5, sy: .2 }, 'sine.inOut'],
    ['confort', 'c1', { yaw: .95, pitch: .04, dl: .72, dh: 1.1, cx: .66, cy: .02, sx: .22, sy: .1 }, 'sine.inOut'],
    ['confort', 'c2', { yaw: -.22, pitch: .1, dl: 1.6, dh: 2.6, cx: 0, cy: .68, oy: .19, sx: .4, sy: .15 }, 'sine.inOut'],
    ['couleurs', 0, { yaw: -.75, pitch: .06, dl: 1.55, dh: 2.1, cy: .66, oy: .15, sx: 1.5, sy: .35 }, 'sine.inOut'],
    ['couleurs', 1, {}],
    ['fin', 0, { nuit: 1, mot: 0, yaw: -.35, sx: .85 }, 'sine.inOut'],
  ],
};
export const DEPART_PORTRAIT = { ...DEPART, dl: 1.55, dh: 2.1, oy: .15 };
