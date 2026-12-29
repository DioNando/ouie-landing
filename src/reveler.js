import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Fait monter les textes `.bloc` d'une section pendant le défilement. Renvoie la fonction de nettoyage. */
export function reveler(section) {
  const mm = gsap.matchMedia();
  mm.add({ petit: '(max-width: 820px)', anime: '(prefers-reduced-motion: no-preference)' }, ({ conditions: { petit, anime } }) => {
    if (!anime) return;
    for (const el of section.querySelectorAll('.bloc'))
      gsap.from(el.children, { y: 70, opacity: 0, stagger: .12, ease: 'power2.out', scrollTrigger: { trigger: el, start: petit ? 'top bottom' : 'top 88%', end: petit ? 'bottom 104%' : 'top 58%', scrub: true } });
    // sur mobile le texte passe devant le modèle : il s'efface avant de l'atteindre
    if (petit) for (const el of section.querySelectorAll('.etape .bloc'))
      gsap.to(el, { opacity: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 52%', end: 'top 34%', scrub: true } });
  });
  return () => mm.revert();
}
