---
title: Fang die Äpfel
description: In diesem Spiel fallen Äpfel vom Himmel, die du mit deiner Schüssel fangen solltest.
level: 1
img: ./img/titelbild.jpg
imgposition: center top
sprites: 3
scripts: 18
data: 2
aliases:
  - /trainingsanleitungen/scratch/scratch-fang-die-aepfel-v3.html
  - /trainingsanleitungen/scratch/scratch-fang-die-aepfel.html
---

In diesem Spiel fallen Äpfel vom Himmel, die du mit deiner Schüssel fangen solltest. Jeder gefangene Apfel bringt dir einen Punkt, jeder zu Boden gefallene Apfel kostet dich ein Leben. Versuch möglichst viele Äpfel mit den 10 Leben zu fangen.

## Schritt 1: Die drei Bühnenbilder anlegen

:::bild{breite=8}
![Bühnenbild vor dem Start anlegen](img/buehne_vor_spiel_scaled.jpg)

Dieses Spiel verwendet drei verschiedene Hintergrundbilder (Bühnenbilder). Eines vor Spielstart, eines während des Spiels und ein drittes sobald das Spiel zu Ende ist.

Zuerst leg ein neues Bühnenbild an, das vor dem Spielstart verwendet wird und etwa wie das folgende aussieht. Unter dem Text "Start" platzieren wir später den Startknopf.
:::

:::bild{breite=8}
![Bühnenbild während des Spiels anlegen](img/buehne_waehrend_spiel_scaled.jpg)

Als nächstes benötigst du ein Bühnenbild, das während des Spiels verwendet wird. Welches Bild/Foto du verwendest ist egal, wichtig ist nur der einfärbige Balken am unteren Rand des Bühnenbilds. Diesen Balken benötigen wir um zu erkennen ob ein Apfel auf den Boden gefallen ist.
:::

:::bild{breite=8}
![Bühnenbild nach dem Spiel anlegen](img/buehne_nach_spiel_scaled.jpg)

Als drittes und letztes Hintergrundbild brauchst du noch ein Bühnenbild, das angezeigt wird sobald das Spiel zu Ende ist. Unter dem Text "Neustart" bauen wir später den Knopf zum Neustarten des Spiels ein.
:::

## Schritt 2: Die beiden Variablen anlegen

:::bild{breite=4}
![Variablen anlegen](img/variablen_scaled.jpg)

Damit sich dein Spiel den aktuellen Punktestand und die noch vorhandenen Leben merken kann, benötigst du die beiden Variablen "Leben" und "Punkte". Beide Variablen müssen für alle Figuren verfügbar sein. Setze das Häkchen neben den beiden Variablen damit sie im Spiel angezeigt werden.
:::

## Schritt 3: Die drei Spielfiguren erzeugen

:::bild
![Figuren anlegen](img/figuren.jpg)

Das Spiel benötigt drei Figuren: Eine Schüssel, einen Apfel und den Startknopf. Lege die drei Figuren an. Du musst dich nicht an die vorgeschlagenen Figuren halten - sei kreativ!
:::

## Schritt 4: Den Startknopf programmieren

:::bild{breite=8}
![Scripte des Startknopfs](img/knopf_scaled.jpg)

Damit sich der Knopf wie ein Startknopf verhält, benötigt er folgende Scripte.
:::

## Schritt 5: Den Apfel programmieren

:::bild{breite=8}
![Scripte des Apfels](img/apfel_scaled.jpg)

Bei den Scripten des Apfels findest du einige (rosa) Blöcke aus der Kategorie "Meine Blöcke". Diese Blöcke verwendet man immer dann, wenn man dieselbe Folge an Blöcken an mehreren Stellen benötigt. Das hat den Vorteil, dass man bei Änderungen nur an einer Stelle die Änderung machen muss. Das hält deine Scripte übersichtlich und wartbar.

Deine eigenen Blöcke erstellst du, indem du die Kategorie "Meine Blöcke" auswählst und dann auf den Knopf "Neuer Block" klickst. Jetzt musst Du deinem Block nur noch einen Namen geben und die Blöcke dranhängen die ausgeführt werden sollen, sobald dein Block aufgerufen wird.

Im folgenden Bild siehst du die Scripte des Apfels. Die Klänge darin gibt es nicht in der Scratch-Bibliothek. Nimm stattdessen zum Beispiel *Coin* für einen gefangenen Apfel, *Oops* für einen verlorenen und *Cheer* für das Ende.
:::

## Schritt 6: Die Schüssel programmieren

:::bild{breite=8}
![Scripte der Schüssel](img/schuessel_scaled.jpg)

Damit du die Schüssel zum Fangen der Äpfel verwenden kannst, benötigt sie die folgenden Scripte.
:::

Jetzt ist dein Spiel bereit gespielt zu werden!

## Zusatzaufgaben

Dieses Spiel bietet viel Raum für eigene Ideen. Du könntest zum Beispiel ...

- den Apfel immer schneller werden lassen
- den Apfel nicht mehr gerade, sondern in einem Bogen herunterfallen lassen
- auch andere Früchte vom Himmel fallen lassen
- den Spielstand am Ende mit einer Animation anzeigen
