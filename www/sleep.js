"use strict";
// Son: what the research says about baby sleep, a timeline of what's coming (from her age), and her nights as seen
// from the feed log. Reading only: nothing here writes to the log.
// Rules for the content: only what studies or safe-sleep bodies support, each point with its source; no "regressions"
// as fixed events, no wake-window numbers, no countdowns to dated changes, no sleep training before 6 months.
// Not medical advice. An optional data/sleep.json (outside the repo) adds a family's own reading list: see renderSleepOwn.

// ---------- what the research says (folds, in groups) ----------
const SLEEP_GUIDE = [
  { h: "Primer, la seguretat" },
  { id: "segur", t: "🛏️ Son segur, a cada son", li: [
    "Sempre panxa amunt, també a les migdiades, en una superfície ferma i plana, sense res més al bressol: ni coixins, ni protectors, ni peluixos, ni mantes soltes. De panxa avall, només desperta i vigilada.",
    "Amb els peus tocant el peu del bressol, perquè no pugui lliscar cap avall.",
    "A la vostra habitació, en el seu bressol, com a mínim els 6 primers mesos. Després, on us vagi bé a vosaltres.",
    "Un bressol de colit (enganxat al vostre llit) és bo si està ben fixat, sense cap espai entre els dos matalassos i a la mateixa altura.",
    "Habitació a 16–20 °C, un sac de dormir de la seva mida en lloc de mantes, i sense barret a dins de casa. Si té el pit o el clatell suats, li sobra roba.",
    "El xumet a l'hora de dormir protegeix: oferiu-lo quan la lactància ja vagi bé (sovint cap a les 3–4 setmanes). Si li cau dormint, no cal tornar-l'hi a posar.",
    "Donar el pit i posar-li les vacunes també redueixen el risc de mort sobtada. El fum, en canvi, l'augmenta molt: ni a casa ni al cotxe, ni a la roba.",
    "Res que pesi ni que l'inclini: ni sacs o embolcalls amb pes, ni hamaques o coixins inclinats, ni nius o reductors dins del bressol.",
    "Els monitors de respiració o de pulsació no eviten la mort sobtada: no en necessiteu cap per estar tranquils.",
  ], src: "AAP 2022 (Moon, Pediatrics), NHS, Lullaby Trust, AEP" },
  { id: "llit", t: "🤱 Si us podeu adormir donant el pit", li: [
    "De nit és molt fàcil adormir-se mentre menja. El lloc més perillós de tots és el sofà o una butaca: mai.",
    "Si veieu que us podeu adormir, és menys perillós fer-ho al vostre llit preparat abans: matalàs ferm, sense coixins ni edredó a prop d'ella, lluny de forats entre el llit i la paret, i ningú més al llit (ni germans ni animals).",
    "Ella panxa amunt, a l'altura del pit de la mare, mai entre els dos adults. Mai la deixeu sola en un llit d'adult, ni una estona.",
    "Aquestes regles són per a nadons de pit. Si pren biberó, les guies diuen que dormi al seu propi espai, al costat del llit.",
    "Quan us desperteu, torneu-la al seu bressol, panxa amunt.",
    "Mai compartir llit si algú del llit fuma (encara que sigui fora de casa), si la mare va fumar durant l'embaràs, si algú ha begut alcohol o ha pres medicaments o drogues que fan dormir, si va néixer prematura (abans de les 37 setmanes) o amb poc pes (menys de 2,5 kg), si té febre o està malalta, o si esteu esgotats de manera extrema.",
    "L'Associació Espanyola de Pediatria desaconsella compartir llit els 3 primers mesos. Parleu-ne amb la llevadora: és una conversa normal i us ajudarà a fer-ho el més segur possible.",
  ], src: "AAP 2022, Lullaby Trust, UNICEF UK Baby Friendly, Academy of Breastfeeding Medicine (protocol 6), AEP" },
  { id: "fora", t: "🚗 Dormir fora del bressol", li: [
    "Si s'adorm a la cadireta del cotxe, a la hamaca o al cotxet, passa-la al bressol quan pugueu: no són per a dormir-hi de manera habitual, sobretot els 4 primers mesos.",
    "A la motxilla o el fulard: ben enganxada a vosaltres, la cara sempre a la vista, prou a prop per fer-li un petó al cap, la barbeta lluny del pit, i l'esquena ben recolzada.",
  ], src: "AAP 2022, Lullaby Trust, UK Sling Consortium (TICKS)" },
  { id: "embolcall", t: "🌯 Embolcallar", li: [
    "No és necessari, i no és del tot neutre: en una gran revisió, embolcallar augmentava el risc de mort sobtada en totes les postures, una mica panxa amunt (prop del doble) i molt de costat o panxa avall.",
    "L'AAP i el NHS l'accepten amb condicions; Basis i la Lullaby Trust són més reticents. Si l'embolcalleu, només panxa amunt.",
    "Una tela fina, fins a les espatlles, i els malucs fluixos (les cames doblegades, mai estirades i estretes). Res més a sobre: ni manta ni barret.",
    "Es deixa el primer dia que intenti girar-se, tingui l'edat que tingui. Mai si té febre o està malalta.",
    "Mai embolcallada si dorm al vostre llit.",
  ], src: "Pease 2016 (Pediatrics, metaanàlisi), AAP (HealthyChildren), NHS, Lullaby Trust, Basis" },
  { id: "urgent", t: "🚨 Urgències, sense esperar", li: [
    "Menys de 3 mesos i febre de 38 °C o més: a urgències, sense esperar el pediatre.",
    "Li costa respirar, s'enfonsa entre les costelles, fa pauses llargues o té els llavis blavosos: 112.",
    "Molt difícil de despertar, molt flàccida, o un plor feble o agut que no és el seu: 112 o urgències.",
    "Una erupció de taquetes que no desapareixen quan hi premeu un got, una convulsió, o la fontanel·la (el bonyet tou del cap) inflada: 112 o urgències.",
    "No menja, massa adormida per mamar, menys bolquers molls, ho vomita tot: 061 o urgències.",
    "Per a qualsevol dubte, a qualsevol hora: 061 Salut Respon.",
  ], src: "NICE NG143 (febre en menors de 5 anys), NHS" },
  { id: "pediatre", t: "📞 Quan parlar amb la llevadora o el pediatre", li: [
    "Les primeres setmanes, si passa més de 4 hores de nit sense menjar abans de recuperar bé el pes, o si costa molt de despertar-la per menjar.",
    "Ronca la majoria de nits, fa pauses en la respiració o respira amb esforç dormint.",
    "Un canvi brusc en el son amb febre, dolor o menjant menys.",
    "Quan les nits us estan esgotant: també és un motiu, per a vosaltres.",
  ], src: "NHS, AAP" },

  { h: "Les primeres setmanes i mesos" },
  { id: "dianit", t: "🌗 El dia i la nit s'aprenen", li: [
    "En néixer no té rellotge intern: dorm a estones repartides pel dia i la nit.",
    "El ritme de dia i nit apareix cap a les 8–12 setmanes (melatonina i cortisol comencen a fer cicle).",
    "Hi ajuda: llum i vida normal de dia (sortir a fora), i de nit foscor, veu baixa i menjades tranquil·les.",
  ], src: "McGraw 1999, Joseph 2015, Harrison 2004" },
  { id: "senyals", t: "🥱 Senyals de son", li: [
    "Fixar-se en els seus senyals funciona millor que el rellotge.",
    "Primers senyals: badalla, mira al buit, gira la cara, fa moviments més bruscos, es frega els ulls o les orelles.",
    "Senyals tardans: plora, s'arqueja, costa de calmar. Si hi arribeu, primer calmar-la i després dormir.",
    "Si fa sorolls o es mou dormint, espereu un moment abans d'agafar-la: sovint és son actiu i continua dormint.",
    "\"Adormida però desperta\" és un consell molt repetit, però per sota dels 6 mesos l'efecte que s'ha trobat és petit o cap. Proveu-ho si funciona; si no, adormir-la al pit o als braços és igual de vàlid, i no crea cap \"mal hàbit\".",
  ], src: "NHS, Raising Children Network, Basis" },
  { id: "pit", t: "🍼 Menjar i dormir van junts", li: [
    "Amb pit es desperten més sovint que amb biberó, perquè la llet materna es digereix més de pressa. És normal.",
    "Tot i així, en un estudi amb 133 pares i mares de nadons de 3 mesos, els que donaven el pit de nit dormien uns 40–45 minuts més que els que donaven fórmula.",
    "Un biberó de fórmula o cereals a la nit no allarga el son de manera clara, i els cereals al biberó no es recomanen.",
    "Començar els sòlids abans no arregla les nits: en un gran assaig, començar-los als 3 mesos va donar uns 16 minuts més de son als 6 mesos. Efecte petit: la recomanació continua sent cap als 6 mesos.",
  ], src: "Doan 2007, Perkin 2018 (estudi EAT), Basis, OMS" },
  { id: "quant", t: "⏱️ Quant dormen", li: [
    "Les primeres setmanes, entre 9 i 20 hores al dia són normals (la mitjana, unes 14–15). Dues criatures sanes poden dormir 10 hores de diferència.",
    "Pauta de l'OMS per edats: 0–3 mesos, 14–17 h; 4–11 mesos, 12–16 h; 1–2 anys, 11–14 h; 3–4 anys, 10–13 h (migdiades incloses). Són marges, no objectius.",
    "Migdiades, a grans trets: moltes i curtes els primers mesos; unes 2 cap a l'any; 1 entre els 12 i els 18 mesos; i moltes la deixen entre els 3 i els 5 anys.",
  ], src: "Galland 2012, OMS 2019" },
  { id: "plor", t: "😢 El plor de les primeres setmanes", li: [
    "Plorar molt les primeres setmanes és normal: unes 2 hores al dia de mitjana fins a les 6 setmanes, i baixa clarament a partir de les 8–9 setmanes (cap a una hora a les 10–12).",
    "Sol concentrar-se al vespre. No vol dir que no mengi prou ni que ho feu malament: el que diu si menja prou és el pes i els bolquers.",
    "\"Còlic\" vol dir només molt de plor (més de 3 hores al dia, més de 3 dies a la setmana, durant més d'una setmana) en un nadó sa. No és cap malaltia de la panxa, i passa. No és culpa vostra: en un estudi, aquests plors llargs eren igual de freqüents fos quin fos l'estil de criança.",
    "Braços, pell amb pell, bressolar, soroll suau, passejar-la o el xumet la poden calmar. L'evidència és modesta: proveu el que us funcioni.",
    "Un truc per provar: caminar amb ella en braços uns 5 minuts sense parar i després seure 5–8 minuts abans de deixar-la al bressol. Ve d'un estudi petit (21 nadons) i encara no s'ha provat com a tal.",
    "Si us supera, deixeu-la al bressol, sortiu un moment i respireu: mai sacsejar-la.",
    "Al pediatre si el plor és diferent (agut, feble), si menja menys o si us preocupa. Amb febre i menys de 3 mesos, a urgències.",
  ], src: "Wolke 2017 (metaanàlisi), St James-Roberts 2006, Ohmura 2022, NHS" },
  { id: "soroll", t: "🔉 Soroll blanc", li: [
    "Pot ajudar, però fluix: per sota de 50 dB (com una conversa en veu baixa), a uns 2 metres i mai dins del bressol.",
    "Un estudi va provar 14 aparells: tots passaven de 50 dB a 30 cm al màxim, i 3 passaven de 85 dB.",
  ], src: "Hugh 2014 (Pediatrics)" },
  { id: "nits", t: "🌙 Les nits llargues arriben, però a ritmes molt diferents", li: [
    "Despertar-se a la nit és normal durant molt de temps, sobretot amb pit. Adormir-la al pit també és normal.",
    "Als 6 mesos, unes 4 de cada 10 criatures encara no fan 6 hores seguides, i això no afecta ni el seu desenvolupament ni l'estat d'ànim de la mare.",
    "Als 12 mesos, unes 3 de cada 10 encara no els fan. Dormir de mitjanit a les 5 arriba a ritmes molt diferents i amb anades i tornades.",
    "Les primeres setmanes, una tirada llarga no és un objectiu: fins que no guanya bé pes, de nit cal que mengi com a mínim cada 4 hores.",
  ], src: "Pennestri 2018, Henderson 2010, NHS, AAP" },
  { id: "nit3", t: "🕒 A les 3 de la matinada, per ordre", li: [
    "<b>Segura?</b> Panxa amunt, al seu bressol, res al voltant, ni massa calor.",
    "<b>Gana?</b> Els primers mesos, molt sovint. Menjada tranquil·la, llum baixa, sense joc.",
    "<b>Incòmoda?</b> Bolquer molt brut, calor (pit o clatell suats) o fred, mocs.",
    "<b>Espereu un moment.</b> Si només es queixa, potser és son actiu o un despertar entre cicles i es torna a adormir.",
    "<b>Calmar.</b> Veu baixa, contacte, xiuxiueig, el pit o el xumet. No començar el dia: ni llum forta, ni pantalles.",
    "<b>Us supera?</b> Deixeu-la segura al bressol, sortiu uns minuts, respireu o desperteu l'altre.",
  ], src: "NHS, Basis, Raising Children Network" },

  { h: "Rutines i maneres de fer" },
  { id: "rutina", t: "🔁 Rutina sí, rellotge exacte no", li: [
    "Una rutina d'anar a dormir (els mateixos passos cada nit: per exemple bany, menjada, cançó, llum apagada) té suport: en un assaig amb criatures de 7 a 36 mesos van adormir-se abans i despertar-se menys.",
    "En una enquesta a famílies de criatures de 0 a 5 anys, com més nits es feia la rutina, millor dormien (és una associació, no una prova).",
    "Unes hores d'anar a dormir més o menys regulars s'associen a menys problemes; no cal un rellotge exacte. Uns mateixos passos en un altre lloc també funcionen (de viatge, a casa dels avis).",
    "Matís: els dos estudis de Mindell els va finançar un fabricant de productes de bany per a nadons, amb investigadors seus. Revisions independents també troben que la rutina és el que té el suport més fort.",
  ], src: "Mindell 2009, Mindell 2015, Kelly 2013, NSW Health 2024 (revisió de l'evidència)" },
  { id: "entrenar", t: "🎯 Entrenar el son: opcional, i més endavant", li: [
    "Els mètodes (amb plor graduat, o sense, com endarrerir l'hora d'anar a dormir) s'han estudiat sobretot a partir dels 6 mesos. Abans no aporten beneficis: ni menys plor ni menys problemes després.",
    "Milloren el son a curt termini, segons el que expliquen els pares. El plor graduat i la cadira (seure al costat i allunyar-se a poc a poc) s'han seguit fins als 5–6 anys: ni danys ni avantatges, i el vincle i l'estat d'ànim dels pares eren iguals. Als 2 anys, fins i tot menys depressió de les mares.",
    "De l'extinció (deixar-la plorar sense entrar mai) no hi ha seguiment llarg. És la més dura per als pares, i molts ho deixen.",
    "Respondre-hi i adormir-la al pit també és una opció vàlida: cap estudi mostra que faci mal.",
    "Unes pautes suaus des del naixement (rutina, i esperar un moment abans d'agafar-la per veure si es calma sola) van donar una mica més de son en un assaig.",
    "Si en trieu un: quan hi estigueu tots dos d'acord, en un moment tranquil (sense malaltia, viatge ni canvis grans), i amb constància 1–2 setmanes. Si us fa patir massa, parar també està bé.",
  ], src: "Douglas 2013, Mindell 2006, Hiscock 2008, Price 2012, Gradisar 2016 (12 mesos de seguiment), Paul 2016 (INSIGHT), Basis" },
  { id: "debat", t: "⚖️ On els experts no coincideixen", li: [
    "La seguretat està molt acordada: panxa amunt, sense fum, res al bressol, mai al sofà, i el pit protegeix. Les discrepàncies grans són dues: compartir llit i entrenar el son.",
    "Compartir llit: tothom coincideix que el sofà, el fum, l'alcohol, les drogues i un nadó prematur el fan molt perillós. El debat és el llit preparat amb pares sans que no fumen. L'AAP (EUA) diu que mai; l'AEP el desaconsella els 3 primers mesos; el Regne Unit i Noruega diuen que el més segur és el bressol, però expliquen com fer-ho si passa.",
    "Per què: un estudi que ajuntava 5 estudis (Carpenter 2013) hi va trobar risc els primers 3 mesos fins i tot sense fum ni alcohol (baix en absolut, unes 0,23 morts per 1.000 contra 0,08, però unes 5 vegades més); un altre (Blair 2014) no en va trobar un de clar sense factors perillosos, amb una mostra petita. Fan servir dades i definicions diferents.",
    "Entrenar el son: una escola (Mindell, Hiscock, Price) diu que els mètodes suaus funcionen a curt termini i no fan mal; l'altra (Basis, Helsenorge) diu que els despertars són normals, que els estudis mesuren sobretot el que expliquen els pares, i prefereix ajustar expectatives i repartir-se la nit. Totes dues coincideixen: abans dels 6 mesos no aporten res, i no fer-ho tampoc fa mal.",
    "Quan dues fonts serioses diuen coses diferents, sovint no és que una menteixi: valoren diferent els mateixos riscos i beneficis.",
  ], src: "Carpenter 2013, Blair 2014, Ball 2017, Douglas 2013, AAP 2022, AEP, NHS, Helsenorge" },
  { id: "apuntar", t: "📊 Apuntar el son?", li: [
    "Les primeres setmanes no cal: el seu son és gairebé aleatori, i els registres dels pares sobreestimen el que dorm (comparats amb sensors de moviment).",
    "Les prediccions de les apps de son (\"finestres de vigília\", \"sweet spot\") no s'han provat mai de manera independent: són costums, no recerca.",
    "Si teniu un dubte concret (per exemple a 4–6 mesos, si les nits es compliquen), un diari de 1–2 setmanes amb \"s'adorm\" i \"es desperta\" ja basta.",
    "A \"Què ve\", l'app mostra els intervals entre preses de nit a partir de les menjades, sense apuntar res més.",
  ], src: "Sadeh (actigrafia), Galland 2012" },
  { id: "cursos", t: "🚩 Vigileu en qualsevol curs o llibre", li: [
    "Garanties del tipus \"dormirà tota la nit en X dies\".",
    "\"Regressions\" venudes com a fets mèdics amb data fixa.",
    "Números exactes de finestres de vigília atribuïts a \"la ciència\".",
    "Entrenar el son abans dels 4–6 mesos.",
    "Horaris de menjades rígids (posen en risc la llet materna).",
    "Productes \"imprescindibles\" per dormir: sacs amb pes, nius, coixins inclinats, monitors.",
    "I per llegir un estudi: un assaig diu més que una enquesta; mireu l'edat de les criatures; \"funciona\" sovint vol dir \"els pares diuen que es desperta menys\" unes setmanes; i qui ho diu, i què ven.",
  ], src: "" },

  { h: "Més endavant (6 mesos – 3 anys)" },
  { id: "dhora", t: "🌅 Es desperta molt d'hora", li: [
    "És molt comú, i hi ha poca recerca. Les guies proposen: habitació ben fosca al matí, no començar el dia (llum, joc, esmorzar) fins a una hora raonable, i no endarrerir gaire l'hora d'anar a dormir: anar a dormir massa tard no la fa dormir més al matí.",
  ], src: "Raising Children Network, NHS" },
  { id: "canvis", t: "🧳 Malalties, viatges i canvi d'hora", li: [
    "Malalta, dorm pitjor i necessita més de vosaltres: atendre-la és el primer. Quan es posa bona, torneu a la rutina de sempre.",
    "De viatge, els mateixos passos d'anar a dormir i alguna cosa coneguda (el sac, el xumet) ajuden més que l'horari.",
    "Al canvi d'hora, o bé moure l'hora d'anar a dormir 10–15 minuts cada dia uns dies abans, o bé canviar-la de cop: en pocs dies s'adapta.",
  ], src: "Raising Children Network, AAP" },
  { id: "pantalles", t: "📱 Pantalles i llum al vespre", li: [
    "L'OMS aconsella cap pantalla abans dels 2 anys i menys d'1 hora al dia als 2–4 anys (com menys, millor). L'AAP hi fa una excepció per a les videotrucades amb la família.",
    "La llum forta i les pantalles al vespre endarrereixen la son: llums baixos i càlids l'última hora.",
  ], src: "OMS 2019, AAP" },
  { id: "malsons", t: "😱 Malsons o terrors nocturns", li: [
    "Malson: sol passar a la segona meitat de la nit; es desperta espantada, us reconeix i se'n recorda. Calmar-la i fer-li companyia.",
    "Terror nocturn: sol passar a les primeres hores després d'adormir-se; crida o plora amb els ulls oberts però no està desperta, no us reconeix i l'endemà no se'n recorda. No cal despertar-la (sovint ho empitjora): només vigilar que no es faci mal. Es passa sol.",
    "Els terrors són més freqüents entre els 3 i els 8 anys. Si són molt sovint, dormir una mica més (anar a dormir abans) en sol reduir el nombre. Si passen a la mateixa hora cada nit, el NHS proposa despertar-la uns 15 minuts abans d'aquella hora durant 2 setmanes.",
  ], src: "AAP, NHS" },
  { id: "llitgran", t: "🛏️ Del bressol al llit", li: [
    "No hi ha pressa: el bressol pot quedar fins que intenti sortir-ne (sovint entre els 2 i els 3 anys) o fins que hi sigui massa gran.",
    "Quan feu el canvi: llit baix o matalàs a terra, la seva habitació revisada (mobles fixats a la paret, endolls, finestres) i una barrera a l'escala.",
  ], src: "AAP, Raising Children Network" },
  { id: "ronca", t: "😮‍💨 Roncar", li: [
    "Roncar de tant en tant, amb un refredat, és normal.",
    "Roncar la majoria de nits, fer pauses en la respiració, respirar per la boca o estar molt cansada de dia són motius per anar al pediatre: pot ser apnea del son, sovint per amígdales o vegetacions grans, i té tractament.",
  ], src: "AAP 2012 (apnea del son infantil)" },

  { h: "I vosaltres?" },
  { id: "pares", t: "💛 El vostre son i el vostre estat d'ànim", li: [
    "Dormir poc ho fa tot més difícil, i és un dels motius de la depressió a l'embaràs o el primer any, que tenen prop d'1 de cada 8 mares i 1 de cada 10 pares (en els pares, més entre els 3 i els 6 mesos). L'ansietat és igual de freqüent. Té tractament, i demanar ajuda és fer-ho bé.",
    "Organitzar-se ajuda: torns de nit (un dorm unes 4–5 hores seguides amb taps i a una altra habitació mentre l'altre està de guàrdia), que l'altre faci els canvis i l'adormi després de menjar, i acceptar ajuda de dia per dormir una estona.",
    "Senyals per demanar ajuda: tristesa, angoixa o irritabilitat gairebé cada dia durant més de 2 setmanes, no gaudir de res, no poder dormir ni quan ella dorm, sentir-se incapaç o culpable, preocupació constant o atacs de pànic, o pensaments que fan por.",
    "En els pares sovint es veu diferent: irritabilitat, enuig, aïllar-se, treballar o beure més, cansament i mal de cap.",
    "Urgent, el mateix dia (urgències o 112): si les primeres setmanes després del part la mare està confusa, molt agitada o eufòrica, no dorm gens, sent o veu coses que no hi són, o té idees estranyes. Pot ser una psicosi postpart: és rara (1–2 de cada 1.000), però és una urgència i es cura bé amb tractament ràpid.",
    "On: la llevadora de l'ASSIR, el metge de família o el CAP (us poden derivar a salut mental perinatal, també als pares); 061 Salut Respon les 24 hores; 024 si teniu pensaments de fer-vos mal; 112 en una emergència.",
  ], src: "NICE CG192, Woody 2017 (mares), Paulson 2010 (pares), Gencat Canal Salut" },
];

