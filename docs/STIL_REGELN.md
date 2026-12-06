# Winterhof – Stil- und Größenregeln (verbindlich)

Gilt für jedes Bild, jede Figur, jedes Gebäude und jeden Code, der etwas zeichnet, egal ob von Claude oder Gemini.
Geprüft wird automatisch mit `python scripts/pruefe_assets.py`. Es wird nur veröffentlicht, was GRÜN ist. Bei GELB entscheidet Hannes anhand des Aufstellungsbilds `docs/qa/aufstellung.png`.

## 1. Grundgefühl
- Cozy, weihnachtlich, Alpen-Winter: warmes Licht, Schnee, Holz, Lichterketten. Nie kalt oder düster.
- Freundlich und rund statt kantig. Satte, warme Farben, Schnee leicht bläulich.
- Spaß am Entdecken und am Weitermachen: Jede Stufe bringt etwas Neues zum Anschauen.
- Eigene Welt: Wir übernehmen das Genre (Farm- und Aufbauspiel), aber keine Figuren, Grafiken, Namen oder Marken anderer Spiele.

## 2. Format
- **Nur Querformat.** Es gibt keine Hochkant-Ansicht und keinen Hinweis zum Drehen.
- Installierte App (Android): Querformat ist fest eingestellt. Im Browser, vor allem in iOS Safari, kann eine Webseite das Drehen technisch nicht sperren. Dort zeigt sich das Spiel auch bei hochkant gehaltenem Handy im Querformat, man hält das Handy einfach quer, wie bei einem Video.

## 3. Maßstab: Das Raster ist das Maß
- Alles wird in **Kacheln** gemessen (1 Kachel = Kachelbreite = 128 Weltpunkte, wie `render/scene/iso.ts`; Entscheidung 42), nie in Pixeln.
- Jedes Objekt hat im **Größenkatalog** (`src/content/winterhof.json` → `sizes`, Regeln `docs/GROESSEN_KATALOG.md`) eine **Grundfläche** (1×1, 2×2, 3×3 …) und eine **exakte Höhe in Kacheln**; jedes Bild (`art.sprites`) verweist darauf und hat einen **Bodenpunkt** (`anchorY`).
- **Die Breite ergibt sich immer aus dem Bild. Nie verzerren.** Der Code setzt nur die Höhe. Gebäude, Wahrzeichen, Felder und Gehege füllen ihre Grundfläche (Bildbreite 85–115 % der Rautenbreite), sonst braucht es ein neues Bild.
- Maßstab D „Hay-Day-Maß“ (Entscheidungen 43–47), Beispiele (alle Werte in der JSON):

| Gruppe | Grundfläche | Höhe in Kacheln |
|---|---|---|
| Person | – | 0,8 (das Maß) |
| Chalet (Haupthaus) | 3×3 | 2,42 |
| Werkstätten, Hofladen | 2×2 | 1,54–1,98 |
| Weihnachtsbaum (Wahrzeichen) | 2×2 | 2,15 (Spitze etwa auf Höhe des Chalet-Firsts) |
| Wunschtafel, Schlitten | 2×1 | 1,3 / 1,0 |
| Feld | 1×1 | 0,58 (Pflanze max 0,42 auf dem Acker) |
| Gehege (6 Tiere) | 3×3 / 4×4 | 1,85–1,90 / 2,40 |
| Tiere | – | Huhn 0,36 … Rentier 0,85 |
| Laterne | 1×1 | 1,20 |
| Wegplatte | 1×1 | flach |

## 4. Verhältnisse zueinander
- **Maß ist die Person (0,8 Kachel):** Ein Haus ist etwa 2,4 Personen hoch wie bei Hay Day (VORBILD_ANALYSE §12), nicht 6.
- Reihenfolge der Tiere: Huhn < Eule < Schaf < Esel < Rentier; alle kleiner als eine Person, das Rentier fast so groß.
- Laterne ist größer als eine Person (1,5 Personen, `1,20` Kacheln).
- Werkstätten bleiben klar kleiner als das Chalet; der Weihnachtsbaum steht stattlich auf dem Hof (`2,15` Kacheln, Spitze ungefähr auf Höhe des Chalet-Firsts), ohne das Haupthaus zu erdrücken. Jedes neue/geänderte Objekt wird gegen das Chalet geprüft (`TOP = heightTiles * anchorY` vs. Chalet `1,77`, Entsch. 100).
- Gebäude bleiben an ihrer Grundfläche, Figuren und Tiere werden nicht über Gebäude gestellt.
- Alle Personen sind gleich groß, Abwechslung kommt über Kleidung, nicht über Größe.

