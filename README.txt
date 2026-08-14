ANGEL-HOMEPAGE - Kurzanleitung
================================

STARTEN
-------
Die Seite live öffnen: https://floriankraemer81-code.github.io/Fabians-Angel-Homepage/
Zuerst kommt eine Anmeldemaske - der gemeinsame Zugangscode ist bei euch bekannt
(bei Familie/Freunden weitergeben, die mitschauen sollen). Einmal angemeldet,
merkt sich der Browser das für zukünftige Besuche.
Für die Landkarte wird eine Internetverbindung benötigt (lädt Kartenkacheln von OpenStreetMap).

WICHTIG: Alle Fänge, Ausflüge und Fotos landen jetzt in einer gemeinsamen Cloud-
Datenbank (Google Firebase) statt nur im eigenen Browser. Das heißt: Jeder, der
sich mit dem Zugangscode anmeldet - egal auf welchem Gerät - sieht automatisch
denselben, aktuellen Stand. Änderungen erscheinen bei allen live, ganz ohne
Sicherungsdatei hin- und herschicken.

NEUEN FANG EINTRAGEN
---------------------
Unten rechts auf der Seite gibt es einen runden ➕-Button. Klick öffnet ein
Fenster mit zwei Reitern ("🐟 Fang" / "🎒 Ausflug"). Im Fang-Formular:
- Fischart und Datum eingeben (Pflicht)
- Optional: Gewicht, Länge, Köder, Ortsname, Notiz, mehrere Fotos
- Auf der kleinen Karte im Formular auf den Fangort klicken (der Marker kann
  danach auch per Ziehen verschoben werden)
- "Fang speichern" klicken

Der neue Fang erscheint sofort in der Fänge-Übersicht, bei den Fischarten
und als Punkt auf der großen Karte, das Fenster schließt sich automatisch.

KÖDER-TRACKER
---------------
Beim Eintragen eines Fangs kann im Feld "Köder" festgehalten werden, womit
gefangen wurde (Freitext mit Vorschlägen wie Wurm, Boilie, Gummifisch, ...).
Bei den Fischarten wird darunter automatisch angezeigt, welcher Köder bei
der jeweiligen Art am häufigsten zum Erfolg geführt hat.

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

KARTE: FARBEN & FILTER
-------------------------
Jede Fischart bekommt auf der großen Karte automatisch eine eigene Farbe
(z.B. Hecht immer blau, Karpfen immer orange, usw.) - so lässt sich auf
einen Blick erkennen, wo welche Art gefangen wurde. Über die Auswahlfelder
"Fischart" und "Jahr" oberhalb der Karte kann gefiltert werden, welche
Fänge als Punkte angezeigt werden.

WUNSCHLISTE (ZIELARTEN)
--------------------------
Im Abschnitt "Fischarten" werden neben den schon gefangenen Arten auch
noch nicht gefangene Zielarten grau/gestrichelt angezeigt. Für die 22
Standard-Arten (SPECIES_SUGGESTIONS) wird dabei ein echtes Foto der Art
gezeigt (leicht entsättigt, damit "noch nicht gefangen" erkennbar bleibt,
Quellen/Lizenzen siehe images/fish/SOURCES.txt); bei frei hinzugefügten
Arten ohne hinterlegtes Foto erscheint stattdessen 🎯. Sobald eine dieser
Arten über das Formular eingetragen wird, wandert sie automatisch von der
Wunschliste zu den echten Fängen.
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

FOTO-GRÖSSE
------------
Da Fotos direkt (komprimiert) in der Datenbank gespeichert werden, gibt es
pro Fang/Ausflug ein Platz-Limit (ca. 4-8 Fotos je nach Foto-Inhalt). Kommt
diese Meldung: "Zu viele bzw. zu große Fotos für einen Eintrag" - einfach
ein vorhandenes Foto entfernen, bevor ein neues hinzugefügt wird, oder auf
mehrere Einträge aufteilen.

DATEN SICHERN
---------------
Auch wenn die Daten jetzt zentral in der Cloud liegen, lohnt sich ab und zu
eine lokale Sicherung als zusätzliches Backup: Im Abschnitt "Daten sichern"
auf "Sicherung herunterladen" klicken - lädt eine JSON-Datei mit allen
Fängen und Ausflügen herunter. Diese Datei gut aufbewahren (z.B. in einem
Cloud-Ordner).

Über "Sicherung wiederherstellen" kann so eine Datei wieder in die
gemeinsame Cloud-Datenbank eingespielt werden (z.B. um alte, lokal
gespeicherte Fänge von früher nachträglich zu übernehmen).

ZUGANG VERWALTEN
------------------
Der Zugangscode ist in der Firebase-Konsole hinterlegt (console.firebase.google.com
→ Projekt "fabians-angel-homepage" → Authentication → Users). Dort lässt
sich das Passwort des einen gemeinsamen Nutzers jederzeit ändern, falls
gewünscht (z.B. wenn der Code doch mal an den falschen Leuten landet).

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
