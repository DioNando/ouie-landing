/* x s'éloigne de la tête (inversé tout seul à gauche), quand = ordre de départ (0 = la première).
   repere : [côté qui porte l'étiquette, position, longueur du trait, point d'accroche]
   son : nouvelle abscisse dans la partie « son » ; les pièces sans `son` y disparaissent */
export const PIECES = {
  capot:    { x: 2.42, quand: 0, tour: 2, nom: 'Capot', texte: 'Le disque en aluminium qui ferme la coque. Il se dévisse en premier et donne accès à tout le reste.', repere: ['G', 'bas', 46, [1.08, -.3, 0]] },
  etrier:   { x: 2.12, y: .1, quand: .08, nom: 'Étrier', texte: 'La fourche qui tient la coque par deux pivots. Elle laisse l’écouteur s’incliner selon la forme de la tête.', repere: ['G', 'gauche', 44, [.95, .33, .34]] },
  glissiere:{ x: 2.12, y: .42, quand: .1, nom: 'Glissière', texte: 'La tige crantée qui coulisse dans l’arceau pour régler la hauteur.', repere: ['G', 'gauche', 30, [.95, .75, 0]] },
  molette:  { x: 1.72, y: -.06, z: .3, quand: .1, nom: 'Molette', texte: 'Le bouton de volume, strié pour se trouver au doigt sans regarder.', repere: ['D', 'bas', 26, [.915, -.35, .33]] },
  coque:    { x: 1.72, quand: .14, nom: 'Coque', texte: 'Le boîtier rigide. Son volume d’air fait partie du son, surtout dans les graves.', repere: ['D', 'haut', 24, [.95, .45, 0]] },
  circuit:  { x: 1.38, son: 1.72, quand: .22, tour: 1, nom: 'Circuit', texte: 'La carte qui reçoit le signal, le convertit et l’amplifie. Une seule suffit, dans l’oreille droite.', repere: ['D', 'haut', 112, [1.01, .26, 0]] },
  batterie: { x: 1.38, quand: .22, nom: 'Batterie', texte: 'Elle occupe l’oreille gauche et équilibre le poids du circuit, logé à droite.', repere: ['G', 'haut', 110, [1.01, .2, 0]] },
  mousse:   { x: 1.12, quand: .28, nom: 'Mousse acoustique', texte: 'Ses alvéoles absorbent l’onde qui part vers l’arrière, pour qu’elle ne rebondisse pas dans la coque.', repere: ['G', 'bas', 46, [.99, -.27, 0]] },
  aimant:   { x: .92, son: 1.0, quand: .34, tour: 1, nom: 'Aimant', texte: 'Fixé à son support, il crée le champ magnétique dans lequel la bobine se déplace.', repere: ['D', 'bas', 50, [.9, -.21, 0]] },
  bobine:   { x: .70, son: .66, quand: .40, tour: -1, nom: 'Bobine', texte: 'Un fil de cuivre enroulé. Le courant du signal la fait avancer et reculer devant l’aimant.', repere: ['G', 'bas', 100, [.895, -.075, 0]] },
  membrane: { x: .54, son: .50, quand: .46, nom: 'Membrane', texte: 'Collée à la bobine, elle pousse l’air à chaque mouvement. C’est elle que l’on entend.', repere: ['D', 'bas', 100, [.84, -.196, 0]] },
  baffle:   { x: .32, quand: .52, nom: 'Baffle', texte: 'La plaque qui sépare l’avant de l’arrière du haut-parleur. Ses trous règlent la pression d’air.', repere: ['G', 'bas', 84, [.83, -.44, 0]] },
  grille:   { x: .13, quand: .57, nom: 'Grille', texte: 'Un tissu qui laisse passer le son et arrête la poussière.', repere: ['D', 'bas', 56, [.8, -.27, 0]] },
  coussinet:{ x: -.03, quand: .6, nom: 'Coussinet', texte: 'Il entoure l’oreille, isole du bruit et répartit la pression autour du pavillon.', repere: ['G', 'bas', 34, [.69, -.46, 0]] },
  coussin_arceau: { y: -.02, quand: .32, nom: 'Coussin d’arceau', texte: 'Sept bourrelets pour répartir le poids sur le crâne.', repere: ['', 'bas', 44, [0, 1.66, 0]] },
  arceau:   { y: .28, quand: .26, nom: 'Arceau', texte: 'Une lame d’acier à ressort. Elle maintient les deux écouteurs contre la tête.', repere: ['', 'cote', 60, [.82, 1.27, 0]] },
  housse:   { y: .56, quand: .2, nom: 'Housse', texte: 'Le cuir surpiqué qui recouvre le dessus de l’arceau.', repere: ['', 'cote', 60, [.50, 1.66, 0]] },
};
export const CLES = Object.keys(PIECES);