## 5. Kamera, Licht, Boden
- Eine Kamera für alles: isometrisch 2:1, gleicher Blickwinkel von schräg oben, keine Frontal- oder Seitenansichten.
- **Licht immer von oben links**, Schatten fallen nach unten rechts. Jedes Objekt bekommt einen weichen Kontaktschatten.
- **Schatten-Sichtprüfung rundum (Entsch. 86):** Vor jeder Abnahme das Gebäude rundherum (besonders 90°-Innenecken und Bereiche neben Treppen/Vorsprüngen) auf lückenlosen Kontaktschatten prüfen. Flache Bodensteine/Trittsteine werfen keinen eigenen Schatten.
- **Sockel & Eingänge (Entsch. 86):** Gebäude mit erhöhtem Naturstein-Sockel bekommen am Eingang eine kleine bündige Stufe oder Schwelle bis auf den Boden (an geschlossenen Seitenwänden ohne Tür nicht nötig; Bewohner betreten wie bei Hay Day keine Werkstätten).
- **Boden-Bündigkeit von Steinplatten/Stufen (Entsch. 87):** Flache Steinplatten und Eingangsstufen vor einem mehrreihigen Naturstein-Sockel müssen immer exakt bündig an der **untersten** Bodenkante der 1. Steinreihe liegen (niemals auf halber Sockelhöhe / bündig mit der oberen Steinreihe).
- **Bodenlinie & Kachel-Zentrierung (Entsch. 72):** Jedes Bild ist eng zugeschnitten. Unten sind höchstens 4 % leer, sonst schwebt das Objekt. Der Bodenpunkt und der sichtbare Fuß (z. B. Laternenmast, Baumstamm) sitzen **exakt mittig** auf der Grundfläche und sauber im isometrischen 2:1-Winkel (nichts wirkt schief).
- **Handy-Klarheit (Hay Day / Clash of Clans, Entsch. 72):** Jedes Objekt bleibt auch auf dem kleinen Handy-Bildschirm sofort erkennbar – klare Silhouetten, deutliche Formen, nicht zu winzig oder überladen (z. B. Schlitten mit Rentieren klar lesbar).
- Nichts ragt auf Wege, Wasser oder Zäune (prüft der Logik-Kern bei jeder Platzierung).

## 6. Bildqualität
- Gleiche Detail-Dichte und Linienstärke bei allen Bildern, kein Objekt wirkt wie aus einem anderen Spiel.
- Mindestens 1,6 Bildpunkte je Weltpunkt, damit es auf Retina-Displays scharf bleibt.
- **Freistellen & Farben (Entsch. 86):** Freigestellt (durchsichtiger Hintergrund), kein Rand und kein Farbsaum, kein Text im Bild, keine Wasserzeichen und kein „Made with AI“. Freistellen immer über strengen Rand-Flood-Fill (`#FF00FF`-Toleranz eng), nie mit globalem Innen-Keying auf rosa/violette Objektteile; in Weihnachtsmotiven möglichst kein knalliges Pink/Magenta nutzen und jedes freigestellte Bild sofort auf ungewollte Alpha-Löcher prüfen.
- Jahreszeiten-fähig: Schnee und Deko möglichst als eigene Ebene, damit später Herbst/Frühling-Varianten möglich sind.

