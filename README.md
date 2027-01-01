# Find the Letter

**Rennen. Suchen. Zeigen. Gewinnen!** / **Run. Search. Show it. Win!**

Ein schnelles, familienfreundliches Wohnzimmer-Partyspiel für **2 bis 6 Spieler auf einem Gerät** – mit **lokaler Kamera-Objekt- und Gesichtserkennung**, **Sprachansagen**, **Sieger-Podium** und **PWA-Installation** direkt auf dem Handy oder Tablet.

👉 **Live spielen:** https://yxssir92.github.io/find-the-letter/

## Spielprinzip

1. **Gerät hinstellen & Spieler eintragen** (2–6 Spieler, Suchzeit von 5 Sekunden bis 5 Minuten, Spielziel *Endlos / 5 / 10 Punkte*).
2. **Buchstabe erscheint – alle rennen los!** Findet im Haus einen Gegenstand, der mit diesem Buchstaben beginnt.
3. **In die Kamera halten & punkten:** Wer zuerst zurück ist, hält den Gegenstand in die Kamera. Die App erkennt den Gegenstand automatisch im Browser, blendet live einen Erkennungsrahmen ein und vergibt den Punkt (inklusive optionaler Gesichtserkennung oder manuellem Fallback).

## Features

- **Zweisprachig (DE / EN) & gemerkte Einstellungen:** Namen, Sprache, Suchzeit, Spielziel und Schalter werden automatisch lokal (`localStorage`) gespeichert.
- **Gemischtes Buchstaben-Deck + Kinder-Filter:** Kein Buchstabe doppelt, bevor das Deck durch ist – plus optionaler Schalter *„Ohne sehr schwere Buchstaben (Q, X, Y)“*.
- **Lokale On-Device-KI (Datenschutzfreundlich):**
  - Objekterkennung per [TensorFlow.js](https://www.tensorflow.org/js) (`COCO-SSD` + `MobileNet`) mit erweitertem DE/EN-Alltagswörterbuch, Raum-Baseline und **Live-Bounding-Box-Overlay** über dem Kamerabild.
  - Optionale Gesichtserkennung per `face-api` – Gesichter bleiben ausschließlich im Arbeitsspeicher des Geräts und werden nie hochgeladen.
- **Optionale 5-Sekunden-Countdown-Stimme (DE / EN):** Standardmäßig aus; per Mikrofon-Button zuschaltbar und zählt die letzten 5 Sekunden mit freundlichen, natürlichen Stimmen (`audio/de/` & `audio/en/`) statt robotischer Browser-Synthese herunter.
- **Dynamischer Timer & schwere Buchstaben (`X, Y, Z, W, Q, V`):** Stufenlos schneller schwingender Buchstabe und Pendel-Timer mit Farbverlauf; schwere Buchstaben tanzen im Regenbogen und geben **2 Punkte**.
- **„ON FIRE“-Streak-System, Party-Twists & Sieger-Podium:** Krone, Feuerregen-Animation bei Meilensteinen (2, 5, 10 …), Comeback-Sprüche, **Gameshow-Buchstaben-Roulette**, **wählbare Emoji-Avatare (🦊🐼🦄)**, optionale **Party-Twist-Runden** (z. B. weich, Küche, doppelte Punkte!), **Fundzeit-Messung**, **Sieger-Podium**, **ewige Familien-Rekordliste (Hall of Fame)** und optionale **lokale Sieger-Schnappschüsse mit Teilen-/Speichern-Button**.
- **Installierbar als App (PWA):** Mit Web-App-Manifest, eigenen Icons und Service Worker – auf iPhone, iPad und Android direkt über *„Zum Home-Bildschirm“* im Vollbild spielbar.
- **Native Micro-Interactions:** Sanfter **Hero-Zoom** bei jedem Screen-Wechsel, knackiges **Particle-Feedback** an Schaltern, Buttons & Punkten sowie ein dezentes **Elastic-Overscroll**-Endsignal an den Seitenrändern (vollständig kompatibel mit `prefers-reduced-motion`).

## Projektstruktur

Das Projekt kommt komplett **ohne Build-Step** aus und verwendet native ES-Module:

```text
.
├── index.html            # Einstiegspunkt & Screens
├── manifest.webmanifest  # PWA-Manifest (Home-Bildschirm & Vollbild)
├── sw.js                 # Service Worker (Network-first App-Shell-Cache)
├── icons/
│   ├── icon.svg          # Vektor-App-Icon & Favicon
│   ├── icon-192.png      # Android / PWA Icon (192x192)
│   ├── icon-512.png      # Android / PWA Icon (512x512)
│   └── apple-touch-icon.png # iOS Home-Screen Icon (180x180)
├── css/
│   └── style.css         # Komplettes Styling & Animationen
├── audio/
│   ├── alarm.mp3         # Echter mechanischer Doppelglocken-Wecker (mit Fade-out)
│   ├── de/               # Natürliche 5-bis-1-Countdown- & Begrüßungs-Clips (Deutsch)
│   └── en/               # Natürliche 5-bis-1-Countdown- & Begrüßungs-Clips (Englisch)
└── js/
    ├── main.js           # App-Startpunkt & Service-Worker-Registrierung
    ├── game.js           # Spielablauf, Deck, Scoreboard, Streaks, Podium & Modals
    ├── motion.js         # Hero-Zoom, Particle-Feedback & Elastic Overscroll
    ├── config.js         # Konstanten, Farbpaletten & Icons
    ├── state.js          # Gemeinsamer App-Zustand & DOM-Helfer
    ├── storage.js        # Lokale Speicherung (localStorage)
    ├── i18n.js           # Deutsche & englische Texte
    ├── words.js          # DE/EN-Wörterbücher für COCO-SSD & MobileNet
    ├── audio.js          # Web-Audio-Sounds, Sprachansagen, Vibration & Wake-Lock
    ├── camera.js         # Kamera-Stream, Gerätewechsel & Fehlerbehandlung
    ├── timer.js          # Suchzeit-Auswahl, Countdown-Ring & Pendel-Animation
    └── recognition.js    # KI-Lader, Bounding-Box-Overlay, Objekt- & Gesichtserkennung
```

## Lokal starten

Da Browser die Kamera (`getUserMedia`), ES-Module und Service Worker nur über `https://` oder `http://localhost` erlauben, starte das Projekt lokal über einen kleinen Webserver:

```bash
python3 -m http.server 8000
```

Danach im Browser öffnen: `http://localhost:8000`

## Credits

- **Wecker-Sound (`audio/alarm.mp3`):** Ausschnitt (mit Fade-out) aus *„WWS Alarmclockringing.ogg“* von Boštjan Troha (Museum of Recent History, Celje), lizenziert unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:WWS_Alarmclockringing.ogg).
