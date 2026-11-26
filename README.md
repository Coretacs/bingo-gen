# Bingo-Karten-Generator

Erzeugt beliebig viele **unterschiedliche** Bingo-Karten direkt im Browser und lädt sie als PDF (A4) herunter. Kein Server, kein Build-Schritt – läuft auf GitHub Pages.

## Einstellungen
- **Zahlenbereich** (z. B. 1–99)
- **Kartengröße** 3×3 bis 7×7
- **Freifeld** in der Mitte (bei ungerader Größe)
- **Anzahl Karten** – jede Karte ist garantiert einzigartig und nummeriert
- **Design**: Neutral oder Weihnachtlich
- **Glückskeks-Spruch** (optional): kleiner Spruch unter jeder Karte – Liste in `sprueche.js` frei anpassbar
- **Titel** (optional) und **1 / 2 / 4 Karten pro Seite** (2 pro Seite im Querformat nebeneinander, mit Schnittlinien)

## Spaltenregel
Der Zahlenbereich wird gleichmäßig auf die Spalten verteilt, wie beim klassischen Bingo.
Beispiel 1–99, 5×5: **B 1–20 · I 21–40 · N 41–60 · G 61–80 · O 81–99**.
Bei 5 Spalten steht B-I-N-G-O über der Karte, sonst nur der Titel.

## Lokal starten
```bash
python -m http.server 8000
# dann http://localhost:8000 öffnen
```

## Auf GitHub Pages veröffentlichen
1. Repository auf GitHub anlegen und diese Dateien in den Branch `main` pushen.
2. *Settings → Pages → Build and deployment*: Source „Deploy from a branch“, Branch `main`, Ordner `/ (root)`.
3. Nach kurzer Zeit ist die App unter `https://<benutzername>.github.io/<repo>/` erreichbar.

## Dateien
- `index.html` – Oberfläche
- `sprueche.js` – Glückskeks-Sprüche
- `bingo.js` – Kartengenerierung (Spaltenbereiche, Zufall, Einzigartigkeit)
- `pdf.js` – PDF-Layout und Designs (jsPDF)
- `app.js` – Formular, Vorschau, Download
- `style.css` – Styling
