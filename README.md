# Nana

Un registre compartit i en directe per cuidar un nadó acabat de néixer.

<table>
<tr>
<td><img src="screenshots/home.png" width="220" alt="Ara: última menjada, recomptes d'avui, accions ràpides"></td>
<td><img src="screenshots/feed.png" width="220" alt="Una menjada en marxa: pit i postura"></td>
<td><img src="screenshots/nappy.png" width="220" alt="Apuntar un bolquer"></td>
<td><img src="screenshots/night.png" width="220" alt="Mode nit"></td>
</tr>
<tr>
<td><img src="screenshots/days.png" width="220" alt="Historial per dies"></td>
<td><img src="screenshots/charts.png" width="220" alt="Gràfics: menjades, durada i bolquers per dia"></td>
<td><img src="screenshots/pediatre.png" width="220" alt="Pediatre: pesos amb les corbes de l'OMS, últims 7 dies"></td>
<td></td>
</tr>
</table>

<sub>Les captures són amb dades inventades.</sub>

## Què fa

- **Menjades**: començar / canviar / aturar amb un toc, quin pit i quina postura (normal, estirada, rugby), i "toca
  Dreta" per a la següent. El servidor porta la menjada en marxa, així no se'n poden obrir dues alhora.
- **Bolquers**: pipí (normal / fosc), caca i el seu color, amb un avís per als colors que volen dir "truca al pediatre".
- **Extres**: vòmit, mocs, temperatura, plor fort, bany, notes lliures. Un check diari de vitamina D.
- **Pes i talla** amb les corbes de l'OMS per edat (nenes) a la pestanya Pediatre. Tocant el nom (o l'avatar) a dalt
  surt l'últim pes i l'última talla amb el percentil, i dos botons per apuntar-ne de nous. A Pediatre també hi ha un resum dels últims 7 dies per
  ensenyar al pediatre. El pes de naixement marca l'edat del nadó, i totes les regles per edat (objectius de bolquers,
  el "desperta-la" de les primeres setmanes, les targetes de revisió) en depenen.
- **Son**: una pestanya per llegir i entendre, no per apuntar. *Què ve*: on és ara segons la seva edat, els canvis
  dels propers 3 mesos explicats (per què el son pot canviar i què hi ajuda) i, més enllà, només els titulars; a sota,
  una estimació de les seves nits a partir de les menjades (la tirada més llarga de cada nit). Només hi surt el que
  diuen els estudis: res de "regressions" amb data fixa ni de finestres de vigília. *Què cal saber*: el que diu la
  recerca, en apartats plegables i amb les fonts. *Cursos*: una llista de cursos i llibres pròpia de cada família, si
  en poseu una a `data/sleep.json` (mira més avall).
- **Mode nit** automàtic de 21 a 07 h. Sincronització en directe entre mòbils; es pot llegir sense connexió.
- **En píxels**: a dalt, una escena animada on el nadó té gana, fa pudor o dorm segons el registre i el seu propi ritme.
  Toca'l per obrir l'armari. Mira [docs/pixel.md](docs/pixel.md).
- S'instal·la com una app (PWA). A Android, mantén premuda la icona per a "Comença" / "Atura". Dos endpoints per a
  automatitzacions del mòbil: `POST api/feed/start {"side":"next"}` i `POST api/feed/stop {}`.

No és consell mèdic: les indicacions segueixen pautes habituals i diuen "pregunta al pediatre" quan cal.

## Com fer-la anar

Python 3.9+ i res més (biblioteca estàndard, un fitxer SQLite). Sense compilació.

```sh
python3 serve.py            # http://127.0.0.1:8141/
```

| Variable      | Per defecte | Què                                                          |
|---------------|-------------|--------------------------------------------------------------|
| `NANA_NAME`   | `Nana`      | el nom que surt a l'app i a la pantalla d'inici              |
| `NANA_PREFIX` | (cap)       | una ruta on viure, p. ex. `/nana`                            |
| `NANA_HOST`   | `127.0.0.1` | adreça on escoltar                                           |
| `NANA_PORT`   | `8141`      | port                                                         |
| `NANA_DATA`   | `./data`    | on es guarden `nana.db` i les còpies diàries (les últimes 60) |
| `NANA_AVATAR` | (cap)       | una carpeta fora del repo amb la teva `avatar.png` (surt a dalt en lloc del nadó en píxels) i/o `icon-180.png`, `icon-192.png`, `icon-512.png` (la icona de l'app) |

La pestanya Son > Cursos llegeix `data/sleep.json` si hi és (fora del repo, al costat del registre):

```json
{"title": "Cursos i llibres", "pick": "La nostra tria…", "note": "…",
 "courses": [{"name": "…", "meta": "autora · format · preu", "why": "…", "tags": ["…"], "url": "https://…", "url_text": "…",
              "links": [{"url": "https://…", "text": "…"}]}],
 "extras": [{"name": "…", "text": "…", "url": "https://…", "links": […]}], "skip": [{"name": "…", "text": "…"}],
 "updated": "…", "by": "…"}
```

Tots els camps són opcionals (`links` = enllaços de més, un per línia); només s'hi accepten enllaços https.

No hi ha inici de sessió: qualsevol que arribi al servidor pot llegir i canviar el registre.

## Per contribuir

- `serve.py`: l'API i les regles de les escriptures (esdeveniments: feed, diaper, note, vitd, weight; mira el comentari
  de dalt de tot).
- `www/app.js`: tota la interfície. `www/pixel.js`: l'escena i l'armari; `www/festes.js`: el calendari de festes; `www/icons.js`: les icones (prova: `node --test`). `www/sleep.js`: la pestanya Son (els textos i la línia de temps són a dalt de tot). `www/who.js`: les taules LMS de l'OMS (pes i talla).
- Prova els canvis amb un registre d'usar i llençar, mai amb un de real:
  `NANA_DATA=$(mktemp -d) NANA_PORT=8142 python3 serve.py`.
- Idees benvingudes: la taula de l'OMS per a nens, textos en anglès, biberons, son.

## Llicència

MIT
