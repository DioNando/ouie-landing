// Compresse les GLB sortis de Blender vers public/. Les noms de nœuds et les UV sont gardés : la scène s'en sert.
import { execSync } from 'node:child_process';
const options = '--compress meshopt --texture-compress webp --simplify false --join false --flatten false --instance false --palette false --prune-attributes false';
for (const [de, vers] of [['modele/casque.glb', 'casque'], ['modele/lettres.glb', 'lettres']])
  execSync(`npx gltf-transform optimize ${de} public/${vers}.glb ${options}`, { stdio: 'inherit' });
