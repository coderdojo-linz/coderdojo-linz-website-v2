---
title: Sterne fangen
description: Springe hoch, um die herumfliegenden Sterne zu fangen.
level: 2
img: ./img/endgame.png
imgposition: center top
sprites: 3
scripts: 7
data: 3
aliases:
  - /trainingsanleitungen/scratch/scratch-sterne-fangen-v3.html
  - /trainingsanleitungen/scratch/scratch-sterne-fangen.html
---

Verwende die Pfeiltasten nach links und rechts um am Boden zu laufen und die Pfeiltaste nach oben um hochzuspringen. Fange so viele Sterne wie möglich.

Das Spiel basiert auf dem Spiel [Gravity!! von gilnz21](https://scratch.mit.edu/projects/63121636/).

## Figuren anlegen

1. :::bild
   ![Figur löschen](img/loeschen.png)

   Lösche als erstes die Figur Scratchy mit dem Namen *Sprite 1* indem du mit der rechten Maustaste darauf klickst. Im angezeigten Menü kannst du Scratchy löschen.
   :::

1. :::bild
   ![Bühnenbild anlegen](img/hintergrund.png)

   Klicke rechts unten auf *Hintergrund wählen* und suche dir ein Bühnenbild für dein Spiel aus.
   :::

1. :::bild
   ![Pico hinzufügen](img/pico.png)

   Füge eine Figur hinzu, die die Sterne fangen soll. In diesem Beispiel haben wir Pico ausgewählt. Passe die Größe der Figur an, so dass sie gut in dein Bühnenbild passt.

   Klicke dann unter der Bühne auf das Feld *Richtung* und wähle den Drehtyp *links-rechts* (das mittlere Symbol). Sonst läuft Pico nach links kopfüber.
   :::

1. :::bild
   ![Stern hinzufügen](img/stern.png)

   Füge eine Figur für die zu fangenden Sterne hinzu.
   :::

1. :::bild
   ![Untergrund hinzufügen](img/untergrund.png)

   Male eine Figur für den Untergrund, auf dem Pico herumlaufen und springen kann.
   :::

## Daten

1. :::bild{breite=4}
   ![Daten](img/daten.png)

   Wir brauchen für das Spiel drei Informationen: die Punkte des Spielers, die Schwerkraft beim Springen und die Zeit. Lege dafür drei Variablen mit den Namen *Punkte*, *Schwerkraft* und *Zeit* an. Alle Variablen gelten für alle Figuren.
   :::

## Code für Pico

1. :::bild{breite=8}
   ![Spiel starten](img/code-pico-1.png)

   Wenn das Spiel gestartet wird, setze die Anzahl der Punkte auf 0 und die Zeit auf 20.
   Jede Sekunde muss der Wert für die Zeit um 1 reduziert werden. Wenn die Zeit abgelaufen ist, sende eine Nachricht *SpielVorbei* an alle, stoppe die anderen Skripte und sage dem Spieler, wie viele Punkte er erreicht hat.
   :::

1. :::bild{breite=5}
   ![Pico nach links und rechts bewegen](img/code-pico-2.png)

   Mit den Pfeiltasten nach links und rechts, soll Pico nach links und rechts laufen, solange er kein Hindernis berührt. Ein Hindernis wird durch die grüne Farbe erkannt.
   :::

1. :::bild{breite=5}
   ![Pico springen lassen](img/code-pico-3.png)

   Mit der Pfeiltaste nach oben kann Pico springen, um mehr Sterne zu erwischen.
   :::
  
## Code für den Stern

1. :::bild{breite=7}
   ![Code Stern](img/code-stern-1.png)

   Beim Starten des Spiels verstecke gleich den Stern und erzeuge einen ersten Klon. Wenn ein neuer Klon entsteht, warte kurz, dann zeige den Stern und bewege ihn dann zufällig herum.
   :::

1. :::bild{breite=4}
   ![Code Stern](img/code-stern-2.png)

   Wenn ein neuer Klon entsteht, warte bis dieser von Pico berührt wird. Dann erhöhe die Punkte um eins, erzeuge einen neuen Klon und lösche den alten.
   :::

1. :::bild{breite=4}
   ![Code Stern](img/code-stern-3.png)

   Wenn die Nachricht "SpielVorbei" gesendet wird, stoppe alle Skripte und lösche den Klon.
   :::

## Weitere Ideen

* Füge eine Highscore Liste ein.
* Baue mehrere Levels.
* Baue einen Hintergrund, der zufällig generiert wird.

## Herunterladen

Du kannst das fertige Projekt unter [sterne-fangen.sb3](Sterne-fangen.sb3) herunterladen.
