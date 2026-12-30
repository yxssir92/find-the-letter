# Find the Letter

**Rennen. Suchen. Zeigen. Gewinnen!** / **Run. Search. Show it. Win!**

Ein schnelles, familienfreundliches Wohnzimmer-Partyspiel für **2 bis 6 Spieler auf einem Gerät** – mit optionaler **lokaler Kamera-Objekt- und Gesichtserkennung** direkt im Browser.

👉 **Live spielen:** https://yxssir92.github.io/find-the-letter/

## Spielprinzip

1. **Gerät hinstellen & Spieler eintragen** (2–6 Spieler, Suchzeit frei wählbar von 5 Sekunden bis 5 Minuten).
2. **Buchstabe erscheint – alle rennen los!** Findet im Haus einen Gegenstand, der mit diesem Buchstaben beginnt.
3. **In die Kamera halten & punkten:** Wer zuerst zurück ist, hält den Gegenstand in die Kamera. Die App erkennt den Gegenstand automatisch im Browser und vergibt den Punkt (inklusive optionaler Gesichtserkennung oder manuellem Fallback per Namens-Button).

## Features

- **Zweisprachig (DE / EN):** Sofort umschaltbar direkt auf dem Startbildschirm.
- **Lokale On-Device-KI (Datenschutzfreundlich):**
  - Objekterkennung per [TensorFlow.js](https://www.tensorflow.org/js) (`COCO-SSD` + `MobileNet`) mit Raum-Baseline, damit bereits im Raum stehende Dinge nicht fälschlich zählen.
  - Optionale Gesichtserkennung per `face-api` – Gesichter bleiben ausschließlich im Arbeitsspeicher des Geräts und werden nie hochgeladen.
- **Dynamischer Timer & Spannung:** Stufenlos schneller schwingender Buchstabe und Pendel-Timer mit Farbverlauf (Grün → Gelb → Orange → Dunkelrot).
- **Schwere Buchstaben (`X, Y, Z, W, Q, V`):** Regenbogen-Animation und **2 Punkte** pro Treffer.
- **„ON FIRE“-Streak-System:** Krone, Feuerregen-Animation bei Meilensteinen (2, 5, 10 … Siege in Folge) und eigene Comeback-Sprüche.
- **Praktische Alltagshilfen:** Punkt-Zurücknehmen (*Undo*), Suchzeit zwischen Runden anpassbar, Sound- & Vibrationsfeedback, Wake-Lock und ausführliche Kamera-Hilfe.

## Projektstruktur

Das Projekt kommt komplett **ohne Build-Step** aus und verwendet native ES-Module:

```text
.
├── index.html          # Einstiegspunkt & Screens
├── css/
│   └── style.css       # Komplettes Styling & Animationen
└── js/
    ├── main.js         # App-Startpunkt
    ├── game.js         # Spielablauf, Scoreboard, Streaks & Modals
    ├── config.js       # Konstanten, Farbpaletten & Icons
    ├── state.js        # Gemeinsamer App-Zustand & DOM-Helfer
    ├── i18n.js         # Deutsche & englische Texte
    ├── words.js        # DE/EN-Wörterbücher für COCO-SSD & MobileNet
    ├── audio.js        # Web-Audio-Sounds, Vibration & Wake-Lock
    ├── camera.js       # Kamera-Stream, Gerätewechsel & Fehlerbehandlung
    ├── timer.js        # Suchzeit-Auswahl, Countdown-Ring & Pendel-Animation
    └── recognition.js  # KI-Lader, Objekterkennung & Gesichtserfassung
```

## Lokal starten

Da Browser die Kamera (`getUserMedia`) und ES-Module nur über `https://` oder `http://localhost` erlauben, starte das Projekt lokal über einen kleinen Webserver:

```bash
python3 -m http.server 8000
```

Danach im Browser öffnen: `http://localhost:8000`