## 6a. Mut und Charakter (Hannes 23.11.2026: „alles gleich ist langweilig“)
Gleich bleibt nur die **Handschrift** (Kamera, Licht, Linienstärke, Farbwelt, Maßstab). Das **Was** darf und soll überraschen. So machen es die großen Aufbauspiele:
- **Eigene Silhouette:** Jedes Gebäude ist als Umriss allein (schwarz ausgefüllt, daumengroß) erkennbar. Keine zwei Gebäude mit gleichem Grundkörper „Box + Satteldach“.
- **Ein Star-Merkmal je Objekt, übertrieben:** z. B. Backstube mit riesiger Brezel als Schild und schiefem Schornstein, Käserei mit Käselaib-Dach, Schmiede mit glühendem Amboss vor der Tür. Das Merkmal verrät die Funktion ohne Text.
- **Übertriebene Proportionen:** dicke Dächer, schiefe Türme, zu große Türen, Bäuche statt gerader Wände. Lieber knuffig-schräg als korrekt-gerade.
- **Eigene Akzentfarbe je Gebäude** innerhalb der warmen Farbwelt (Käserei Gelb, Schmiede Glutorange, Bäckerei Zimtbraun-Rot), damit man Gebäude am Farbklecks findet.
- **Kleine Geschichte im Bild:** ein vergessener Besen, eine Katze im Fenster, Schnee rutscht vom Dach, Rauch in Kringeln. Pro Objekt 1–2 solche Details, nicht mehr.
- **Steigerung mit Fortschritt:** Was später kommt, ist spektakulärer. Stufe 1–5 schlicht und gemütlich, ab Stufe 10 auffälliger (Stein, Messing, Lichter), ab Stufe 20 echte Hingucker (Glühen, Bewegung, Gold, ungewöhnliche Formen). Ausbaustufen eines Gebäudes sehen sichtbar besser aus.
- **Wahrzeichen dürfen aus der Reihe tanzen:** 1–2 Objekte je Stufenblock sind bewusst groß und besonders (Eisschloss, Seilbahn, Riesen-Schneemann) – das sind die Motive, für die man weiterspielt.
- **Grenze:** Mut heißt Form und Idee, nicht anderer Zeichenstil. Kein Fotorealismus, keine anderen Lichtrichtungen, kein düsterer Ton.

## 7. Ablauf für neue Bilder (Gemini)
1. Claude schreibt den Auftrag mit Grundfläche, Zielhöhe, Blickwinkel, Licht und Stil-Referenz (Aufstellungsbild). **Jeder Auftrag enthält zusätzlich:** Star-Merkmal, Akzentfarbe, 1–2 Geschichts-Details, Silhouetten-Idee und den Satz an Gemini: „Sei mutig und verspielt in Form und Idee: übertreibe das Star-Merkmal, mach die Silhouette einzigartig. Liefere 3 Varianten von zurückhaltend bis wild.“ Hannes wählt per Bild.
2. Gemini liefert das Bild nach `art_src/spiel{m}/objekte{tps}/`.
3. Claude trägt es in `art.sprites` ein (Verweis auf den Katalog-Eintrag) und startet `pruefe_assets.py`.
4. Das Aufstellungsbild geht an Hannes. Er entscheidet, wie es aussieht.
5. Erst dann wird eingebaut und veröffentlicht.

## 8. Oberfläche & Buttons (Alpen-Holz & Pergament, kein Vibe-Coding, Entsch. 79)
- Verbindliche Arbeitsanweisung: `.agents/skills/winterhof-ui-craft/SKILL.md` (und Prüfprotokoll `.agents/skills/winterhof-aaa-gate/SKILL.md`).
- **Strikte Verbote:** Keine dunkelblauen/schwarzen SaaS-Glasboxen, keine flachen CSS-Rechtecke ohne Tiefe, keine dünnen Strich-Icons, keine rohen Unicode-Emojis, und keine künstlichen gestreckten CSS-/SVG-Schneestreifen auf Tafeln oder Buttons (Entsch. 80).
- **Materialwelt:** Geschnitztes Alpen-Holz (`#8e4d1e` / `#3a1906`), innen warmes Pergament (`#fff8e7 → #f6e4bc`) mit dunkelbrauner Tinte (`#3d1d08`) und handgemalten 9-Slice-Rahmen.
- **Buttons (Entsch. 100):** Buttons, Tabs und HUD-Elemente nutzen **handgemalte 9-Slice-/Sprite-Grafiken** per Bildgenerierung im Hay-Day-/Clash-Stil (`assets/ui/`) mit kräftiger Kontur, gemalter Struktur, 3D-Tiefe und spürbarem Eindrücken in 4 Farbfamilien (Lebkuchen-Gold, Tannen-Grün, Beeren-Rot, Alpen-Holz) — keine flachen CSS-Verlaufsboxen als Dauerlösung; illustrierte Mehrfarb-Icons und echte Atlas-Sprite-Thumbnails (`src/render/ui/uiIcons.ts`).
