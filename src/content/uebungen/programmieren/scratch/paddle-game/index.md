---
title: Paddle Game
description: In dieser Übung baust du ein kleines Spiel, indem du versuchst, einen Ball mit einem Schläger in der Luft zu halten.
level: 1
img: ./img/endgame.png
imgposition: center bottom
sprites: 3
scripts: 9
data: 2
aliases:
  - /trainingsanleitungen/scratch/scratch-paddle-game-v3.html
  - /trainingsanleitungen/scratch/scratch-paddle-game.html
---

## Bühne und Figuren anlegen

1. :::bild
   ![Bühnenbild und Figuren anlegen](img/background.png)

   Als erstes legst du fest, wie dein Spielfeld aussehen soll. Wir brauchen die Bühne, hier der Strand, einen Ball, einen Schläger und einen Bereich, der markiert, wo der Ball im *Out* ist. Wenn du ein neues Projekt startest, siehst du eine weiße Bühne mit Scratchy, der Katze. Klicke als erstes rechts unten auf *Hintergrund wählen* und suche dir einen Hintergrund aus.
   :::

![Bühnenbild und Figuren anlegen](img/bühne-wählen.png)

2. :::bild
   ![Figur löschen](img/löschen.png)

   Als nächstes lösche die Figur Scratchy mit dem Namen *Sprite 1* indem du mit der rechten Maustaste darauf klickst. Im angezeigten Menü kannst du Scratchy löschen.
   :::

3. :::bild
   ![Figur hinzufügen](img/neue-figur.png)

   Jetzt brauchen wir einen Ball und einen Schläger. Rechts unten findest du den Knopf *Figur wählen*, mit dem du neue Figuren hinzufügen kannst. Bei Thema *Sport* findest du verschiedene Bälle. Wähle einen davon aus.
   :::

4. :::bild
   ![Figur zeichnen](img/figur-malen.png)

   Als nächstes ist der Schläger dran. Diesen malen wir selbst. Dafür führst du deine Maus zuerst auf das Feld *Figur wählen*, darüber siehst du nun neue Felder. Klicke auf das Feld *Malen* und du bekommst links eine Zeichenfläche.
   :::

5. :::bild
   ![Schläger zeichnen](img/how-to-draw.png)

   Male ein einfaches Rechteck, das den Ball daran hindern wird, am Boden aufzuschlagen. Du brauchst dazu das Werkzeug um Rechtecke zu malen. Wenn du das Rechteck gemalt hast, wähle noch eine schöne Füllfarbe aus. Danach kannst du es im rechten Bereich auf der Bühne verschieben. Verschiebe es in den unteren Bereich der Bühne, aber nicht ganz nach unten. Hier brauchen wir noch ein wenig Platz für den Bereich, in dem der Ball im *Out* ist.
   :::

6. :::bild
   ![Out](img/how-it-should-look.png)

   Jetzt brauchst du noch den *Out* Bereich. Dafür malst du eine weitere Figur - ein Rechteck in einer anderen Farbe. Das Rechteck muss so breit wie der ganze Zeichenbereich sein. Das Rechteck schiebst du dann auf der Bühne ganz nach unten.
   :::

7. :::bild
   ![Figuren benennen](img/name.png)

   Damit du später die Figuren leichter verwenden kannst, gib ihnen Namen wie *Schlaeger* und *Out* anstelle von *Sprite 1* und *Sprite 2*. Du kannst den Namen unter der Bühne neben dem Wort Figur im Namensfeld ändern.
   :::

## Schläger nach links und rechts bewegen

1. :::bild
   ![Schläger bewegen](img/schläger-code-1.png)

   Damit du den Ball in der Luft halten kannst, musst du den Schläger nach links und rechts bewegen können. Verwende dazu das Ereignis *Wenn Taste ... gedrückt*. Du kannst einmal *Pfeil nach links* und einmal *Pfeil nach rechts* auswählen. Wird der *Pfeil nach links* gedrückt, setze die Richtung auf -90 Grad. Das bedeutet der Schläger bewegt sich nach links. Dann bewege ihn 15 Schritte. Für den *Pfeil nach rechts* setze die Richtung stattdessen auf 90 Grad. Damit der Schläger nicht am linken oder rechten Rand verschwindet, kannst du prüfen, ob die *x-Position* des Schlägers noch nicht zu klein oder groß ist, bevor du den Schläger bewegst. Wenn du jetzt die Pfeiltasten nach links oder rechts drückst, bewegt sich der Schläger. Beim Start des Spiels soll der Schläger in der Mitte sein. Verwende dafür den Block *Wenn Fahne angeklickt* und setze die x-Position des Schlägers auf 0.
   :::

## Ball herumhüpfen lassen

Lege zuerst unter *Variablen* zwei neue Variablen an, die für alle Figuren gelten: *Tempo* bestimmt, wie schnell der Ball fliegt. *Treffer* zählt, wie oft du den Ball erwischt hast.

1. :::bild{breite=4}
   ![Ball bewegen](img/ball-code-1.png)

   Als nächstes kannst du den Ball bewegen. Wenn das Spiel gestartet wird, soll der Ball in die Mitte des Spielfelds gesetzt werden. Dazu setzt du die x- und y-Position auf 0. Setze außerdem die Richtung auf 0 - das heißt der Ball bewegt sich nach oben. Dann kannst du die Bewegung starten. Wiederhole dazu drei Blöcke: *gehe Tempo er Schritt* (ziehe dafür die Variable *Tempo* in das weiße Feld), *pralle vom Rand ab* - damit wechselt der Ball die Richtung, wenn er den Rand erreicht und *warte 0.05 Sek.* - damit bewegt er sich nicht zu schnell. Damit sich schon jetzt etwas bewegt, hole dir unter *Variablen* den Block *setze Tempo auf*, trage 10 ein und klicke ihn einmal an. Wenn du dann das Skript startest, pendelt der Ball zwischen dem oberen und unteren Rand der Bühne. Den Schläger ignoriert er aber noch.
   :::

2. :::bild
   ![Schläger berühren](img/ball-code-2.png)

   Um die Richtung des Balls zu ändern, wenn er den Schläger berührt, brauchst du einen weiteren Block, der beim Start des Spiels ausgeführt wird. Hier wird fortlaufend geprüft, ob der Ball gerade den Schläger berührt. Wenn ja, wird die Richtung auf einen zufälligen Wert zwischen -40 und 40 geändert. Die Richtung 0 Grad bedeutet gerade nach oben. Ein Wert zwischen -40 und 40 sagt aus, dass der Ball gerade nach oben oder aber auch etwas links oder rechts davon fliegt. Dann warte, bis der Ball den Schläger nicht mehr berührt, bevor der Block weiter ausgeführt wird.
   :::

3. :::bild
   ![Ball startcode](img/ball-code-4.png)

   Damit sich der Ball auch bewegt, muss er natürlich auch eine Geschwindigkeit haben. Die Geschwindigkeit erhöhen wir alle 5 Sekunden ein wenig, damit das Spiel interessanter wird.
   :::

4. :::bild
   ![Out erkennen](img/ball-code-3.png)

   Als letztes musst du noch erkennen, wann der Ball den Out-Bereich berührt. Dann ist das Spiel vorbei.
   :::

![Game over](img/game-over.png)

## Weitere Ideen

* Steuere den Schläger mit der Maus statt mit der Tastatur.
* Bringe nach einiger Zeit einen weiteren Ball ins Spiel.

## Herunterladen

Du kannst das fertige Projekt unter [paddle-game.sb3](paddle-game-new.sb3) herunterladen.