// ---------- what's coming (age in days; [from, to]) ----------
// Only changes research supports. "why" = why sleep can change then; "do" = what helps. Shown with age ranges, never a
// countdown: every child gets there at her own time.
const SLEEP_STEPS = [
  { at: [0, 42], t: "Son repartit pel dia i la nit", why: "Encara no té rellotge intern. Es desperta per menjar cada 2–3 hores, de dia i de nit, i la meitat del son és son actiu: es mou, fa sorolls i obre els ulls sense estar desperta.", do: "Son segur a cada son. Fins que no guanyi bé pes, de nit no més de 4 hores sense menjar. Llum de dia i foscor de nit per anar-li ensenyant la diferència." },
  { at: [14, 84], t: "Les setmanes de més plor", why: "Les primeres 6–8 setmanes ploren de mitjana unes 2 hores al dia, sobretot al vespre. A partir de les 8–9 setmanes baixa clarament, cap a la meitat a les 10–12. Les tardes i els vespres poden ser difícils.", do: "Calmar-la com us funcioni (braços, pell amb pell, soroll suau, passejar). És una fase i passa. Si us supera, deixeu-la segura al bressol i respireu." },
  { at: [42, 84], t: "El dia i la nit se separen", why: "Cap a les 8–12 setmanes el cos comença a fabricar melatonina de nit. Les nits s'allarguen i els dies es tornen més desperts.", do: "Seguir amb dia lluminós i nit fosca. Una rutina curta d'anar a dormir es pot començar ja." },
  { at: [56, 150], t: "Primeres tirades llargues de nit", why: "Moltes criatures fan una tirada de 4–6 hores a la primera part de la nit en algun moment entre els 2 i els 4 mesos. Les edats varien molt, amb pit sovint més tard, i van i venen: als 3–4 mesos només 1 de cada 3 encadena la nit de manera regular.", do: "No cal fer res per aconseguir-ho. Si no arriba, és normal." },
  { at: [60, 150], t: "Deixar d'embolcallar", why: "Quan comença a intentar girar-se, embolcallada no podria posar les mans per apartar la cara. Pot passar abans d'aquesta edat.", do: "Si l'embolcalleu, deixeu-ho el primer dia que intenti girar-se. Un sac de dormir amb els braços fora la manté abrigada." },
  { at: [90, 150], t: "El son canvia de forma (cap als 4 mesos)", why: "Real i ben estudiat: el son madura i els cicles es tornen més semblants als d'un adult (però més curts, d'uns 50–60 minuts), amb despertars breus entre cicle i cicle. Si s'adorm sempre de la mateixa manera (al pit, als braços), pot demanar-la a cada despertar. Popularment se'n diu \"regressió dels 4 mesos\", però no és cap retrocés: és un pas endavant.", do: "Paciència unes setmanes. Si les nits es compliquen molt, és un bon moment per llegir sobre opcions, sense pressa." },
  { at: [120, 210], t: "Es gira tota sola", why: "Practicar habilitats noves (girar-se, i més tard asseure's, gatejar o posar-se dreta) la pot despertar uns dies.", do: "Posar-la sempre panxa amunt. Si es gira tota sola en totes dues direccions, la podeu deixar en la postura que triï." },
  { at: [183, 365], t: "6 mesos: més opcions", why: "Ja pot dormir a la seva habitació si ho voleu; continuar a la vostra també està bé (en un estudi observacional, les que dormien a la seva habitació als 9 mesos feien tirades una mica més llargues). Els sòlids comencen cap ara, però no arreglen les nits. És l'edat a partir de la qual s'han estudiat sobretot els mètodes per ensenyar-la a dormir.", do: "Només si les nits no us funcionen. Si us van bé, no cal canviar res." },
  { at: [240, 330], t: "Angoixa de separació", why: "Cap als 8–10 mesos entén que, si no us veu, és que heu marxat. Pot despertar-se i plorar per buscar-vos, i costar-li més d'adormir-se.", do: "Rutina previsible i comiats tranquils. També passa." },
  { at: [365, 548], t: "De dues migdiades a una", why: "Entre els 12 i els 18 mesos passa de dues migdiades a una. Uns dies o setmanes de transició, cansada al vespre.", do: "Avançar una mica l'hora d'anar a dormir els dies que fa una sola migdiada." },
  { at: [548, 1096], t: "Resistència a anar a dormir, malsons i el llit", why: "Cap als 2–3 anys apareixen el \"no vull anar a dormir\" i els malsons, perquè la imaginació creix. Molts canvis (germà, escola, bressol a llit) es noten en el son.", do: "Rutina igual cada nit, límits tranquils i clars. El bressol pot quedar fins que intenti sortir-ne." },
  { at: [1096, 1826], t: "Adeu a la migdiada", why: "Moltes criatures deixen la migdiada entre els 3 i els 5 anys.", do: "Si un dia no la fa, una estona tranquil·la i anar a dormir una mica abans." },
];
// things people expect that the research does not support (shown under the timeline)
const SLEEP_MYTHS = [
  ["\"Regressions\" dels 8, 12 i 18 mesos", "No hi ha estudis que les mostrin com a fets amb data. El que sí que hi ha: fites (moure's, angoixa de separació, migdiades) que poden canviar el son uns dies, cada criatura quan li toca."],
  ["Les dents", "Poden molestar uns pocs dies al voltant de cada dent que surt (Macknin 2000), no setmanes seguides."],
  ["Finestres de vigília exactes", "Són costums de les apps i dels cursos, no recerca. Fixeu-vos en els seus senyals de son."],
  ["Com més tard se'n va a dormir, més dorm al matí", "Sol passar el contrari: anar a dormir massa tard no la fa llevar-se més tard."],
  ["Si no dorm de dia, dormirà millor de nit", "Una criatura massa cansada sovint dorm pitjor. Les migdiades no es treuen a propòsit."],
  ["Adormir-la al pit crea un mal hàbit", "És biològic i normal. Amb el temps aprenen altres maneres d'adormir-se, i si un dia us cal canviar-ho, es pot fer a poc a poc."],
  ["Si la tens molt en braços, s'hi acostumarà", "Un nadó petit no es \"malcria\". Molt contacte va amb menys plor les primeres setmanes (St James-Roberts 2006)."],
];

