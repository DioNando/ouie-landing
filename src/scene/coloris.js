/* Couleur par matière du modèle. Une matière absente garde sa couleur d'origine. `fond` teinte toute la page. */
export const COLORIS = {
  nuit:   { nom: 'Nuit',   fond: '#d6dee2', mot: '#bccad2', pastille: '#1b2c5e', matieres: {} },
  craie:  { nom: 'Craie',  fond: '#cfd9e6', mot: '#b3c3d8', pastille: '#ece7dd', matieres: { coque: '#e6e0d4', cuir: '#a87148', accent: '#ff7a1a', tissu: '#8a6a50', alu: '#efe9dd' } },
  brique: { nom: 'Brique', fond: '#ecdad2', mot: '#ddbfb2', pastille: '#b5341b', matieres: { coque: '#a82a13', cuir: '#3b1712', accent: '#ffcf9a', tissu: '#5a2a22' } },
  sauge:  { nom: 'Sauge',  fond: '#dae4d6', mot: '#bfd0b9', pastille: '#5f7d5b', matieres: { coque: '#4f6f4d', cuir: '#22302a', accent: '#f4c03c', tissu: '#4c5f50' } },
};
