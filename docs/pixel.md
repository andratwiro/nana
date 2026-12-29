# El nadó en píxels

Una escena petita, en píxels i animada, a dalt de la pestanya *Ara*: el nadó fa el que diu el registre. Només el llegeix: no
hi apunta mai res.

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
  La castanyera i els gegants de Reus (els Indis) es posen amb el seu barret, els dies que toca. Una peça nova = una entrada a `HATS`, `SUITS` o `SPECS` de `www/pixel.js`.
- **Les festes** (`www/festes.js`): l'habitació canvia sola segons el calendari, cada any: Reis (i l'Home dels Nassos el 31), Carnaval, 8M, Pasqua,
  Sant Jordi, Tres Tombs, Trapezi, Corpus, Sant Joan, Sant Pere, estiu, Misericòrdia, Castanyada, l'aniversari (surt del pes de naixement; una espelma
  per any), 25N i Nadal. Si n'hi ha dues alhora, es veu la més curta. Tocant-la passa alguna cosa (el tió caga, el drac treu roses…), només al mòbil que
  la toca; el 25N no té broma. A la nit s'enfosqueix.
- **Els dies que ballen** es calculen (Pasqua, Carnaval, Corpus). Els Tres Tombs s'escriuen a `festes.js` quan se sap el dia; el Trapezi és pels volts del tercer cap de setmana de maig.
- **La roba de festa** (`wear`): cada festa té la seva disfressa (menys el 25N), i només surt a l'armari els seus dies. Quan la festa s'acaba, torna a l'últim conjunt de cada dia (`day` a `data/outfit.json`).
- **Una ullada**: els tres punts gairebé amagats al peu de l'armari passen les festes una per una, només en aquell mòbil; en tancar l'armari torna la d'avui.
- **Festes de casa**: un `data/festes.js` amb el mateix format (`Festes.add(kit => ({ festes, hat, suit, specs }))`) s'afegeix a les altres i no surt mai d'allà.
  És codi que s'executa a la pàgina: només el que hagis escrit tu.
- **Els quadres**: menjades, pipís i caques d'avui, amb un punt per cada bolquer de l'objectiu; verd = fet. Tocar-los obre l'Historial.
- **Els colors** (`app.css`), una feina cadascun: blau = menjar i accions, verd = fet, groc = pendent, vermell = avís, atura o esborra.
  A la nit tot és ambre, menys els colors de la caca: aquests no es tenyeixen mai.
- **Les icones**: cada emoji de l'app es canvia pel seu dibuix de 20 × 20 (`www/icons.js`). La resta del
  codi continua escrivint emojis; un emoji nou necessita un dibuix (`node --test` ho avisa).
- S'atura quan no es veu; amb "redueix el moviment" del mòbil, queda quiet.
