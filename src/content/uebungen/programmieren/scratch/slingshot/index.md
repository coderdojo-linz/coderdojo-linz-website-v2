---
title: Affe füttern
description: Wirf dem Affen mit der Steinschleuder Bananen zu. Drücke die Leertaste, um die Steinschleuder zu laden. Je länger du drückst, desto mehr wird die Steinschleuder gespannt und desto weiter wirfst du.
level: 2
img: ./img/endgame.png
imgposition: center bottom
sprites: 4
scripts: 7
data: 7
aliases:
  - /trainingsanleitungen/scratch/scratch-slingshot-v3.html
  - /trainingsanleitungen/scratch/scratch-slingshot.html
---

## Figuren anlegen

1. :::bild
   ![Figur löschen](img/loeschen.png)

   Lösche als erstes die Figur Scratchy mit dem Namen *Sprite 1* indem du mit der rechten Maustaste darauf klickst. Im angezeigten Menü kannst du Scratchy löschen.
   :::

1. :::bild
   ![Bühnenbild anlegen](img/buehne.png)

   Wähle oder male ein Bühnenbild und die Figuren für die Steinschleuder, die Bananen, den Affen und das Gummiband an. Lege das Gummiband mit dem Pinsel an. Wir brauchen hier keine Figur auszuwählen, da wir das Gummiband später mit Hilfe eines Codeblockes zeichnen werden.
   :::

## Daten

1. :::bild{breite=4}
   ![Daten](img/daten.png)

   Wir brauchen für das Spiel verschiedene Variablen:

   | Variable | Erklärung |
   |----|----|
   | *Geschwindigkeit* | gibt an, wie schnell die Banane abgeschossen wird und damit auch wie weit sie fliegt |
   | *MaxGeschwindigkeit* | sie gibt an, wie weit die Steinschleuder maximal geladen werden kann |
   | *Winkel* | der Winkel, in dem die Banane geworfen wird, wir verwenden hier 45° |
   | *bereit* | gibt an, ob die Steinschleuder gerade bereit für einen Wurf ist |
   | *t* | die vergangene Zeit während des Wurfs |
   | *x0* | die x-Position der Banane am Beginn des Wurfs |
   | *y0* | die y-Position der Banane am Beginn des Wurfs |

   Alle Variablen gelten für alle Figuren.
   :::

## Skripte für das Gummiband

:::hinweis
Die Malstift-Blöcke musst du erst dazuholen: Klicke ganz unten links auf *Erweiterung hinzufügen* und wähle *Malstift*.
:::

:::bild{breite=8}
![Spiel starten](img/code-gummi.png)

Das Gummiband enthält unter Kostüme nur ein leeres Kostüm. Wenn die Steinschleuder geladen ist, malen wir mit dem Stift das Gummiband. Es muss vom linken Rand der Steinschleuder zur Banane und zurück zum rechten Rand der Steinschleuder gespannt werden.
:::
  
## Skripte für die Banane

:::bild
![Code](img/code-banane-1.png)

Die Banane wird beim Drücken der Leertaste in der Steinschleuder eingespannt. Je länger man drückt, desto weiter wird die Banane zurückgezogen. So fliegt sie dann weiter. **Tipp:** Im Vergleich *Geschwindigkeit < 100* kannst du statt der Zahl 100 deine Variable *MaxGeschwindigkeit* einsetzen.
:::

![Code](img/code-banane-2.png)

:::bild{breite=9}
![Code](img/code-banane-3.png)

Wenn man die Leertaste loslässt, wird die Banane abgefeuert. Hier kommt jetzt der wirklich spannende Teil. Du musst die Flugbahn der Banane berechnen.
:::

## Weitere Ideen

* Mach den Winkel mit den Pfeiltasten veränderbar.

## Herunterladen

Du kannst das fertige Projekt unter [steinschleuder.sb3](sling-shot.sb3) herunterladen.
