# Habit Tracker

Ein moderner Electron-basierter Habit Tracker mit Heatmap-Visualisierung.

## Features

✅ **Habit erstellen** - Erstelle Habits mit Namen und Start-Datum  
✅ **Heatmap-Visualisierung** - Sehe deine Fortschritte auf einen Blick  
✅ **Lock-Funktion** - Sperre Habits ab einem bestimmten Datum als erfüllt  
✅ **Tage markieren** - Markiere einzelne Tage als gebrochen oder erfüllt  
✅ **Statistiken** - Verfolge deine Erfolgsrate, Serie und mehr  
✅ **Persistente Speicherung** - Deine Daten werden automatisch gespeichert

## Installation

1. Node.js installieren (falls noch nicht installiert): https://nodejs.org/

2. Abhängigkeiten installieren:
```bash
npm install
```

## Starten

```bash
npm start
```

Für Entwicklungsmodus mit DevTools:
```bash
npm run dev
```

## Verwendung

### Neue Habit erstellen
1. Klicke auf "**+ Neue Habit**"
2. Gib einen Namen ein
3. Wähle das Start-Datum
4. Klicke auf "**Erstellen**"

### Habit sperren
- Klicke auf "**🔒 Ab heute sperren**", um alle Tage ab heute als erfüllt zu markieren
- Klicke auf "**🔓 Entsperren**", um die Sperre aufzuheben

### Tag bearbeiten
- Klicke auf einen Tag in der Heatmap
- Wähle "**Als gebrochen markieren**" oder "**Als erfüllt markieren**"

### Heatmap-Legende
- 🟢 **Grün** - Tag erfüllt
- 🔴 **Rot** - Tag gebrochen
- 🟢🟠 **Grün mit orange Rand** - Gesperrt (automatisch als erfüllt)
- ⚪ **Grau** - Zukünftiger Tag

## Daten

Die Habits werden automatisch in einer JSON-Datei gespeichert:
- Windows: `%APPDATA%/habit-tracker/habits.json`
- macOS: `~/Library/Application Support/habit-tracker/habits.json`
- Linux: `~/.config/habit-tracker/habits.json`

## Technologie

- **Electron** - Desktop-Framework
- **Vanilla JavaScript** - Keine zusätzlichen Frameworks
- **CSS3** - Moderne UI mit Animationen

