import { Color, Matrix4, Vector3, Vector4 } from 'three';

/**
 * Ajoute aux matières du casque ce que les pièces rigides ne savent pas faire :
 * l'arceau qui s'écarte, la mousse qui s'enfonce, et une couleur qui se répand depuis un point.
 * Tout se calcule dans le repère du casque, donc les pièces voisines se déforment ensemble.
 */
export function creerSouplesse() {
  const u = {
    uCasque: { value: new Matrix4() }, uInverse: { value: new Matrix4() }, uFlex: { value: 0 }, uAppui: { value: new Vector4() },
    uRayon: { value: 9 }, uOrigine: { value: new Vector3(1.1, 0, 0) }, uBord: { value: 0 },
  };
  const matieres = [];
  function equiper(m) {
    const propre = { uAvant: { value: m.color.clone() }, uApres: { value: m.color.clone() } };
    matieres.push({ nom: m.name, origine: m.color.clone(), ...propre });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, propre);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>
          uniform mat4 uCasque, uInverse; uniform float uFlex; uniform vec4 uAppui; varying vec3 vCasque;`)
        .replace('#include <project_vertex>', `
          vec4 pc = uInverse * modelMatrix * vec4(transformed, 1.); vCasque = pc.xyz;
          float cote = tanh(pc.x * 3.), bas = clamp((1.8 - pc.y) / 1.8, 0., 1.35);
          vec3 ecart = pc.xyz - uAppui.xyz;
          pc.x += cote * uAppui.w * exp(-dot(ecart, ecart) / .016);
          pc.x += cote * uFlex * pow(bas, 1.5); pc.y += abs(uFlex) * .22 * bas - uFlex * .06 * (1. - bas);
          vec4 mvPosition = viewMatrix * uCasque * pc; gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform vec3 uAvant, uApres, uOrigine; uniform float uRayon, uBord; varying vec3 vCasque;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float dc = distance(vCasque, uOrigine) + .05 * sin(vCasque.y * 9. + vCasque.z * 7.);
          diffuseColor.rgb = mix(uAvant, uApres, 1. - smoothstep(uRayon - .05, uRayon, dc));`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += uApres * uBord * exp(-pow((dc - uRayon) / .05, 2.)) * 1.6;`);
    };
    m.customProgramCacheKey = () => 'souplesse';
    return m;
  }
  let t = 1;
  return {
    u, equiper,
    /** Lance la vague de couleur vers un nouveau coloris. */
    teindre(couleurs, immediat) {
      for (const m of matieres) { m.uAvant.value.copy(m.uApres.value); m.uApres.value.copy(couleurs[m.nom] ? new Color(couleurs[m.nom]) : m.origine); }
      t = immediat ? 1 : 0;
    },
    avancer(casque, dt) {
      t = Math.min(1, t + dt / 1.5);
      u.uRayon.value = t < 1 ? t * t * (3 - 2 * t) * 3.6 : 9; u.uBord.value = t < 1 ? 1 : 0;
      u.uCasque.value.copy(casque.matrixWorld); u.uInverse.value.copy(casque.matrixWorld).invert();
    },
  };
}
