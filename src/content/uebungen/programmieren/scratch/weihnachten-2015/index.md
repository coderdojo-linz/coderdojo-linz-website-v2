---
title: Weihnachtsspiel 2015
description: Bald ist Weihnachten - und der Weihnachtsmann hat alle Hände voll zu tun, um die Geschenke rechtzeitig in die Häuser zu bringen. Wie viel schaffst du in einer Minute?
level: 2
img: ./img/weihnachtsmann-position.png
imgposition: center top
sprites: 4
scripts: 9
data: 1
aliases:
  - /trainingsanleitungen/scratch/scratch-weihnachten.html
---

## Bilder downloaden

Wir haben einige Bilder vorbereitet, die du für dieses Spiel benötigst. Lade dir die folgende Datei herunter:
[weihnachtsspiel.zip](Weihnachtsspiel.zip)

## Winterlandschaft

Es soll so aussehen, dass der Weihnachtsmann sich von links nach rechts bewegt. Dabei darf er aber natürlich nicht aus dem Bild rausfliegen. Deshalb verwenden wir einen Trick: Wir bewegen nicht den Weihnachtsmann nach rechts, sondern den Hintergrund nach links. Der Weihnachtsmann bleibt immer an der gleichen Position – wie wenn du ihn mit einer Kamera filmen würdest.

:::bild{breite=4}
![Hintergrund-Position](img/hintergrund-position.PNG)

Erstelle eine neue Figur mit dem Bild aus der heruntergeladenen Vorlage und erstelle ein Skript, das sie nach links schiebt:
:::

:::bild
![Erklärung Verschiebung](img/Hintergrund-Skizze.png)

Wenn du jetzt auf die grüne Fahne klickst, siehst du, dass der Hintergrund nach links aus dem Bildschirm geschoben wird. Daher müssen wir die Figur zweimal nebeneinander darstellen. Sobald wir die erste so weit nach links geschoben haben, dass sie gar nicht mehr sichtbar ist, setzen wir sie wieder rechts neben die zweite... Hier siehst du eine Skizze, wie das ganze funktionieren soll (rot ist der Ausschnitt, den man im Spiel gerade sieht).
:::

:::bild
![Script für Hintergrund](img/hintergrund-script.png)

Wir erstellen also im bestehenden Skript zusätzlich das zweite Bild ("erzeuge einen Klon von mir selbst") und lassen diesen Klon genauso durchs Bild ziehen - allerdings mit einer anderen Startposition.
:::

Zeit für einen ersten Versuch: starte das Spiel - die Winterlandschaft sollte schon vorüberziehen?!

## Häuser

:::bild{breite=8}
![Script für Häuser](img/haus-script.PNG)

Als nächstes kümmern wir uns um die Häuser. Erstelle eine neue Figur mit mehreren Kostümen, die Bilder dafür kannst du aus der Vorlage nehmen. Diese Figur werden wir nicht anzeigen, aber wir werden regelmäßig Klone erstellen, die dann so wie der Hintergrund von rechts nach links durchs Bild wandern. Verschwindet ein Haus am linken Rand zu früh, nimm im Skript statt -260 eine kleinere Zahl. Für die Häuser in Originalgröße passt -335. Hast du deine Häuser verkleinert, darf die Zahl nicht so klein sein, sonst bleiben sie am Rand hängen.
:::

:::bild
![Drehtyp](img/Haus-Drehmodus.png)

Damit für etwas Abwechslung gesorgt ist, wählen wir für jeden Klon ein anderes Kostüm und vertauschen manchmal die Richtung. So sieht jedes Haus ein bisschen anders aus. Achte darauf, dass der Drehtyp richtig eingestellt ist: Klicke unter der Bühne auf das Feld *Richtung* und wähle *links-rechts*.
:::

:::bild{breite=4}
![Drehpunkt](img/Haus-Drehpunkt.PNG)

Öffne die Kostüme und schiebe jedes Haus so, dass die Mitte seines unteren Randes auf dem kleinen Kreuz in der Mitte der Malfläche liegt.
:::

