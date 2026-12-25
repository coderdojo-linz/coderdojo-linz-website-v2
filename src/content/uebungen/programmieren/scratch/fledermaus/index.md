---
title: Fledermaus-Quiz
description: In diesem Quiz musst du beweisen, was du alles über Fledermäuse weißt. Nach einer Idee von Verena Straßer.
level: 1
img: ./img/fertiges-spiel.png
imgposition: center top
sprites: 2
scripts: 10
data: 0
aliases:
  - /trainingsanleitungen/scratch/scratch-fledermaus-v3.html
  - /trainingsanleitungen/scratch/scratch-fledermaus.html
---

Hier erstellst du ein Quiz zum Thema *Fledermaus*. Wenn du viele Fragen richtig beantworten kannst, erhältst du einen Pokal.

## Bühnenbild auswählen

Als erstes legst du fest, wie dein Hintergrund aussehen sollte. Klicke rechts unten auf *Hintergrund wählen* und nimm für dieses Quiz das Bild *Mountain*.

## Figuren anlegen

Das Spiel besteht aus zwei Figuren: der Fledermaus und dem Pokal.

1. Lösche die Figur Scratchy (Figur1)

1. Füge die Figur Bat hinzu und ändere den Namen auf *Fledermaus*

1. Lade das [Bild für den Pokal](pokal.svg) herunter und speichere es auf deinem Computer. Du kannst den Pokal auch selbst malen. Lade dann dieses Bild als neue Figur in Scratch hoch. Ändere den Namen auf *Pokal* und die Größe auf 200.

## Skripte für die Fledermaus

1. :::bild{breite=4}
   ![Fledermausspiel](img/fledermaus-01.png)

   Zu Beginn des Spiels soll die Fledermaus verkehrt auf dem Ast hängen. Dazu setzen wir die Richtung auf -90 Grad und geben eine passende Position ein. Die Fledermaus soll sich zeigen, das Kostüm *bat-a* haben und die Größe 100.
   :::

1. :::bild{breite=4}
   ![Fledermausspiel](img/fledermaus-02.png)

   Die Fledermaus zählt beim Quiz auch mit, wie viele Fragen richtig bzw. falsch beantwortet wurden. Lege zwei neue Variablen für *richtig* und *falsch* an. Setze beide Variablen zu Beginn auf 0.
   :::

1. :::bild
   ![Fledermausspiel](img/fledermaus-03.png)

   Die Fledermaus beginnt nun die Fragen zu stellen. Die erste Frage könnte lauten: *Was macht die Fledermaus in der kalten Jahreszeit?*. Falls die Antwort richtig ist, nämlich Winterschlaf, dann wird die Variable *richtig* um 1 erhöht und die Fledermaus sagt, dass die Antwort richtig ist. Falls die Antwort falsch ist, wird die Variable *falsch* um 1 erhöht und die Fledermaus sagt *falsch*. Du kannst dazu auch passende Klänge abspielen. Wähle unter Klänge die beiden Klänge *Magic Spell* und *Oops* aus.
   :::

1. :::bild
   ![Fledermausspiel](img/fledermaus-04.png)

   Da die Fledermaus mehrere Fragen stellt, ist es langweilig jedes Mal diesen Code in Scratch zu bauen. Wir definieren daher einen eigenen Block dafür. Gehe dazu links im Menü zu *Meine Blöcke* und klicke auf *Neuer Block*. Den Block nennen wir *Frage stellen*. Da wir aber nicht immer die gleiche Frage und Antwort haben wollen, geben wir zwei Eingabefelder für Text hinzu. Das erste Eingabefeld nennen wir *Frage* und das zweite *Antwort*.
   :::

1. :::bild
   ![Fledermausspiel](img/fledermaus-05.png)

   Zu diesem Block geben wir die zuvor programmierte Fragestellung und setzen die Eingabefelder passend ein.
   :::

1. :::bild{breite=8}
   ![Fledermausspiel](img/fledermaus-06.png)

   Jetzt kannst du beliebige Fragen zum Thema Fledermaus stellen, indem du diesen Block verwendest.
   :::

1. :::bild
   ![Fledermausspiel](img/fledermaus-07.png)

   Hänge diese Blöcke unten an das Skript mit deinen Fragen an. Wenn du alle Fragen gestellt hast, wird die Punkteanzahl ausgewertet. Wenn mehr als 4 (von 6 Fragen) richtig beantwortet wurden, dann wird der Klang *Cheer* gespielt.
   Diesen Klang musst du wieder unter Klänge hinzufügen. Damit der Pokal jetzt erscheinen kann, senden wir eine Nachricht *gewonnen* an alle Figuren aus. Die Fledermaus gratuliert dem Sieger oder muntert den Spieler auf, wenn es nicht ganz geklappt hat.
   :::

1. :::bild{breite=4}
   ![Fledermausspiel](img/fledermaus-08.png)

   Zum Schluss lassen wir die Fledermaus noch in die Höhle fliegen. Auch diese Blöcke kommen ans Ende desselben Skripts. Dazu dreht sich die Fledermaus zuerst um 180 Grad. Die Fledermaus hat 4 verschiedene Kostüme, wenn wir sie mit etwas Pause zwischen diesen Kostümen wechseln lassen und bewegen, dann sieht es aus, als ob sie fliegt. Wir lassen sie dabei auch immer ein Stück kleiner werden und verstecken sie, wenn sie bei der Höhle ist.
   :::

## Skripte für den Pokal

1. :::bild{breite=4}
   ![Fledermausspiel](img/pokal-01.png)

   Zu Beginn ist der Pokal noch nicht sichtbar.
   :::

1. :::bild{breite=4}
   ![Fledermausspiel](img/pokal-02.png)

   Wenn der Spieler das Spiel gewonnen hat, dann kann sich der Pokal zeigen. Wir müssen nur noch eine passende Stelle dafür angeben.
   :::

## Weitere Ideen

* Erweitere das Spiel um zusätzliche Fragen.

* Baue das gleiche Spiel zur Übung nochmal, aber diesmal mit einem anderen Quiz-Thema.

## Herunterladen

Du kannst das fertige Projekt unter [Fledermaus-Quiz.sb3](Fledermaus-Quiz.sb3) herunterladen.
