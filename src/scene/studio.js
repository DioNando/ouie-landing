import { BackSide, BoxGeometry, Color, Mesh, MeshBasicMaterial, Scene, SphereGeometry } from 'three';

/** Panneaux lumineux d'un studio photo : ils ne servent qu'aux reflets. */
export function studio() {
  const s = new Scene();
  s.add(new Mesh(new SphereGeometry(12, 32, 16), new MeshBasicMaterial({ color: new Color(.42, .47, .52), side: BackSide })));
  const panneau = (x, y, z, l, h, i, c = 0xffffff) => {
    const m = new Mesh(new BoxGeometry(l, h, .1), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(i) }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panneau(0, 8, 1, 7, 4, 7); panneau(-8, 2.5, 3, 2, 8, 7); panneau(8, 2, 2, 1.4, 8, 5, 0xfff0dc);
  panneau(3, 1, 9, 2.5, 5, 2.2); panneau(0, 1, -9, 9, 2, 3, 0xdbe8ff); panneau(0, -8, 0, 12, 12, .25);
  return s;
}
