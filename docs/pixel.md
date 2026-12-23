# L'aspecte Píxel

Un segon aspecte per a la pestanya *Ara*: una escena petita, en píxels i animada, on el nadó fa el que diu el registre.
Es tria tocant el nom o l'avatar: **Clàssic** (per defecte) o **Píxel**. Cada mòbil recorda el seu.
L'escena només llegeix el registre: no hi apunta mai res, i les hores, els recomptes i els botons no canvien.

| Es veu | Quan |
|---|---|
| Menja, cors, la panxa s'omple | hi ha una menjada en marxa |
| Content, mou els peus | els 45 minuts després de menjar |
| Es xucla el puny | ha passat el temps normal entre menjades (la mediana) |
| …i pensa en un biberó | ha passat més del que és habitual (el percentil 75) |
| Fa pudor, una mosca | fa més del que és habitual (percentil 75) que ningú apunta cap bolquer |
| Dorm | mode nit i no toca res |
| Sol a la finestra (de dia) | la vitamina D d'avui està feta; si no, un núvol |
| Espurnes | s'acaba d'apuntar un bolquer o la vitamina D |

- **El seu ritme**: els temps surten dels últims 10 dies, dia (7–21 h) i nit per separat. Amb menys de 8 mostres: menjar
  2 h 30 / 3 h, bolquer 5 h de dia i 6 h 30 de nit. Sempre dins d'uns límits raonables.
- **Sempre simpàtic**: no plora, no es posa malalt, no hi ha barra de vida, i no empitjora com més es triga. "Fa pudor" vol
  dir "ningú no ho ha apuntat". Febre i vòmits no hi surten.
- **L'armari**: tocant el nadó riu i s'obre l'armari (barrets, roba, ulleres, i 🎲). El conjunt és
  compartit: tots els mòbils la veuen vestida igual (`data/outfit.json`, a part del registre).
  Una peça nova = una entrada a `HATS`, `SUITS` o `SPECS` de `www/pixel.js`.
- S'atura quan no es veu; amb "redueix el moviment" del mòbil, queda quiet.
