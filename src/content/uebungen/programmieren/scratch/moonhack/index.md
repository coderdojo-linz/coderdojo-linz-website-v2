---
title: Moonhack
description: In diesem Spiel landest du auf dem Mond.
level: 1
img: ./img/endgame.png
imgposition: center top
sprites: 1
scripts: 8
data: 2
aliases:
  - /trainingsanleitungen/scratch/scratch-moonhack.html
---

In diesem Spiel musst du mit dem <em>Lunar Module</em> auf dem Mond landen. Aber Vorsicht, die Landung muss sanft sein und du hast nur eine begrenzte Menge an Raketentreibstoff.

Du kannst das fertige Spiel unter <a href="https://scratch.mit.edu/projects/236734138/" target="_blank">https://scratch.mit.edu/projects/236734138/</a> auch gleich ausprobieren.

## Downloads

<table class="table sushi-overview">
	<tr class="subtitle">
		<th>Figur</th>
		<th></th>
	</tr>
	<tr>
		<td>Hintergrund</td>
		<td><a href="img/backdrop1.png">Hintergrund downloaden</a></td>
	</tr>
	<tr>
		<td>Lunar Module</td>
		<td><a href="img/Lunar_Module.sprite2">Figur downloaden</a></td>
	</tr>
</table>

## Einleitung

Am 20. Juli 1969 erreichten die ersten Menschen mit der [Mondlandefähre (Englisch *Lunar Module*)](https://de.wikipedia.org/wiki/Mondlandef%C3%A4hre) den Mond. Das Raumschiff zu landen war nicht einfach. Der Pilot, [Neil Armstrong](https://de.wikipedia.org/wiki/Neil_Armstrong), musste eine sanfte Landung schaffen, um einen Crash zu verhindern. Er hatte aber nur eine begrenzte Menge Treibstoff zur Verfügung, um die Fähre abzubremsen.

In dieser Übung programmierst du einen Simulator für die Landung auf dem Mond mit der Mondlandefähre.

## Bühne und Figuren anlegen

1. :::bild
   ![Bühnenbild auswählen](img/buehnenbild.png)

   Zuerst suchen wir uns ein cooles Bühnenbild aus. Wir haben für dich eines vorbereitet. Du kannst es [hier herunterladen](img/backdrop1.png) und anschließend in Scratch rechts unten bei *Hintergrund wählen* mit *Hintergrund hochladen* einfügen.
   :::

2. :::bild
   ![Scratchy löschen](img/scratchy-loeschen.png)

   Als nächstes lösche die Figur "Scratchy" mit dem Namen *Figur 1*, indem du mit der rechten Maustaste darauf klickst und *Löschen* auswählst.
   :::

3. :::bild
   ![Figur hinzufügen](img/figur.png)

   Jetzt fügen wir die Figur für die Mondlandefähre ein. Du kannst sie [hier herunterladen](img/Lunar_Module.sprite2) und anschließend in Scratch bei *Figur wählen* mit *Figur hochladen* einfügen.
   :::

4. :::bild{breite=4}
   ![Kostüme und Klänge](img/kostueme-klaenge.png)

   Beachte, dass unsere Figur mehrere Kostüme und Klänge enthält. Zum Beispiel gibt es ein eigenes Kostüm für den Crash und einen Klang für den Düsenantrieb. Schau dir die Kostüme an und höre dir die Klänge an. Wir werden sie später in das Spiel einbauen.

   Die Computergrafik für unser Spiel ist fertig, jetzt geht's ans Programmieren der Skripte.
   :::

## Spielbeginn

:::bild{breite=4}
![Spielbeginn](img/spielbeginn.png)

Wenn das Spiel durch Klicken auf die grüne Flagge startet, soll die Mondlandefähre oben in der Mitte des Bühnenbildes erscheinen. Außerdem möchten wir das Standardkostüm ohne Crash oder Düsenantrieb verwenden.
:::

## Variable

:::bild
![Variable](img/variable.png)

Die Geschwindigkeit, mit der die Mondlandefähre nach unten gleitet, ist nicht immer gleich. Durch die [Gravitation](https://de.wikipedia.org/wiki/Gravitation) nimmt die Geschwindigkeit zu. Wenn man die Düsen zündet, nimmt sie ab. Daher brauchen wir eine *Variable* mit Namen *Geschwindigkeit*, um die Geschwindigkeit der Mondlandefähre zu speichern.
:::

## Mondgravitation simulieren

:::bild{breite=4}
![Gravitation](img/gravitation.png)

Wir verwenden eine *Schleife* um etwas zu wiederholen, bis die Mondlandefähre den unteren Rand des Bühnenbildes erreicht hat.<br/>

Als nächstes fügen wir Code hinzu, der die Geschwindigkeit simuliert, mit der die Mondlandefähre in Richtung Mond fällt. Wusstest du, dass die Gravitation auf dem Mond nur 0.16-mal so stark ist wie auf der Erde?
:::

## Antrieb zünden

:::bild{breite=4}
![Antrieb zünden](img/antrieb-zuenden.png)

Um die Mondlandefähre abzubremsen, muss man den Raketenantrieb zünden. Damit kann man die Geschwindigkeit, mit der man sich dem Mond nähert, reduzieren.
:::

Super, du hast Level 1 geschafft. Probiere das Spiel aus.

## Crash oder sichere Landung?

:::bild{breite=4}
![Landung](img/landung.png)

Die Mondlandefähre erreicht schon den Mond. Jetzt müssen wir prüfen, ob es wegen zu hoher Landegeschwindigkeit einen Crash gibt oder es sich um eine sichere Landung handelt.

Wir verwenden eine *Bedingung* um zu prüfen, ob die Geschwindigkeit höher als 2m/s beim Aufsetzen am Mond war. Falls ja, ist unsere Mondlandefähre kaputt. Ansonsten melden wir eine erfolgreiche Landung.
:::

Gratulation, Level 2 ist erledigt. Probiere, ob du erfolgreich am Mond landen kannst.

## Treibstoff

:::bild
![Treibstoff](img/treibstoff.png)

Es wäre schön, wenn wir immer beliebig viel Treibstoff verfügbar hätten. Unsere Mondlandefähre hat das - genauso wie Neil Armstrong - natürlich nicht. Machen wir unseren Mondlandesimulator realistischer, indem wir die Menge an Treibstoff limitieren.

Lege als erstes eine weitere Variable namens *Treibstoff* an.<br/>

Wir setzen den verfügbaren Treibstoff auf 20 und ziehen 1 ab wenn man den Antrieb zündet. Der Antrieb funktioniert nur so lange, wie man Treibstoff zur Verfügung hat.
:::

Gratulation, dein Moonhack-Spiel ist fertig. Kannst du trotz Treibstofflimit am Mond landen?

## Erweiterungen

Sicher hast du noch eine Menge Ideen, um das Mondlande-Spiel zu verbessern. Ein paar Vorschläge:

* Ermögliche es, dass man die Mondlandefähre nach links und rechts bewegen kann.
* Erlaube die Landung nur in einem gewissen Bereich am Mond.
* Wechsle das Kostüm kurz auf *thrusters* und spiele den Klang *thrusters* wenn man den Antrieb zündet.

## Ausprobieren

Du kannst das fertige Projekt unter [https://scratch.mit.edu/projects/236734138/](https://scratch.mit.edu/projects/236734138/) ausprobieren.
