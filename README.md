# Nana

A small, shared, live baby log for the first year, made for two parents logging from two phones at 3 a.m.
The interface is in Catalan.

<table>
<tr>
<td><img src="screenshots/home.png" width="220" alt="Ara: last feed, today's counts, quick actions"></td>
<td><img src="screenshots/feed.png" width="220" alt="A feed running: breast and posture"></td>
<td><img src="screenshots/nappy.png" width="220" alt="Logging a nappy"></td>
<td><img src="screenshots/night.png" width="220" alt="Night mode"></td>
</tr>
<tr>
<td><img src="screenshots/days.png" width="220" alt="History by day"></td>
<td><img src="screenshots/charts.png" width="220" alt="Charts: feeds, durations, nappies per day"></td>
<td><img src="screenshots/pediatre.png" width="220" alt="Pediatre: weights against WHO curves, last 7 days"></td>
<td></td>
</tr>
</table>

<sub>Screenshots use made-up data.</sub>

## What it does

- **Feeds**: start / switch / stop with one tap, which breast and posture (normal, estirada, rugby), and "toca Dreta"
  for the next one. The server owns the running feed, so two phones can never open two feeds.
- **Nappies**: pee (normal / dark), poo and its colour, with a warning for colours that mean "call the paediatrician".
- **Extras**: vomit, mocs, temperature, crying fit, bath, free notes. A daily vitamin D tick.
- **Weights** against the WHO girls' weight-for-age curves (Pediatre tab), plus a 7-day summary to show the paediatrician.
  The birth weight entry dates the baby's age, and every age rule (nappy targets, the "desperta-la" reminder in the
  first weeks, review cards) reads it.
- **Night mode** on its own from 21 to 07 h. Live sync between phones; readable offline.
- Installable as an app (PWA). On Android, long-press the icon for "Comença" / "Atura". Two endpoints for phone
  automations: `POST api/feed/start {"side":"next"}` and `POST api/feed/stop {}`.

It is not medical advice: the hints follow common guidance and say "ask your paediatrician" where it matters.

## Run it

Python 3.9+ and nothing else (standard library, one SQLite file). No build step.

```sh
python3 serve.py            # http://127.0.0.1:8141/
```

| Variable      | Default     | What                                                      |
|---------------|-------------|-----------------------------------------------------------|
| `NANA_NAME`   | `Nana`      | the name shown in the app and on the home screen          |
| `NANA_PREFIX` | (none)      | a URL path to live under, e.g. `/nana`                    |
| `NANA_HOST`   | `127.0.0.1` | address to bind                                           |
| `NANA_PORT`   | `8141`      | port                                                      |
| `NANA_DATA`   | `./data`    | where `nana.db` and the daily backups (last 60) are kept  |

There is no login: anyone who can reach the server can read and change the log.

## Hacking

- `serve.py`: the API and the rules for writes (events: feed, diaper, note, vitd, weight; see the comment at the top).
- `www/app.js`: the whole UI. `www/who.js`: the WHO LMS table.
- Try changes on a throwaway log, never a real one: `NANA_DATA=$(mktemp -d) NANA_PORT=8142 python3 serve.py`.
- Ideas welcome: the boys' WHO table, English strings, bottle feeds, sleep.

## License

MIT
