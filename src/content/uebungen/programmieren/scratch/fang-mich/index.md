---
title: Fang Mich
description: In diesem Spiel musst du versuchen, dem Haifisch zu entkommen. Schaffst du es?
level: 1
weight: 4
img: ./endgame.png
imgposition: center bottom
sprites: 2
scripts: 8
data: 0
aliases:
  - /trainingsanleitungen/scratch/scratch-fang-mich-v3.html
  - /trainingsanleitungen/scratch/scratch-fang-mich.html
---

## Bühne und Figuren anlegen

1. :::bild{breite=7}
   ![Bühnenbild auswählen](img/01-background.png)

   Als erstes legst du fest, wie dein Spielfeld aussehen soll. Wir brauchen zuerst das Aquarium, in dem die Fische schwimmen. Klicke rechts unten auf *Hintergrund wählen* und suche dir ein Bild aus, zum Beispiel *Underwater 1*.
   :::

1. :::bild{breite=7}
   ![Figur löschen](img/02-delete-scratchy.png)

   Als nächstes lösche die Figur Scratchy mit dem Namen *Sprite 1* indem du mit der rechten Maustaste darauf klickst.
   Im angezeigten Menü kannst du Scratchy löschen.
   :::

1. :::bild{breite=7}
   ![Figuren hinzufügen](img/03-fish.png)

   Jetzt brauchen wir einen Haifisch sowie einen Fisch, mit dem wir dem Haifisch entkommen wollen. Klicke dazu auf *Figur wählen* und füge einen Fisch sowie einen Haifisch dazu. Nimm als Haifisch die Figur *Shark*. Bei *Shark 2* heißen die Kostüme anders als in dieser Anleitung. Natürlich können es auch andere Figuren sein, zum Beispiel ein Käfer, der dem Vogel davonfliegt oder eine Person, die dem Löwen davonläuft.

   Der Fisch ist noch so groß wie der Haifisch. Wähle ihn aus und trage unter der Bühne im Feld *Größe* eine kleinere Zahl ein, zum Beispiel 50.
   :::

1. :::bild{breite=7}
   ![Figuren benennen](img/07-rename.png)

   Damit du später die Figuren leichter verwenden kannst, gib ihnen Namen wie *Hai* und *Fisch*. Du kannst den Namen von Figuren ändern, indem du unter der weißen Leinwand rechts neben dem Wort Figur auf das Namensfeld klickst und den neuen Namen eingibst.
   :::

## Fisch bewegen

:::bild
![Fisch bewegen](img/08-move-fish.png)

Damit du den Fisch bewegen kannst, muss er nach links und rechts sowie oben und unten bewegt werden können.

  * Wähle zuerst den Fisch aus, damit er violett umrandet ist.
  * Im Tab *Skripte* kannst du deinen Fisch nun bewegen. Verwende das Ereignis *Wenn Taste ... gedrückt* unter *Ereignisse*.
  * Verknüpfe es jeweils mit einer Drehung *setze Richtung auf ...* unter *Bewegung*, damit der Fisch in die richtige Richtung schaut.
  * Außerdem brauchen wir *gehe ...er Schritt*, um den Fisch zu bewegen.
    * Für *Pfeil nach oben* gedrückt: Richtung 0 Grad, gehe 10er-Schritte.
    * Für *Pfeil nach unten* gedrückt: Richtung 180 Grad, gehe 10er-Schritte.
    * Für *Pfeil nach rechts* gedrückt: Richtung 90 Grad, gehe 10er-Schritte.
    * Für *Pfeil nach links* gedrückt: Richtung -90 Grad, gehe 10er-Schritte.

Je größer die Schrittanzahl, desto schneller ist dein Fisch.
:::

## Haifisch bewegen

:::bild
![Haifisch bewegen](img/09-move-shark.png)

Jetzt soll der Haifisch im Aquarium herumschwimmen.

  * Wähle dazu den Haifisch aus, damit er violett umrandet ist.
  * Im Tab *Skripte* kannst du den Haifisch nun bewegen.
  * Unter *Ereignisse* wähle *Wenn ... angeklickt*.
  * Anschließend wähle *wiederhole fortlaufend* bei *Steuerung* aus.
  * Bewege den Haifisch mit *gehe 30er-Schritt*, *warte 0.1 Sek.* (Hinweis: Scratch akzeptiert nur einen Punkt als Kommazeichen), *pralle vom Rand ab* und *drehe dich um ... Grad*
  * Um etwas mehr Zufall reinzubringen, nimm im Menü *Operatoren* den Block *Zufallszahl von 1 bis 10* und ziehe ihn an die Stelle der 15 Grad.
:::

## Fisch fangen

1. :::bild{breite=5}
   ![Fisch wird berührt](img/10-touch-fish.png)

   Wenn der Haifisch den Fisch berührt, soll der Fisch ausgeblendet und wieder ins linke obere Eck gesetzt werden.

     * Wähle dazu den Fisch aus, damit er violett umrandet ist.
     * Im Tab *Skripte* kannst du den Fisch verschwinden lassen, sobald er den Haifisch berührt.
     * Unter *Ereignisse* wähle *Wenn ... angeklickt*.
     * Setze den Fisch an Position -230 und 170 mittels *gehe zu x: -230, y: 170*, um den Fisch ins linke obere Eck zu setzen, und *zeige dich*.
     * Falls jetzt der Hai berührt wird (*Steuerung* *falls ... dann*), dann *sende "berührt" an alle*, *verstecke dich*, *warte 5 Sekunden*, *zeige dich*, und gehe wieder ins linke obere Eck mit *gehe zu x: -230, y: 170*. Anschließend sage *Willkommen zurück* für 2 Sekunden.
   :::

2. :::bild
   ![Hai wird berührt](img/11-touch-shark.png)

   Wenn der Haifisch den Fisch berührt, soll er zwei mal schnappen und das Spiel "Game Over" sein.

     * Wähle dazu den Haifisch aus, damit er violett umrandet ist.
     * Im Tab *Skripte* kannst du den Haifisch "Game Over" sagen lassen.
     * Unter *Ereignisse* wähle *Wenn ich ... empfange*, der Hai reagiert somit auf die vom Fisch ausgelöste Nachricht.
     * Anschließend wähle *wiederhole 2 mal* bei *Steuerung* aus.
     * Um den Haifisch schnappen zu lassen, gibt es unter *Aussehen* verschiedene Varianten des Hais. Füge folgende Blöcke in den Wiederhol-Block: *wechsle zu Kostüm b*, *warte 0.3 Sek.*, *wechsle zu Kostüm a*, *warte 0.3 Sek.*
     * Und um den Haifisch "Game over" sagen zu lassen, füge einen neuen *Wenn ich ... empfange* Block hinzu und *sage "Game Over!" für 4.5 Sekunden*.
   :::

## Weitere Ideen

* Mach das Spiel schwieriger, indem du einen zweiten, langsameren Haifisch dazu gibst.
* Baue eine Uhr ein, um zu sehen, wie lange du dem Haifisch entkommen kannst.
* Steuere den Fisch mit der Maus anstatt der Tastatur.

## Herunterladen

Du kannst das fertige Projekt unter [fang-mich.sb3](fang-mich.sb3) herunterladen.