const SLEEP_AHEAD = 90;  // days ahead shown in full; later steps are one line

// ---------- her nights, from the feed log ----------
// For each night (21:00 to 07:00) the longest interval from the start of one feed to the start of the next (the way
// midwives count it), for feeds that began that night. Over 9 h is left out (most likely a feed nobody logged).
// Not her sleep. While she's young (under 6 weeks, or not yet back to birth weight) a long interval is not progress:
// no trend is shown, and intervals over 4 h are pointed out calmly.
const NIGHT0 = 21, NIGHT1 = 7, MAXGAP = 9 * 3600000, WAKE_GAP = 4 * 3600000;
function nightStretches(n) {
  const fs = feeds().sort((a, b) => a.start - b.start), out = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(now()); d.setHours(NIGHT1, 0, 0, 0); if (d.getTime() > now()) d.setDate(d.getDate() - 1);
    d.setDate(d.getDate() - i);
    const t1 = d.getTime(), t0 = new Date(t1).setHours(NIGHT0 - 24, 0, 0, 0);
    let best = 0, nFeeds = 0;
    for (let j = 0; j < fs.length; j++) {
      const s = fs[j].start;
      if (s < t0 || s >= t1) continue;
      nFeeds++;
      const nx = fs[j + 1]; if (!nx) continue;
      const gap = nx.start - s;
      if (gap > 0 && gap <= MAXGAP) best = Math.max(best, gap);
    }
    out.push({ night: t0, longest: best, feeds: nFeeds });
  }
  return out.reverse();  // oldest first
}
const median = a => { const s = a.filter(x => x > 0).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const dec = v => v.toLocaleString("ca-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const hours = ms => (ms / 3600000).toLocaleString("ca-ES", { maximumFractionDigits: 1 }) + " h";

function sleepNights() {
  const ns = nightStretches(14), have = ns.filter(n => n.longest > 0);
  if (have.length < 3) return `<div class="card"><h2>Les seves nits</h2><p class="mute">Quan hi hagi unes quantes nits de menjades apuntades, aquí sortirà l'interval més llarg entre preses de cada nit.</p></div>`;
  const ad = ageDays(now()), young = ad == null || ad < 42 || !regainedAt();
  const last = ns.slice(-7), prev = ns.slice(0, 7);
  const mL = median(last.map(n => n.longest)), mP = median(prev.map(n => n.longest));
  const fL = last.filter(n => n.longest).map(n => n.feeds), fP = prev.filter(n => n.longest).map(n => n.feeds);
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const over = last.filter(n => n.longest > WAKE_GAP).length;
  let note = "";
  if (young) {
    note = over ? `<div class="warnsoft">${over === 1 ? "Una nit d'aquesta setmana ha" : `${over} nits d'aquesta setmana han`} passat més de 4 h entre preses. Fins que no tingui un bon augment de pes, de nit la pauta és despertar-la cap a les 4 h. Si no està recuperant pes o costa de despertar-la, parleu-ne amb la llevadora o el pediatre.</div>`
      : `<div class="mute">Fins que no guanyi bé pes, que de nit no passi més de 4 h entre preses.</div>`;
  } else if (mP && prev.filter(n => n.longest).length >= 3) {
    const diff = mL - mP;
    note = `<div class="mute">${Math.abs(diff) < 30 * MIN ? "Semblant a la setmana anterior." : `${hours(Math.abs(diff))} ${diff > 0 ? "més" : "menys"} que la setmana anterior. Va amunt i avall: una setmana sola no vol dir res.`}</div>`;
  }
  const W = 340, H = 130, pad = 22, bw = (W - pad) / ns.length, maxH = Math.max(6, ...ns.map(n => n.longest / 3600000)) * 1.15;
  const y = h => H - 16 - (h / maxH) * (H - 26);
  let g = "";
  for (let h = 2; h < maxH; h += 2) g += `<line x1="${pad}" x2="${W}" y1="${y(h)}" y2="${y(h)}" stroke="var(--line)"/><text x="2" y="${y(h) + 3}">${h}h</text>`;
  if (young) g += `<line x1="${pad}" x2="${W}" y1="${y(4)}" y2="${y(4)}" stroke="var(--warn)" stroke-dasharray="4 3"/>`;
  ns.forEach((n, i) => {
    const x = pad + i * bw, hh = n.longest / 3600000;
    if (hh) g += `<rect x="${x + 2}" y="${y(hh)}" width="${bw - 4}" height="${y(0) - y(hh)}" rx="3" fill="${i >= ns.length - 7 ? "var(--accent)" : "var(--soft)"}"/>`;
    if (i % 2 === ns.length % 2 || ns.length <= 7) g += `<text x="${x + bw / 2}" y="${H - 3}" text-anchor="middle">${new Date(n.night).getDate()}</text>`;
  });
  return `<div class="card"><h2>Les seves nits</h2>
    <div class="wt"><b>${hours(mL)}</b><span class="mute">interval més llarg entre preses en una nit normal, últims 7 dies</span></div>
    ${note}
    ${fL.length ? `<div class="mute">${dec(avg(fL))} preses per nit${fP.length ? ` (abans ${dec(avg(fP))})` : ""}</div>` : ""}
    <div class="chart" style="padding:8px 0 0;box-shadow:none"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Interval més llarg entre preses de cada nit">${g}</svg>
      ${young ? `<div class="legend"><span><i style="background:var(--warn)"></i>4 h</span></div>` : ""}</div>
    <p class="fine">De l'inici d'una presa a l'inici de la següent, de 21 a 7 h. No és el que dorm: pot estar desperta sense menjar, i una presa sense apuntar dona un interval fals (més de 9 h no es compta).</p></div>`;
}

// ---------- the timeline ----------
function sleepTimeline() {
  const ad = ageDays(now());
  if (ad == null) return `<div class="card"><h2>Què ve ara</h2><p class="mute">Apunta el pes de naixement (amb l'hora) i aquí sortirà on és ara i què ve després.</p></div>
    <div class="card"><ol class="steps">${SLEEP_STEPS.map(s => stepLi(s, "later")).join("")}</ol></div>`;
  const nowS = SLEEP_STEPS.filter(s => s.at[0] <= ad && ad < s.at[1]);
  const soon = SLEEP_STEPS.filter(s => s.at[0] > ad && s.at[0] <= ad + SLEEP_AHEAD);
  const later = SLEEP_STEPS.filter(s => s.at[0] > ad + SLEEP_AHEAD);
  const past = SLEEP_STEPS.filter(s => s.at[1] <= ad);
  return `<div class="card"><h2>Ara · ${esc(ageLabel(ad))}</h2>
      <ol class="steps">${nowS.map(s => stepLi(s, "now")).join("") || `<li class="mute">Cap canvi especial ara mateix.</li>`}</ol></div>
    ${soon.length ? `<div class="card"><h2>Els propers mesos</h2><p class="fine" style="margin:-4px 0 10px">Les edats són aproximades: cada criatura hi arriba quan li toca.</p><ol class="steps">${soon.map(s => stepLi(s, "soon")).join("")}</ol></div>` : ""}
    ${later.length ? `<div class="card"><h2>Més endavant</h2><ol class="steps">${later.map(s => stepLi(s, "later")).join("")}</ol></div>` : ""}
    ${past.length ? `<details class="fold"><summary>Ja passat (${past.length})</summary><ol class="steps">${past.map(s => stepLi(s, "past")).join("")}</ol></details>` : ""}
    <details class="fold"><summary>El que no està demostrat</summary><ul class="myths">${SLEEP_MYTHS.map(([t, d]) => `<li><b>${t}</b>${d}</li>`).join("")}</ul></details>`;
}
function ageRange([a, b]) {
  const f = d => d < 84 ? `${Math.round(d / 7)} setm.` : d < 730 ? `${Math.round(d / 30.4)} m` : `${Math.round(d / 365)} anys`;
  return a === 0 ? `fins a ${f(b)}` : `sovint ${f(a)} – ${f(b)}`;
}
function stepLi(s, k) {
  if (k === "later") return `<li class="later"><span class="when">${ageRange(s.at)}</span><b>${s.t}</b></li>`;
  return `<li class="${k}"><span class="when">${ageRange(s.at)}</span><b>${s.t}</b>
    <p>${s.why}</p><p class="do">${s.do}</p></li>`;
}

// ---------- the family's own reading list (optional data/sleep.json, never in the repo) ----------
let OWN_SLEEP = null;
async function loadOwnSleep() {
  try { const r = await fetch("api/sleep", { cache: "no-store" }); OWN_SLEEP = r.ok ? await r.json() : {}; } catch { OWN_SLEEP ??= {}; }
}
const safeUrl = u => typeof u === "string" && /^https:\/\/[^\s"'<>]+$/.test(u) ? u : null;
const link = (u, txt) => { const s = safeUrl(u); return s ? `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${esc(txt || s.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a>` : ""; };
function renderSleepOwn() {
  const o = OWN_SLEEP;
  if (!o || !Array.isArray(o.courses) || !o.courses.length) return "";
  const tags = a => Array.isArray(a) ? a.map(x => `<span class="tag">${esc(x)}</span>`).join("") : "";
  const more = a => Array.isArray(a) ? a.map(l => l && link(l.url, l.text)).filter(Boolean).map(h => `<br>${h}`).join("") : "";
  return `<div class="card"><h2>${esc(o.title || "Cursos i llibres")}</h2>
    ${o.pick ? `<p class="pick">${esc(o.pick)}</p>` : ""}
    ${o.note ? `<p class="mute">${esc(o.note)}</p>` : ""}
    <ol class="courses">${o.courses.map(c => `<li><details class="fold in"><summary><span><b>${esc(c.name || "")}</b><span class="mute">${esc(c.meta || "")}</span></span></summary>
      <p>${esc(c.why || "")}</p><div class="tags">${tags(c.tags)}</div>${link(c.url, c.url_text)}${more(c.links)}</details></li>`).join("")}</ol>
    ${Array.isArray(o.extras) && o.extras.length ? `<details class="fold in"><summary>Extres gratuïts</summary><ul class="myths">${o.extras.map(x => `<li><b>${esc(x.name || "")}</b>${esc(x.text || "")} ${link(x.url, x.url_text)}${more(x.links)}</li>`).join("")}</ul></details>` : ""}
    ${Array.isArray(o.skip) && o.skip.length ? `<details class="fold in"><summary>Coneguts, però no a la llista</summary><ul class="myths">${o.skip.map(x => `<li><b>${esc(x.name || "")}</b>${esc(x.text || "")}</li>`).join("")}</ul></details>` : ""}
    ${o.updated ? `<p class="fine">Actualitzat ${esc(o.updated)}${o.by ? ` · ${esc(o.by)}` : ""}</p>` : ""}</div>`;
}

// ---------- the tab ----------
const sleepOpen = new Set((() => { try { return JSON.parse(store.get("nana-sleep-open2") || "[]"); } catch { return []; } })());
function guideHtml() {
  const parts = []; let cur = null;
  for (const g of SLEEP_GUIDE) {
    if (g.h) { cur = { h: g.h, items: [] }; parts.push(cur); continue; }
    cur.items.push(`<details class="fold in" data-g="${g.id}" ${sleepOpen.has(g.id) ? "open" : ""}><summary>${g.t}</summary>
      <ul>${g.li.map(x => `<li>${x}</li>`).join("")}</ul>${g.src ? `<p class="fine">Fonts: ${g.src}</p>` : ""}</details>`);
  }
  return parts.map(p => `<div class="card"><h2>${p.h}</h2>${p.items.join("")}</div>`).join("")
    + `<p class="fine" style="padding:0 4px">No és consell mèdic. Davant de qualsevol dubte, la llevadora o el pediatre.</p>`;
}
function renderSleep() {
  const sub = $("#son .subtabs .on")?.dataset.ssub || "ara";
  const box = $("#sonBody");
  if (sub === "ara") {
    box.innerHTML = sleepTimeline();
    $("#sonBody .card").insertAdjacentHTML("afterend", sleepNights());  // her nights right under "Ara"
  } else if (sub === "saber") box.innerHTML = guideHtml();
  else {
    if (OWN_SLEEP == null) { box.innerHTML = `<p class="mute">Carregant…</p>`; loadOwnSleep().then(renderSleep); return; }
    box.innerHTML = renderSleepOwn() || `<div class="card"><h2>Cursos i llibres</h2><p class="mute">Encara cap llista. Es pot posar a <code>data/sleep.json</code> (mira el README).</p></div>`;
  }
  $$("#sonBody details[data-g]").forEach(d => d.ontoggle = () => {
    d.open ? sleepOpen.add(d.dataset.g) : sleepOpen.delete(d.dataset.g); store.set("nana-sleep-open2", JSON.stringify([...sleepOpen])); });
}
$("#son .subtabs").onclick = ev => { const b = ev.target.closest("button"); if (!b) return;
  $$("#son .subtabs button").forEach(x => x.classList.toggle("on", x === b)); store.set("nana-sleep-sub", b.dataset.ssub); renderSleep(); };
{ const s = store.get("nana-sleep-sub"); if (s) $$("#son .subtabs button").forEach(x => x.classList.toggle("on", x.dataset.ssub === s)); }
