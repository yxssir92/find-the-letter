/* Translations (German & English) for all UI strings. */

import { state } from "./state.js";

export const STR = {
  de: {
    tagline: "Rennen. Suchen. Zeigen. Gewinnen!",
    step1: "Gerät hinstellen & bereit machen",
    step2: function (label) { return "Buchstabe erscheint – " + label + " Zeit, alle rennen los!"; },
    searchTime: "⏱️ Wie viel Suchzeit?",
    searchTimeHint: "Gilt für alle Runden, bis ihr sie ändert.",
    time1Min: "1 Minute",
    time30: "30 Sekunden",
    time15: "15 Sekunden",
    timeCustom: "Selbst wählen",
    customLabel: "Eure eigene Suchzeit:",
    customRange: "Zwischen 5 Sekunden und 5 Minuten",
    customSummary: function (label) { return "Das sind " + label + " pro Runde."; },
    lessTime: "Weniger Zeit",
    moreTime: "Mehr Zeit",
    changeTime: function (label) { return "⏱️ Suchzeit: " + label + " – ändern"; },
    timeModalTitle: "Suchzeit ändern",
    timeModalText: "Die neue Zeit gilt ab der nächsten Runde – und bleibt dann, bis ihr sie wieder ändert.",
    done: "Fertig",
    durationLabel: function (sec) {
      if (sec === 60) return "1 Minute";
      if (sec < 60) return sec + " Sekunden";
      var m = Math.floor(sec / 60), r = sec % 60;
      return r ? m + ":" + (r < 10 ? "0" : "") + r + " Minuten" : m + " Minuten";
    },
    step3: "Gegenstand in die Kamera halten – App erkennt ihn!",
    players: "Wer spielt mit?",
    playersHint: "2 bis 6 Spieler · ein Gerät für alle",
    addPlayer: "+ Spieler hinzufügen",
    playerPh: function (n) { return "Spieler " + n; },
    removePlayer: "Spieler entfernen",
    start: "Spiel starten",
    readyTitle: "Stellt das Gerät hin!",
    readyText: "So, dass alle das Display gut sehen. Die Kamera geht gleich an: Sie erkennt den Gegenstand des Schnellsten und vergibt den Punkt automatisch. Räumt den Weg frei – gleich wird gerannt!",
    readyBtn: "Wir sind bereit – Kamera an!",
    camStarting: "Kamera startet …",
    camDenied: "Kamera ist aus oder blockiert. Kein Problem – ihr könnt trotzdem spielen! Tippt oben auf „Kamera aus“, um es nochmal zu versuchen, und erlaubt die Kamera im Browser, wenn der Gewinner seinen Gegenstand zeigen soll.",
    camOn: "Kamera an",
    camOffRetry: "Kamera aus – antippen zum Einschalten",
    camStartingStatus: "Kamera startet …",
    flipCam: "Kamera wechseln",
    camRetry: "Kamera erneut versuchen",
    camPlayWithout: "Ohne Kamera spielen",
    camTech: "Technischer Grund",
    camPillFailed: function (short) { return "Kamera aus: " + short + " – antippen"; },
    detectCamOffReason: function (short) { return "Kamera ist aus: " + short + ". Erneut versuchen – oder Punkt per Namen vergeben."; },
    camErr: {
      denied: {
        short: "Erlaubnis blockiert",
        title: "Kamera-Erlaubnis blockiert",
        text: "Der Browser darf die Kamera nicht benutzen – deshalb kommt kein Bild und keine neue Abfrage. Erlaube sie so: Oben in der Adressleiste auf das Schloss- bzw. Einstellungs-Symbol tippen → Website-Einstellungen → Kamera → \u201eZulassen\u201c. In Brave zusätzlich das Löwen-Symbol prüfen. Auf iPhone/iPad: Einstellungen → Safari → Kamera → \u201eZulassen\u201c. Danach unten erneut versuchen."
      },
      blocked: {
        short: "für diese Seite blockiert",
        title: "Kamera für diese Seite blockiert",
        text: "Die Kamera ist für diese Seite blockiert, der Browser fragt gar nicht erst. Erlaube sie in den Browser-Einstellungen für diese Seite: Adressleiste → Website-Einstellungen → Kamera → \u201eZulassen\u201c. Auf iPhone/iPad: Einstellungen → Safari → Kamera → \u201eZulassen\u201c. Danach unten erneut versuchen."
      },
      notfound: {
        short: "keine Kamera gefunden",
        title: "Keine Kamera gefunden",
        text: "Es wurde keine Kamera gefunden. Prüfe, ob die Webcam angeschlossen und nicht abgedeckt ist und ob ein Kamera-Schalter am Laptop an ist. Unter Windows außerdem: Einstellungen → Datenschutz und Sicherheit → Kamera → Kamera-Zugriff erlauben. Danach unten erneut versuchen."
      },
      busy: {
        short: "Kamera belegt",
        title: "Kamera ist belegt",
        text: "Ein anderes Programm benutzt die Kamera gerade (z. B. Teams, Zoom oder eine andere Website) – oder das System blockiert sie. Schließe das andere Programm bzw. den anderen Tab und versuche es dann unten erneut."
      },
      ended: {
        short: "Kamera getrennt",
        title: "Kamera wurde getrennt",
        text: "Die Kamera wurde getrennt oder von einem anderen Programm übernommen. Prüfe den Anschluss, schließe andere Kamera-Programme und versuche es unten erneut."
      },
      noframes: {
        short: "kein Kamerabild",
        title: "Kein Bild von der Kamera",
        text: "Die Kamera wurde gefunden, liefert aber kein Bild. Prüfe Abdeckung und Kamera-Schalter am Laptop und ob ein anderes Programm sie benutzt. Dann unten erneut versuchen."
      },
      insecure: {
        short: "nur über https erlaubt",
        title: "Kamera hier nicht erlaubt",
        text: "Der Browser erlaubt die Kamera nur auf sicheren Seiten (https). Öffne die App über ihre sichere https-Adresse und versuche es dann erneut."
      },
      unsupported: {
        short: "Browser ohne Kamera",
        title: "Kamera wird nicht unterstützt",
        text: "Dieser Browser kann keine Kamera öffnen. Bitte die App mit einem aktuellen Chrome, Brave, Edge oder Safari öffnen – dann klappt es mit der Erkennung."
      },
      unknown: {
        short: "startet nicht",
        title: "Kamera startet nicht",
        text: "Etwas hat nicht geklappt. Versuche es unten erneut. Hilft das nicht: Browser neu starten, Kamera in den Website-Einstellungen erlauben und andere Kamera-Programme schließen."
      }
    },
    back: "Zurück",
    tapCore: "TIPPT HIER!",
    tapTitle: "Alle bereit?",
    tapText: "Tippt aufs Display, um die Runde zu starten.",
    countText: "Macht euch bereit …",
    letterKicker: "Findet etwas mit dem Buchstaben",
    findText: function (l) { return "Sucht im Haus einen Gegenstand, der mit „" + l + "“ beginnt. Wer zuerst zurück ist, hält ihn in die Kamera – die App erkennt ihn und vergibt den Punkt!"; },
    showText: function (l) { return "Zurück mit etwas mit „" + l + "“? Gegenstand in den Rahmen halten – die App prüft, ob er passt!"; },
    showFrame: "Gegenstand hier halten – App erkennt ihn",
    fallbackLabel: "Erkennung unsicher? Punkt von Hand vergeben:",
    enrollTitle: "Wer ist wer?",
    enrollText: "Jeder schaut einmal kurz in die Kamera. Dann erkennt die App den Schnellsten und vergibt den Punkt ganz automatisch – ohne Namen antippen.",
    enrollCapture: function (n) { return "Ich bin " + n + " – Gesicht merken"; },
    enrollSkipPlayer: "Diesen Spieler überspringen",
    enrollSkipAll: "Ohne Gesichtserkennung spielen",
    enrollProgress: function (i, n) { return "Spieler " + i + " von " + n + " – schau in die Kamera!"; },
    enrollReady: "Bereit? Schau direkt in die Kamera und tippe unten.",
    enrollSearching: "Ich suche dein Gesicht … kurz still halten!",
    enrollNoFace: "Kein Gesicht gesehen. Näher ran, Licht ins Gesicht – und nochmal tippen.",
    enrollLoading: "Erkennung lädt noch … einen Moment!",
    enrollFailed: "Gesichtserkennung konnte nicht laden. Ihr könnt ohne sie spielen – dann den Namen antippen.",
    enrollPrivacy: "Das Gesicht wird nur auf diesem Gerät gemerkt und nicht hochgeladen. Beim Spielende ist es wieder weg.",
    detectLoading: "Erkennung lädt … Gegenstand schon mal suchen!",
    detectFailed: "Erkennung konnte nicht laden – Punkt bitte per Namen vergeben.",
    detectCamOff: "Kamera ist aus – oben antippen zum Einschalten, oder Punkt per Namen vergeben.",
    detectBaseline: "Los geht's! Ich schaue mir kurz den Raum an …",
    detectSearching: function (l) { return "Ich schaue zu … Halte etwas mit „" + l + "“ in den Rahmen!"; },
    detectWrong: function (w, l) { return "Das ist: " + w + " – passt nicht zu „" + l + "“. Weiter suchen!"; },
    detectHold: function (w) { return w + " erkannt! Kurz still halten …"; },
    detectFaceCheck: function (w, l) { return "✓ " + w + " passt zu „" + l + "“! Wer war der Schnellste?"; },
    detectWho: function (w, l) { return "✓ " + w + " passt zu „" + l + "“! Wer war zuerst? Namen antippen:"; },
    recognizedPill: function (w, l) { return "✓ Kamera erkannt: " + w + " passt zu „" + l + "“"; },
    winnerTextRecognized: "Die Kamera hat den Gegenstand erkannt und den Punkt automatisch vergeben!",
    firstTag: "ZUERST!",
    skipLetter: "Keiner findet was? Neuer Buchstabe",
    winnerKicker: "Am schnellsten war",
    point: "Punkt",
    winnerText: "Gegenstand nochmal in die Kamera halten & feiern! Gilt er nicht? Dann unten Punkt zurücknehmen.",
    undoPoint: "Gilt nicht? Punkt zurück",
    nextRound: "Nochmal drücken – nächste Runde",
    scoreboard: "Punktestand",
    round: function (n) { return "Runde " + n; },
    resetScores: "Punkte zurücksetzen",
    endGame: "Spiel beenden",
    timerUnit: "Sek.",
    timerUnitMin: "Min.",
    timerLabel: function (label) { return "Timer: " + label; },
    timeoutKicker: "Oh nein, die Zeit ist um!",
    timeoutTitle: "Zeit vorbei!",
    timeoutText: "Leider hat niemand rechtzeitig einen Gegenstand gefunden. In dieser Runde bekommt niemand einen Punkt.",
    endModalTitle: "Schon aufhören?",
    endModalText: "Wollt ihr nicht lieber noch eine Runde spielen? Der nächste Buchstabe wartet schon auf euch!",
    endPause: "Ja, ich brauche eine kurze Pause",
    oneMore: "Noch eine Runde! 🎉",
    streakPill: function (n) { return "🔥 ON FIRE – " + n + " Siege in Folge!"; },
    fireTitles: [
      function (name) { return name + " ist ON FIRE! 🔥"; },
      function (name) { return name + " brennt! 🔥🔥"; },
      function (name) { return "Wow, " + name + "! 🔥"; },
      function (name) { return name + " ist nicht zu stoppen! 🔥"; }
    ],
    fireTexts: [
      function (n) { return n + " Siege hintereinander! Halte deine Streak am Laufen – schaffst du noch einen?"; },
      function (n) { return "Schon " + n + " in Folge! Die anderen müssen sich warm anziehen – weiter so!"; },
      function (n) { return n + "-mal hintereinander der Schnellste! Wer soll dich noch stoppen?"; },
      function (n) { return "Unglaublich: " + n + " Siege am Stück! Bleib dran und mach die Streak noch länger!"; },
      function (n) { return "Deine Streak steht bei " + n + "! Ein Sieg geht noch, oder? Los, zeig es allen!"; },
      function (n) { return n + " in Folge – du bist ein echter Buchstaben-Blitz! Weiter, weiter!"; },
      function (n) { return "Niemand kommt an dir vorbei: " + n + " Siege hintereinander! Halte das Feuer am Brennen!"; },
      function (n) { return "Streak von " + n + "! Die Krone sitzt fest – verteidige sie in der nächsten Runde!"; }
    ],
    comebackTitles: [
      function (name) { return name + " schlägt zurück! 🔥"; },
      function (name) { return "Aufholjagd von " + name + "! 🔥"; },
      function (name) { return name + " ist jetzt ON FIRE! 🔥"; }
    ],
    comebackTexts: [
      function (name, other, target) { return "Du hast " + other + "s Streak unterbrochen und schon 2 Siege in Folge! Kannst du " + other + "s längste Streak von " + target + " schlagen?"; },
      function (name, other, target) { return other + " hatte eine Streak von " + target + " – jetzt bist du dran! Schaffst du noch mehr Siege hintereinander?"; },
      function (name, other, target) { return "2 Siege in Folge nach " + other + "s Streak! Jetzt die große Frage: Knackst du " + other + "s Rekord von " + target + "?"; }
    ],
    hardBadge: "⭐ Schwerer Buchstabe: 2 Punkte!",
    pointsLabel: function (n) { return n === 1 ? "+1 Punkt" : "+" + n + " Punkte"; },
    fireGo: "Los geht's! 🔥",
    soundOn: "Sound an",
    soundOff: "Sound aus",
    voiceOn: "Sprachansage an",
    voiceOff: "Sprachansage aus",
    skipHardTitle: "🌟 Ohne sehr schwere Buchstaben (Q, X, Y)",
    skipHardHint: "Leichter für Kinder & besser für die Kamera-Erkennung.",
    speakLetter: function (l) { return "Findet etwas mit " + l + "!"; },
    speakHardLetter: function (l) { return "Schwerer Buchstabe " + l + "! Zwei Punkte!"; },
    speakTenLeft: "Noch 10 Sekunden!",
    speakWinner: function (name) { return "Punkt für " + name + "!"; },
    speakWinnerWithWord: function (name, word) { return name + " gewinnt mit " + word + "!"; },
    speakTimeout: "Zeit vorbei!"
  },
  en: {
    tagline: "Run. Search. Show it. Win!",
    step1: "Put the device down & get ready",
    step2: function (label) { return "A letter appears – " + label + " on the clock, everyone runs!"; },
    searchTime: "⏱️ How much search time?",
    searchTimeHint: "Applies to every round until you change it.",
    time1Min: "1 minute",
    time30: "30 seconds",
    time15: "15 seconds",
    timeCustom: "Choose your own",
    customLabel: "Your own search time:",
    customRange: "Between 5 seconds and 5 minutes",
    customSummary: function (label) { return "That is " + label + " per round."; },
    lessTime: "Less time",
    moreTime: "More time",
    changeTime: function (label) { return "⏱️ Search time: " + label + " – change"; },
    timeModalTitle: "Change search time",
    timeModalText: "The new time applies from the next round – and stays until you change it again.",
    done: "Done",
    durationLabel: function (sec) {
      if (sec === 60) return "1 minute";
      if (sec < 60) return sec + " seconds";
      var m = Math.floor(sec / 60), r = sec % 60;
      return r ? m + ":" + (r < 10 ? "0" : "") + r + " minutes" : m + " minutes";
    },
    step3: "Hold the object up – the app recognizes it!",
    players: "Who's playing?",
    playersHint: "2 to 6 players · one device for everyone",
    addPlayer: "+ Add player",
    playerPh: function (n) { return "Player " + n; },
    removePlayer: "Remove player",
    start: "Start game",
    readyTitle: "Put the device down!",
    readyText: "Somewhere everyone can see the screen. The camera turns on next: it recognizes the fastest player's object and awards the point automatically. Clear the way – you're about to run!",
    readyBtn: "We're ready – camera on!",
    camStarting: "Starting camera …",
    camDenied: "The camera is off or blocked. No problem – you can still play! Tap “Camera off” at the top to try again, and allow camera access in your browser if the winner should show their object.",
    camOn: "Camera on",
    camOffRetry: "Camera off – tap to turn it on",
    camStartingStatus: "Starting camera …",
    flipCam: "Switch camera",
    camRetry: "Try camera again",
    camPlayWithout: "Play without camera",
    camTech: "Technical reason",
    camPillFailed: function (short) { return "Camera off: " + short + " – tap"; },
    detectCamOffReason: function (short) { return "Camera is off: " + short + ". Try again – or award the point by name."; },
    camErr: {
      denied: {
        short: "permission blocked",
        title: "Camera permission blocked",
        text: "The browser is not allowed to use the camera – that is why there is no picture and no new prompt. Allow it like this: tap the lock / settings icon in the address bar → Site settings → Camera → \u201cAllow\u201d. In Brave, also check the lion (Shields) icon. On iPhone/iPad: Settings → Safari → Camera → \u201cAllow\u201d. Then try again below."
      },
      blocked: {
        short: "blocked for this page",
        title: "Camera blocked for this page",
        text: "The camera is blocked for this page, so the browser does not even ask. Allow it in the browser settings for this page: address bar → Site settings → Camera → \u201cAllow\u201d. On iPhone/iPad: Settings → Safari → Camera → \u201cAllow\u201d. Then try again below."
      },
      notfound: {
        short: "no camera found",
        title: "No camera found",
        text: "No camera was found. Check that the webcam is plugged in, uncovered, and that any camera switch on the laptop is on. On Windows also: Settings → Privacy & security → Camera → allow camera access. Then try again below."
      },
      busy: {
        short: "camera in use",
        title: "Camera is in use",
        text: "Another program is using the camera right now (e.g. Teams, Zoom or another website) – or the system is blocking it. Close the other program or tab, then try again below."
      },
      ended: {
        short: "camera disconnected",
        title: "Camera disconnected",
        text: "The camera was disconnected or taken over by another program. Check the connection, close other camera programs, and try again below."
      },
      noframes: {
        short: "no camera picture",
        title: "No picture from the camera",
        text: "The camera was found but delivers no picture. Check the cover and camera switch on the laptop and whether another program is using it. Then try again below."
      },
      insecure: {
        short: "https only",
        title: "Camera not allowed here",
        text: "The browser only allows the camera on secure pages (https). Open the app via its secure https address and try again."
      },
      unsupported: {
        short: "browser has no camera",
        title: "Camera not supported",
        text: "This browser cannot open a camera. Please open the app in a current Chrome, Brave, Edge or Safari – then recognition will work."
      },
      unknown: {
        short: "won't start",
        title: "Camera won't start",
        text: "Something went wrong. Try again below. If that does not help: restart the browser, allow the camera in the site settings, and close other camera programs."
      }
    },
    back: "Back",
    tapCore: "TAP HERE!",
    tapTitle: "Everyone ready?",
    tapText: "Tap the display to start the round.",
    countText: "Get ready …",
    letterKicker: "Find something starting with",
    findText: function (l) { return "Search the house for an object that starts with “" + l + "”. First one back holds it up to the camera – the app recognizes it and awards the point!"; },
    showText: function (l) { return "Back with something starting with “" + l + "”? Hold it up in the frame – the app checks if it fits!"; },
    showFrame: "Hold the object here – app recognizes it",
    fallbackLabel: "Recognition unsure? Award the point by hand:",
    enrollTitle: "Who is who?",
    enrollText: "Everyone looks into the camera once. Then the app recognizes the fastest player and awards the point automatically – no name tapping.",
    enrollCapture: function (n) { return "I am " + n + " – remember my face"; },
    enrollSkipPlayer: "Skip this player",
    enrollSkipAll: "Play without face recognition",
    enrollProgress: function (i, n) { return "Player " + i + " of " + n + " – look into the camera!"; },
    enrollReady: "Ready? Look straight into the camera and tap below.",
    enrollSearching: "Looking for your face … hold still!",
    enrollNoFace: "No face seen. Come closer, light on your face – then tap again.",
    enrollLoading: "Recognition is still loading … one moment!",
    enrollFailed: "Face recognition could not load. You can play without it – just tap the name.",
    enrollPrivacy: "Faces are only remembered on this device and never uploaded. They are gone when the game ends.",
    detectLoading: "Recognition loading … start searching!",
    detectFailed: "Recognition could not load – please award the point by name.",
    detectCamOff: "Camera is off – tap at the top to turn it on, or award the point by name.",
    detectBaseline: "Go! Let me look at the room for a second …",
    detectSearching: function (l) { return "I'm watching … Hold something starting with “" + l + "” in the frame!"; },
    detectWrong: function (w, l) { return "That is: " + w + " – doesn't fit “" + l + "”. Keep searching!"; },
    detectHold: function (w) { return w + " recognized! Hold still …"; },
    detectFaceCheck: function (w, l) { return "✓ " + w + " fits “" + l + "”! Who was fastest?"; },
    detectWho: function (w, l) { return "✓ " + w + " fits “" + l + "”! Who was first? Tap the name:"; },
    recognizedPill: function (w, l) { return "✓ Camera recognized: " + w + " fits “" + l + "”"; },
    winnerTextRecognized: "The camera recognized the object and awarded the point automatically!",
    firstTag: "FIRST!",
    skipLetter: "Nobody finds anything? New letter",
    winnerKicker: "The fastest was",
    point: "point",
    winnerText: "Hold the object up to the camera again & celebrate! Doesn't count? Undo the point below.",
    undoPoint: "Doesn't count? Undo point",
    nextRound: "Tap again – next round",
    scoreboard: "Scoreboard",
    round: function (n) { return "Round " + n; },
    resetScores: "Reset scores",
    endGame: "End game",
    timerUnit: "sec",
    timerUnitMin: "min",
    timerLabel: function (label) { return "Timer: " + label; },
    timeoutKicker: "Oh no, time is up!",
    timeoutTitle: "Time's up!",
    timeoutText: "Sadly, nobody found an object in time. Nobody gets a point this round.",
    endModalTitle: "Stopping already?",
    endModalText: "Wouldn't you rather play one more round? The next letter is already waiting for you!",
    endPause: "Yes, I need a short break",
    oneMore: "One more round! 🎉",
    streakPill: function (n) { return "🔥 ON FIRE – " + n + " wins in a row!"; },
    fireTitles: [
      function (name) { return name + " is ON FIRE! 🔥"; },
      function (name) { return name + " is burning up! 🔥🔥"; },
      function (name) { return "Wow, " + name + "! 🔥"; },
      function (name) { return name + " can't be stopped! 🔥"; }
    ],
    fireTexts: [
      function (n) { return n + " wins in a row! Keep your streak going – can you get one more?"; },
      function (n) { return n + " in a row already! Everyone else had better watch out – keep it up!"; },
      function (n) { return "Fastest " + n + " times in a row! Who could possibly stop you?"; },
      function (n) { return "Incredible: " + n + " wins in a row! Stay on it and make the streak even longer!"; },
      function (n) { return "Your streak is at " + n + "! One more win in you? Go on, show them all!"; },
      function (n) { return n + " in a row – you're a real letter lightning bolt! Keep going!"; },
      function (n) { return "Nobody gets past you: " + n + " wins in a row! Keep the fire burning!"; },
      function (n) { return "A streak of " + n + "! The crown sits tight – defend it in the next round!"; }
    ],
    comebackTitles: [
      function (name) { return name + " strikes back! 🔥"; },
      function (name) { return name + " is catching up! 🔥"; },
      function (name) { return name + " is ON FIRE now! 🔥"; }
    ],
    comebackTexts: [
      function (name, other, target) { return "You broke " + other + "'s streak and already have 2 wins in a row! Can you beat " + other + "'s longest streak of " + target + "?"; },
      function (name, other, target) { return other + " had a streak of " + target + " – now it's your turn! Can you win even more in a row?"; },
      function (name, other, target) { return "2 wins in a row after " + other + "'s streak! Now the big question: can you break " + other + "'s record of " + target + "?"; }
    ],
    hardBadge: "⭐ Hard letter: 2 points!",
    pointsLabel: function (n) { return n === 1 ? "+1 point" : "+" + n + " points"; },
    fireGo: "Let's go! 🔥",
    soundOn: "Sound on",
    soundOff: "Sound off",
    voiceOn: "Voice announcements on",
    voiceOff: "Voice announcements off",
    skipHardTitle: "🌟 Skip very hard letters (Q, X, Y)",
    skipHardHint: "Easier for kids & better for camera recognition.",
    speakLetter: function (l) { return "Find something starting with " + l + "!"; },
    speakHardLetter: function (l) { return "Hard letter " + l + "! Two points!"; },
    speakTenLeft: "10 seconds left!",
    speakWinner: function (name) { return "Point for " + name + "!"; },
    speakWinnerWithWord: function (name, word) { return name + " wins with " + word + "!"; },
    speakTimeout: "Time's up!"
  }
};

export function t() {
  return STR[state.lang];
}
