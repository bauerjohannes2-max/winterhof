---
name: winterhof-aaa-gate
description: Verbindliches AAA-Prüf- und Abnahme-Protokoll für Winterhof (Desktop + Handy-Quer unbeschnitten, Anti-Vibe-Coding-UI-Check, Leistungsbudget, Snapshot-Disziplin).
---

# Winterhof AAA-Benchmark- & Prüfprotokoll

Vor jeder Selbst-Abnahme (Entscheidung 75) und jedem Commit auf `test` verbindlich durchlaufen:

1. **Vorher/Nachher & Handy-Quer unbeschnitten:**
   - Vergleichsbilder (`docs/qa/neustart/bXX_*.jpg`) für Desktop (`1280×720`) und Handy-Quer (`844×390 @2x`) erzeugen.
   - Handy-Screenshots in Montagen immer mit `fit: 'contain'` einfügen, damit Randbuttons (`#bau-knopf`, Schubladen-Enden) vollständig sichtbar sind.
2. **Selbst-Inspektion aller Bilder per `read_file`:**
   - Keine Vibe-Coding-Boxen, keine Emoji-Tofu-Kästchen (`□`), keine abgeschnittenen oder falsch gedrehten Sprite-Thumbnails, keine fälschlich sichtbaren `[hidden]`-Buttons, nichts schwebt, Licht einheitlich von oben links.
3. **Gebäude- & Asset-Checkliste (Entsch. 86 & 87):**
   - **Rundum-Schatten-Check:** Jedes Gebäude rundherum (besonders 90°-Innenecken neben Treppen) auf lückenlosen Kontaktschatten prüfen; flache Boden-/Trittsteine werfen keinen eigenen Schatten.
   - **Unterste Sockelkante:** Trittsteine und Eingangsstufen vor mehrreihigem Naturstein-Sockel müssen bündig an der **untersten** Bodenkante der 1. Steinreihe liegen (nie auf Höhe der 2. Steinreihe!).
   - **Enges `#FF00FF`-Freistellen & Alpha-Loch-Check:** Kein knalliges Pink/Magenta im Motiv und jedes freigestellte Bild auf ungewollte Alpha-Löcher prüfen.
   - **Proportionen-Check auf der Schau-Wiese (`winterhof-vorschau`):** Gebäude stehen klar größer und stattlicher als die `1×1`-Felder (Hay-Day-Verhältnis). Pflicht-Proportionalitäts-Prüfung jedes neuen/geänderten Objekts im echten Spielbild neben dem Haupthaus (`chalet`, `TOP = heightTiles * anchorY` vs. Chalet `1,77`) und über den automatischen Maßstabs-Wächter in `python scripts/pruefe_assets.py` (Entsch. 100).
4. **Technik & Leistungsbudget (`npm run check`):**
   - `npm run typecheck`, `npm run lint` (strenge Kern/Render-Grenze), `npm test` (inkl. Wirtschafts-Bot), `npm run build` und `npm run test:browser` **100 % grün**.
   - Kaltstart Ziel `≤ 2,0 s` (hart `< 3,0 s`), `≥ 55 FPS`, `≤ 60 Draw Calls`, `≤ 96 MB VRAM`, `0` Konsolenfehler.
5. **Snapshot-Disziplin & Git:**
   - `--update-snapshots` erst nach bestandener Sichtprüfung; temporäre `scripts/_*.mjs` vor Commit löschen; niemals auf `main` pushen ohne Hannes' ausdrückliche Freigabe.
