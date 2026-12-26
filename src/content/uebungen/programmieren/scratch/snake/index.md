---
title: Snake
description: Lass die Schlange die Äpfel aufsammeln aber berühre nicht den Rand und verwickle dich nicht, wenn die Schlange länger wird.
level: 2
img: ./img/snake.png
imgcover: false
sprites: 3
scripts: 13
data: 2
aliases:
  - /trainingsanleitungen/scratch/scratch-snake-v3.html
  - /trainingsanleitungen/scratch/scratch-snake.html
---

Steuere die Schlange, um die Äpfel aufzusammeln. Aber pass auf, dass du nicht den Rand berührst und auch keinen Knoten in die Schlange machst, wenn sie länger wird.

## Bühne & Figuren

:::bild
![Bühne mit Schlange und Apfel](img/buehne.png)

Das Spiel besteht aus drei Figuren: der Schlange, dem Apfel und einer Nachricht, wenn das Spiel zu Ende ist. Für dieses Spiel brauchen wir kein Bühnenbild. Du kannst es einfach weiß lassen. Die Schlange besteht aus zwei Kostümen: Kopf und Körper. Der Kopf und der Körper der Schlange dürfen nicht größer als 20 sein. Nur die Zunge beim Kopf darf das überschreiten. Am besten, du malst zuerst den Körper mit einer Größe von 20, kopierst diesen dann für den Kopf und fügst Augen und eine Zunge hinzu. Beachte auch, dass der Körper eine andere Farbe als der Kopf haben muss.
:::

:::bild{breite=3}
![Die zwei Kostüme der Schlange](img/schlange.png)

[Figur Schlange downloaden](Schlange.sprite2)
:::

:::bild{breite=3}
![Der Apfel](img/apfel.png)

Der Apfel braucht nur ein Kostüm. Damit er von der Schlange nur erwischt wird, wenn diese sich genau über dem Apfel befindet, darf auch der Apfel nicht größer als 20 sein.
Du kannst den Apfel selber malen, oder du verwendet den Apfel aus der Scratch Figurenbibliothek.

[Figur Apfel downloaden](Apfel.sprite2)
:::

:::bild{breite=3}
![Game Over](img/gameover.png)

Dann brauchst du noch eine Figur für die *Game Over* Meldung (Englisch für *das Spiel ist aus*), die angezeigt wird, wenn der Spieler verloren hat.

[Figur SpielZuEnde downloaden](SpielZuEnde.sprite2)
:::

## Daten

:::bild{breite=4}
![Variablen](img/daten.png)

Damit sich die Schlange bewegen kann, müssen wir zwei Informationen speichern: die Länge der Schlange und wie lange jeder Teil der Schlange auf einer Position bleibt. Lege dafür zwei Variablen mit den Namen *DauerProPosition* und *Länge* an, die für alle Figuren zur Verfügung stehen.
:::

## Code für die Schlange

1. :::bild{breite=4}
   ![Bewege die Schlange](img/Code-Schlange-1.png)

   Zeige als erstes den Kopf der Schlange in der Mitte der Bühne an und lass sie nach rechts schauen. Dann setze die Werte für die Daten Länge auf 5 und für DauerProPosition auf 0.2. Dann lass die Schlange fortlaufend 20iger Schritte gehen, warte für DauerProPosition Sekunden und erzeuge dann einen Klon. Der Klon wird später der Körper der Schlange.
   :::


2. :::bild{breite=4}
   ![Mache den Klon zum Körper der Schlange](img/Code-Schlange-2.png)

   Mache den Klon zum Körper der Schlange indem du das Kostüm auf Körper wechselst. Zeige den Klon so lange an, wie die Schlange lang ist: *Länge* mal *DauerProPosition* Sekunden. Wenn die Schlange eine Länge von 3 hat, dann wird der Klon für 3 * 0.2 Sekunden = 0.6 Sekunden angezeigt. Wenn die Schlange schon eine Länge von 10 hat, dann wird der Klon für 10 * 0.2 Sekunden = 2 Sekunden angezeigt. Lösche dann den Klon.
   :::

3. :::bild{breite=4}
   ![Ändere die Richtung der Schlange](img/Code-Schlange-3.png)

   Ändere mit den Pfeiltasten die Richtung der Schlange.
   :::

4. :::bild{breite=4}
   ![Erhöhe die Geschwindigkeit](img/Code-Schlange-4.png)

   Mach die DauerProPosition alle 10 Sekunden um 0.02 kleiner. Wenn die Schlange weniger lang an einer Position verweilt wird sie schneller.
   :::

5. :::bild{breite=4}
   ![Erkenne wann das Spiel vorbei ist](img/Code-Schlange-5.png)

   Das Spiel ist vorbei, wenn die Schlange entweder den Rand berührt oder wenn die Zunge der Schlange (rot) ihren Körper (grün) berührt. Sende dann die Nachricht *Verloren*.
   :::

6. :::bild{breite=4}
   ![Stoppe alle Skripte](img/Code-Schlange-6.png)

   Wenn die Nachricht *Verloren* versandt wurde, stoppe alle Skripte und setze die Schlange wieder auf die Anfangsposition.
   :::


## Skripte für den Apfel

1. :::bild
   ![Code Apfel](img/Code-Apfel-1.png)

   Der Apfel muss zwei Aufgaben erfüllen: er muss eine Position finden, an der sich die Schlange gerade nicht befindet und er muss erkennen, wenn er von der Schlange berührt wird.

   * Zeige den Apfel als erstes an und setze ihn auf die Position x: 20, y: 0.
   * Dann wiederhole fortlaufend folgende Schritte:
       * Finde eine Position, an der sich die Schlange gerade nicht befindet.
       * Generiere dazu Zufallszahlen, die ein Vielfaches von 20 sind. Wir bewegen die Schlange in 20iger Schritten, daher sollte auch der Apfel auf einem Vielfachen von 20 platziert sein.

   * Wiederhole das Generieren der Zufallszahlen solange, bis du eine Position findest, an der die Schlange gerade nicht berührt wird.
   * Dann warte bis der Apfel von der Schlange berührt wird.
   * Spiele einen Klang ab und mach die Schlange um einen Körperteil länger.
   * Dann beginne wieder von vorne und suche eine neue Position für den Apfel.
   :::


## Skripte für SpielZuEnde

1. :::bild{breite=4}
   ![Gameover](img/Code-Gameover-1.png)

   Die Figur SpielZuEnde wird erst angezeigt, wenn du mit der Schlange entweder den Rand oder die Schlange selbst berührst.

   * Beim Start des Spiels verstecke die Figur SpielZuEnde und setze sie in die Mitte der Bühne.
   * Wenn du die Nachricht *Verloren* empfängst, zeige die Figur an und spiele einen Klang. Nach drei Sekunden kannst du die Figur wieder verstecken und alle Skripte stoppen.
   :::

## Weitere Ideen

* Zähle mit, wie viele Äpfel du erwischst, bevor die Schlange zu lange wird.

## Herunterladen

Du kannst das fertige Projekt unter [snake.sb3](snake.sb3) herunterladen.