## Weihnachtsmann

:::bild
![Position](img/weihnachtsmann-position.png)

Jetzt kommt der Weihnachtsmann (oder das Christkind - je nach Wunsch): Erstelle eine neue Figur und zeichne einen Weihnachtsmann - gerne auch mit einem Rentierschlitten. Achte darauf, dass die Figur nicht zu groß wird - es sollen ja auch noch Häuser auf der Bühne Platz haben.

Platziere den Weihnachtsmann oben links auf der Bühne. Sorge dafür, dass beim Starten des Spiels die Position korrekt gesetzt wird.
:::

### Sound

:::bild
![Weihnachtsmann](img/sound-selection.png)

Wenn du willst, kannst du auch einen Sound abspielen. Gehe dafür auf den Reiter "Klänge" und klicke links unten auf "Klang wählen". Der Klang "Horse Gallop" würde ganz gut zu den Rentieren passen, oder?
:::

:::bild{breite=4}
![Sound](img/sound.png)

Anschließend kannst du den gewählten Sound zum Skript hinzufügen.
:::

### Zeitmessung

:::bild{breite=4}
![Variable Zeit](img/variable-time.PNG)

Jetzt beginnt der Stress: der Weihnachtsmann hat nur 60 Sekunden Zeit, um die Packerl zu liefern.

Lege unter "Variablen" eine neue Variable namens "Zeit" an. Wenn du den Haken neben der Variable ankreuzt, dann wird der aktuelle Wert auch auf der Bühne angezeigt.
:::

:::bild{breite=4}
![Variable Zeit](img/weihnachtsmann-timeout.PNG)

Im Weihnachtsmann-Skript kannst du nun einen neuen Block hinzufügen, der die Zeit am Beginn auf 60 setzt - und anschließend nach unten zählt.
:::

## Geschenke

Es wird ernst: die Geschenke kommen!

Füge eine neue Figur aus der Bibliothek hinzu: Suche nach "Gift", dann findest du ein Geschenkpackerl.

:::bild
![Geschenke Teil 1](img/gift-scripts-basic.PNG)

Erstelle zwei Skript-Blöcke:

Beim Start des Spiels soll die Figur versteckt werden.

Wenn ein neues Geschenk erzeugt wird ("Wenn ich als Klon entstehe"), dann soll das Geschenk an die Position des Weihnachtsmanns verschoben werden. Anschließend wird es angezeigt und nach unten fallen gelassen: also die y-Position in einer Schleife verändert.
:::

### Punkte zählen

Damit wir am Ende wissen, wie viele Pakete zugestellt werden konnten, benötigen wir wieder eine neue Variable. Erstelle unter "Variablen" die Variable "Punkte".

:::bild
![Geschenke Teil 2](img/gift-scripts-extended.PNG)

Anschließend ergänzen wir die beiden Skripts im Geschenk um die Punktevergabe:

- setze die Variable am Beginn auf 0

- wenn die graue Farbe am unteren Rand des Hintergrundbilds berührt wird: ziehe einen Punkt ab

- wenn ein Haus berührt wird: zähle einen Punkt dazu.

Wenn du möchtest, könntest du das Spiel auch etwas verändern: zum Beispiel doppelte Punkte abziehen, wenn man daneben wirft - oder das Kostüm des Geschenks per Zufall wechseln (dann fallen blaue und rote Packerl vom Himmel).
:::

### Geschenke abwerfen

:::bild{breite=4}
![Geschenke abwerfen](img/create-gift.PNG)

Bringen wir den Weihnachtsmann und die Geschenke noch zusammen. Erstelle in der Weihnachtsmann-Figur einen Block, der nach Drücken der Leertaste ein neues Geschenk erzeugt.

Nach Ablauf der Zeit soll das natürlich nicht mehr möglich sein - daher fragen wir das vorher ab.
:::

## Fertig!

Und los geht's: wie viele Geschenke schaffst du in einer Minute?
