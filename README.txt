ANGEL-HOMEPAGE - Kurzanleitung
================================

STARTEN
-------
Einfach die Datei "index.html" doppelklicken - sie öffnet sich im Browser.
Für die Landkarte wird eine Internetverbindung benötigt (lädt Kartenkacheln von OpenStreetMap).

NEUEN FANG EINTRAGEN
---------------------
Ganz unten auf der Seite gibt es das Formular "Neuen Fang eintragen":
- Fischart und Datum eingeben (Pflicht)
- Optional: Gewicht, Länge, Ortsname, Notiz, mehrere Fotos
- Auf der kleinen Karte im Formular auf den Fangort klicken (der Marker kann
  danach auch per Ziehen verschoben werden)
- "Fang speichern" klicken

Der neue Fang erscheint sofort in der Fänge-Übersicht, bei den Fischarten
und als Punkt auf der großen Karte.

MEHRERE FOTOS & VORSCHAUBILD
--------------------------------
Beim Feld "Fotos" können mehrere Bilder auf einmal ausgewählt werden
(oder das Feld mehrfach benutzen, um weitere hinzuzufügen). Alle
ausgewählten Fotos erscheinen darunter als kleine Vorschau:
- Stern-Symbol (☆/★) anklicken → legt fest, welches Foto als
  Vorschaubild auf der Fang-Karte und bei den Fischarten gezeigt wird
  (grün umrandet = aktuell gewähltes Vorschaubild)
- ✕-Symbol anklicken → entfernt dieses eine Foto wieder
Hat ein Fang mehrere Fotos, zeigt die Fang-Karte oben links ein kleines
"📷 Anzahl"-Symbol.

FÄNGE BEARBEITEN
------------------
Auf jeder Fang-Karte oben rechts auf das Stift-Symbol (✏️) klicken.
Das Formular springt dann ins Bearbeiten hoch und ist mit allen
bisherigen Angaben (inkl. Fotos) vorausgefüllt. Änderungen vornehmen
und auf "Änderungen speichern" klicken - oder mit "Abbrechen" die
Bearbeitung verwerfen, ohne etwas zu ändern.

FÄNGE LÖSCHEN
--------------
Auf jeder Fang-Karte oben rechts auf das Papierkorb-Symbol (🗑️) klicken.
Die beiden Beispiel-Einträge ("Beispielsee", "Beispielteich") können so
gelöscht werden, sobald echte Fänge eingetragen sind.

ANGELAUSFLÜGE (BLOG-BERICHTE)
---------------------------------
Im Abschnitt "Angelausflüge" lassen sich - getrennt von den einzelnen
Fängen - ganze Ausflüge/Angeltage als kleiner Blog-Eintrag festhalten:
Titel, Datum (optional mit Enddatum bei mehrtägigen Trips), Ort/Region,
ein freier Berichtstext sowie beliebig viele Fotos mit auswählbarem
Vorschaubild (genau wie bei den Fängen - Stern = Vorschaubild, ✕ = Foto
entfernen). Hat ein Ausflug mehrere Fotos, können sie in der Karte über
die kleinen Vorschaubildchen unten durchgeklickt werden.
Eintragen über das Formular "Neuen Ausflug eintragen" weiter unten auf
der Seite. Bearbeiten (✏️) und Löschen (🗑️) funktionieren wie bei den
Fängen direkt auf der jeweiligen Karte.

REKORDE
--------
Im Abschnitt "Rekorde" werden automatisch aus allen Fängen berechnet:
größter Fang (Gewicht), längster Fang, bester Tag (meiste Fänge),
Fang des aktuellen Monats und die längste Pause zwischen zwei Fängen.
Muss nirgends gepflegt werden - aktualisiert sich von selbst.

WUNSCHLISTE (ZIELARTEN)
--------------------------
Im Abschnitt "Fischarten" werden neben den schon gefangenen Arten auch
noch nicht gefangene Zielarten grau/gestrichelt angezeigt (🎯). Sobald
eine dieser Arten über das Formular eingetragen wird, wandert sie
automatisch von der Wunschliste zu den echten Fängen.
- Eigene Zielarten hinzufügen: unten im Abschnitt "Fischarten" im Feld
  "Neue Zielart" eintragen und auf "＋ Zielart hinzufügen" klicken.
- Eine Zielart entfernen: auf das ✕ oben rechts auf der grauen Karte klicken.

ALS APP AUFS HANDY-DISPLAY
------------------------------
Die Seite bringt ein App-Icon (Fisch-Symbol) mit. Sobald sie online
gehostet wird (z.B. über GitHub Pages, siehe unten) oder im selben
WLAN von einem lokalen Server aus aufgerufen wird, kann sie auf dem
Handy "zum Startbildschirm hinzugefügt" werden:
- Android/Chrome: Menü (⋮) → "Zum Startbildschirm hinzufügen"
- iPhone/Safari: Teilen-Symbol → "Zum Home-Bildschirm"
Danach erscheint ein eigenes App-Icon, das die Seite ohne Adressleiste
öffnet. Direkt per Doppelklick auf index.html (ohne Internetadresse)
funktioniert das "Hinzufügen zum Startbildschirm" je nach Handy
eingeschränkt oder gar nicht - dafür wird eine echte Internetadresse
gebraucht (siehe "Später online stellen").

DATEN SICHERN (WICHTIG!)
--------------------------
Alle Daten werden im Browser gespeichert (localStorage). Das heißt:
- Sie bleiben erhalten, solange derselbe Browser auf demselben Rechner
  benutzt wird.
- Sie gehen verloren, wenn der Browser-Verlauf/die Website-Daten gelöscht
  werden, oder wenn die Seite in einem anderen Browser/Rechner geöffnet wird.

Deshalb im Abschnitt "Daten sichern" regelmäßig auf
"Sicherung herunterladen" klicken - das lädt eine JSON-Datei mit allen
Fängen herunter. Diese Datei gut aufbewahren (z.B. in einem Cloud-Ordner).

Über "Sicherung wiederherstellen" kann diese Datei später wieder
eingelesen werden - auch auf einem anderen Rechner/Browser, um dort
weiterzumachen.

SPÄTER ONLINE STELLEN
------------------------
Aktuell läuft die Seite nur lokal im Browser. Wenn sie später für alle im
Internet erreichbar sein soll (z.B. kostenlos über GitHub Pages), einfach
Bescheid geben - dafür wird der ganze Ordner hochgeladen (index.html,
style.css, app.js, manifest.json, sw.js, icons/). Ein wichtiger
Unterschied: Online gespeicherte Daten sind dann browserabhängig je
Besucher - für eine "echte" gemeinsame Datenbank (jeder sieht dieselben
Fänge) bräuchte es zusätzlich ein kleines Backend, das kann bei Bedarf
ergänzt werden.

ANPASSEN
---------
- Seitentitel: in index.html die Zeile mit <span id="site-title"> ändern.
- Fischarten-Vorschlagsliste im Formular UND Standard-Wunschliste: in
  app.js ganz oben die Liste "SPECIES_SUGGESTIONS" bearbeiten.
- Farben/Design: in style.css ganz oben im Bereich ":root" die Farbwerte
  anpassen.
- App-Icon: neue Bilder in icons/ ablegen (icon-192.png, icon-512.png,
  icon-192-maskable.png, icon-512-maskable.png, apple-touch-icon.png,
  gleiche Dateinamen verwenden).
