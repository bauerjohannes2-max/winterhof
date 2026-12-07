---
name: winterhof-dev
description: Vollständiger Entwicklungs-Leitfaden für Winterhof (Architektur, Datenmodell, 2:1-Isometrie, Boden-Shader, #FF00FF-Bogen-Freistellung, AssetPack & UI-Sheet, AAA-Prüftor, Befehle & Git-Workflow).
---

# Winterhof – Entwicklungs-Skill

Dieser Skill fasst alle technischen Konventionen, Werkzeuge, Grafik-Pipelines und Qualitätstore für die Weiterentwicklung von **Winterhof** (`C:\Projekte\winterhof`) kompakt zusammen. Er ergänzt `AGENTS.md`, `CLAUDE.md`, `docs/QUALITAETS_LEITFADEN.md` (§5a), `.agents/skills/winterhof-ui-craft/` und `.agents/skills/winterhof-aaa-gate/`.

---

## 1. Architektur & Grenzen (`src/core` vs. `src/render`)

- **Einzige Datenquelle:** `src/content/winterhof.json`
  - Enthält `sizes` (`w`, `h`, `heightTiles`, `group`), `art` (`tilePx: 128`, `minSourcePxPerWorldPx: 1.6`, `sprites` mit `file`, `size`, `anchorY`, `shadow`, `overlays`), alle 75 `items`, `crops`, `animals`, `pens`, `stations`, `decorations`, `obstacles`, `gondola`, `fishing`, `mine`, `festival`, `levels`, `chapters`, `map` (`30×30`, `6×6`-Landstücke).
- **Logik-Kern (`src/core/`):**
  - Strikt ohne DOM, PixiJS oder Web Audio (per ESLint erzwungen).
  - Kein `Math.random()` oder `Date.now()` im Kern: Zeit (`now`) und Zufall kommen von außen.
  - Jede Spielaktion läuft über `commands.ts` (`GameSession.dispatch`).
  - Savegame v10 (`save.ts` + `migrate.ts` mit `repair()` für abwärtskompatible Erweiterungen; `localStorage`-Schlüssel `winterhof_save_v8`).
- **Darstellung (`src/render/`):**
  - Liest `GameState` und schickt nur Befehle.
  - **Einzige Koordinaten-Umrechnung (`src/render/scene/iso.ts`):** `1 Kachel = 128 × 64 Weltpunkte`, `x = (gx - gy) * 64`, `y = (gx + gy) * 32`.
  - **Feste Ebenen (`src/render/scene/layers.ts`):** `grund` → `bodenzeichnung` → `kontaktschatten` → `objekte` (Guibas-Yao-DAG in `depth.ts`) → `effekte` → `auswahl`.
  - **Boden & Wege (`src/render/scene/ground.ts`):** WebGL-Shader mit Hex-Tiling (`wiese.png`) + maskengesteuerten Wegen. ANGLE/D3D-Regeln beachten: `noiseTable`, gebündelte Schleifen, Shader-Übersetzung `≤ 1 s`.
  - **Kamera (`src/render/camera/`):** `MIN_ZOOM_TILES = 22`, `MAX_ZOOM_TILES = 4.5`, Trägheits-Wischen & Gummiband.

---

## 2. Grafik- & Asset-Pipeline

1. **Welt-Sprites (`art_src/spiel{m}/objekte{tps}/` & `felder{tps}/`):**
   - Quellen als verlustfreie RGBA-PNGs (`≥ 1,6 px/Weltpunkt`).
   - 2:1-Isometrie, Licht **von oben links**, `anchorY` mittig auf der Grundfläche, unten `≤ 4 %` leer, Gebäude/Gehege füllen `85–115 %` der Raute.
   - `chalet`-Proportion prüfen (`TOP = heightTiles * anchorY` vs. Chalet `1,77`).
   - Tier-Abholblasen (`badge_*.png`, `96×96` PNG) werden von `AnimalView` über `art.overlays` angezeigt.
2. **Schatten & Atlanten:**
   - `scripts/schatten_backen.mjs` backt alle Objektschatten (`kontakt`, `fleck`, `bild`; filtert bei `kontakt` flache Elemente `< 3 %` Fläche heraus) nach `art_src/spiel{m}/schatten{tps}/` (nicht versioniert).
   - `npm run assets` startet `schatten_backen.mjs` + **AssetPack** (`@1x` und `@2x` WebP-Atlanten nach `assets/gen/`). Der Code lädt Weltgrafiken nur über `manifest.json`.
   - `python scripts/pruefe_assets.py` muss **100 % GRÜN** (0 GELB, 0 ROT) melden und schreibt `docs/qa/aufstellung.png`.
3. **3×3- & 2×2-Bögen auf `#FF00FF` freistellen:**
   - Zelltrennung über Magenta-Täler; pro Zelle eigene Rand-Farbe `(bg_r, bg_g, bg_b)` + `bg_g_max` bestimmen (JPG hebt Grün oft auf 20–60!).
   - Äußerer Rand-BFS (`alpha = 0`), weiches Dampf-/Kerzenglow-Matting nur bei expliziten Dampf-/Kerzen-Items, strenge Innenloch-Erkennung (`>= 6 px`), `2px`-Despill.
   - Immer Prüfbild auf dunklem Holz (`#4b2309`) und hellem Pergament (`#f6e4bc`) kontrollieren!
4. **UI-Grafiken & 75 Waren-Icons (`assets/ui/`):**
   - `assets/ui/items_sheet.webp` (`864×768`, `9×8`-Grid à `96×96`): bündelt alle 63 Nicht-Feldfrüchte + 6 Wegplatten mit **0 MB extra WebGL-VRAM** & **0 extra Draw Calls**.
   - Die 12 Feldfrüchte nutzen `cropThumbnailUrl(cropId)` aus dem `felder`-Atlas → über `itemIconHtml(itemId, size)` in `src/render/ui/uiIcons.ts` stehen alle 75 Items einheitlich zur Verfügung.
   - 9-Slice-Rahmen (`assets/ui_panel_9slice.png`) + Buttons (`btn_{green,gold,wood,red}.png`) + HUD-Icons (`icon_*.png`, `icon_tab_*.png`) + gebundelte Rundschrift `Fredoka` (`assets/fonts/*.woff2`).
5. **Service Worker & Offline (`vite.config.js`, `scripts/service_worker.mjs`):**
   - `vite.config.js` kopiert alle `staticEntries` (`assets/gen`, `assets/ui`, `assets/fonts`, …) und erzeugt `dist/sw.js`.
   - Neue Ordner oder wichtige Dateien im Precache immer in `tests/render/sw.test.ts` und `tests/browser/offline.spec.ts` mitprüfen!

---

## 3. UI-Regeln & Handy-Querformat (`844×390`)

- **Anti-Vibe-Coding:** Nur Alpen-Holz, Pergament, Supercell-3D-Buttons und illustrierte/handgemalte Icons – keine flachen grauen/blauen Web-Boxen, keine Unicode-Emojis, keine CSS-Schneestreifen.
- **Ergonomie:** Tippziele `≥ 44–48 px`, `touch-action: none`, `Wunschtafel`-Tabs (6 Reiter) einzeilig ohne Überlauf (`overflow <= 2 px`), oberes Ecken-HUD immer frei halten.
- **Overlays:** `HudMenus` (`hudMenus.ts`), `StationPanel` (`stationPanel.ts`), `StandModal` (`standModal.ts`), `ObjectBar` (`objectBar.ts`), `PlotBar` (`plotBar.ts`), `BuildDrawer` (`buildDrawer.ts`), `FieldTool` (`fieldTool.ts`), `StartGuideView` (`startGuide.ts`).

---

## 4. Verbindlicher Arbeits- & Prüf-Ablauf

1. **Vor jedem Baustein:** `docs/LEITUNG_CLAUDE.md` („Wer arbeitet gerade“ pflegen) + Konzept & Vorbilder (Hay Day / Clash of Clans) prüfen; umsetzungsrelevante Pläne anlegen.
2. **Schnell-Checks während der Arbeit:**
   - `npm run typecheck`
   - `npm run lint`
   - `npm test` (Vitest inkl. 6-Seed Wirtschafts-Bot)
   - `npm run assets` + `python scripts/pruefe_assets.py`
   - Einzelne Browser-Tests: `node ./node_modules/@playwright/test/cli.js test tests/browser/<datei>`
3. **Sichtprüfung & AAA-Tor (`QUALITAETS_LEITFADEN.md` §5a):**
   - Prüfbilder (`docs/qa/neustart/bXX_*.jpg`) auf Desktop (`1280×720`) & Handy-Quer (`844×390 @2x`, `fit: 'contain'`) erzeugen und per `read_file` selbst kritisch prüfen.
   - Vergleichsbilder (`b03-*`, `b05-start-*`) erst nach bestandener Sichtprüfung mit `--update-snapshots` erneuern!
   - Temporäre `scripts/_*.mjs` vor Commit löschen (Arbeits-Skripte am besten ins Gesprächs-`scratch/`-Verzeichnis legen).
4. **Vollständige Abnahme & Vorschau:**
   - `npm run check` muss **100 % GRÜN** sein (Kaltstart `≤ 2,0 s` / hart `< 3,0 s`, `≥ 55 FPS`, `≤ 60 Draw Calls`, `≤ 96 MB` VRAM, `0` Konsolenfehler).
   - Commit auf Zweig `test` (mit `git -c user.name=... -c user.email=... commit`).
   - `npm run vorschau` lädt das Test-Build auf `https://bauerjohannes2-max.github.io/winterhof-vorschau/` (inkl. erweiterter Schau-Wiese in `scripts/vorschau.mjs`).
   - **Push auf `main` nur nach ausdrücklicher Freigabe durch Hannes!**
