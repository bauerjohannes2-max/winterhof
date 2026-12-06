---
name: winterhof-ui-craft
description: Verbindliches AAA-UI-Designsystem für Winterhof (Alpen-Weihnachts-Holz, warmes Pergament, glänzende 3D-Spielbuttons, illustrierte Icons & Sprite-Thumbnails – striktes Anti-Vibe-Coding-Verbot).
---

# Winterhof UI Craft (Entscheidung 79)

Jede Oberfläche, Leiste, Schublade und jeder Button von Winterhof gehört sichtbar zur gemütlichen Alpen-Weihnachtswelt – genau wie bei Hay Day und Clash of Clans.

## 1. Striktes Verbot („Anti-Vibe-Coding“)
- **VERBOTEN:** Dunkelblaue, graue oder schwarze SaaS-/Web-Glasboxen (`rgba(28, 49, 84, ...)`), flache CSS-Rechtecke ohne Tiefe, dünne einfarbige Strich-Icons (`currentColor`), und rohe Unicode-Emojis (`🪙`, `📦`).
- **VERBOTEN:** Gestreckte künstliche CSS-/SVG-Schneestreifen (`.wh-snow`, `.bau-schnee`) auf Buttons oder Tafeln (Entscheidung 80). Echte handgemalte 9-Slice-Rahmen folgen erst in der Grafik-Runde.
- **VERBOTEN:** Harte Endlos-Animationen auf der Start-Ansicht (`b05-start.png` muss deterministisch bleiben).

## 2. Verbindliche Material-Welt („Alpen-Holz & Pergament“)
- **Tafeln & Karten:** Warmes Pergament (`#fff8e7 → #f6e4bc`) mit dunkelbrauner Tinte (`#3d1d08`) in handgemalten 9-Slice-Alpen-Holz-Rahmen (`assets/ui_panel_9slice.png`).
- **Handgemalte AAA-Spielbuttons (Entsch. 100):**
  - Buttons, Tabs und HUD-Elemente nutzen **echte handgemalte 9-Slice-/Sprite-Grafiken** im Hay-Day-/Clash-Stil (`assets/ui/`), keine generischen CSS-Verlaufsboxen.
  - Vier feste Farbfamilien: **Lebkuchen-Gold** (`btn_gold.png`: Abholen/Belohnungen/Aktiv-Tab), **Tannen-Grün** (`btn_green.png`: Liefern/Bestätigen/Ausbauen), **Beeren-Rot** (`btn_red.png`: Abbrechen/Schließen), **Alpen-Holz** (`btn_wood.png`: Nebenaktionen/Tausch/inaktive Tabs) sowie handgemalte HUD-Pillen/Medaillons (`hud_pill_9slice.png`, `hud_corner_btn.png`, `hud_build_medallion.png`, `btn_close_x.png`) mit fühlbarem Eindrücken (`translateY(2px) scale(0.97)`).
- **Icons & Vorschauen (`src/render/ui/uiIcons.ts`):**
  - Immer mehrfarbige, konturierte Vektor-Illustrationen oder echte Spiel-Sprite-Thumbnails direkt aus dem geladenen PixiJS-Atlas (`spriteThumbnailUrl`).
  - Bei `tex.rotate === 2` (90°-Atlas-Drehung in PixiJS v8) beim Ausschneiden sauber gegenrotieren.

## 3. Handy-Ergonomie (844 × 390 Querformat)
- Alle Tippziele mindestens `48 × 48 px`, mit `safe-area-inset`-Abstand und `touch-action: none`.
- Keine Überdeckung der Hofmitte im Normalbetrieb; schwebende Leisten beim Ziehen abblenden.
