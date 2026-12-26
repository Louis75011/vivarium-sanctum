/*
 * Bande-annonce : des vues du jeu, mises en mouvement par le lecteur commun (bande.js).
 */
if (window.SalleBande) {
  window.SalleBande.init(Object.assign({
    "titre": "Vivarium Sanctum : Silva Mirabilis",
    "album": {
      "lignes": [
        "VIVARIUM SANCTUM",
        "Silva Mirabilis"
      ],
      "devise": "Omnis creatura Dei bona",
      "vues": [
        [
          "img/bande/2.jpg",
          "Lucus Viridis : le Bois Vert, ses coffres et ses sanctuaires"
        ],
        [
          "img/bande/3.jpg",
          "Combat sauvage : trois compagnons contre trois bêtes"
        ],
        [
          "img/bande/4.jpg",
          "Palus Sepulta : le grappin, d'anneau en anneau"
        ],
        [
          "img/bande/5.jpg",
          "Claustrum Ruinae : l'éclat de lumière dissipe l'ombre"
        ],
        [
          "img/bande/6.jpg",
          "L'arbre de techniques : trois branches par monstre"
        ],
        [
          "img/bande/7.jpg",
          "Face au gardien du sommet : le combat de gardien"
        ]
      ]
    }
  },
  { titreVisible: () => typeof Game !== 'undefined' && Boolean(Game.top && Game.top.isTitle) }));
}
