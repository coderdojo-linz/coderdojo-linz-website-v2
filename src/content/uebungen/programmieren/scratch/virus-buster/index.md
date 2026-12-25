---
title: Virus-Buster
description: Durch dein schnelles Handeln kannst du in diesem Spiel bösartige Viren unschädlich machen.
level: 1
img: ./img/game.png
imgposition: center top
sprites: 3
scripts: 6
data: 2
aliases:
  - /trainingsanleitungen/scratch/scratch-virus-buster.html
---

## Figuren anlegen
Als erstes musst du deine Spielelemente importieren, die du hier herunterladen kannst.  
Du benötigst:

:::bild
![Figuren Virus und Spritze](img/sprites_virus_injection.png)

- das [bösartige Virus](assets/CovidParticle.sprite3) (bitte Größe auf 20 einstellen)
- deine [Injektionsspritze als Waffe](assets/Injection.sprite3)
:::

Solltest du das Spiel noch verfeinern wollen, kannst du auch gleich

:::bild
![Figur Impfdosen](img/sprites_vaccines.png)

- deine [Munition](assets/Vaccines.sprite3)
:::

herunterladen.

Um dein Spiel auch optisch ansprechend zu gestalten ist ein passender Hintergrund sehr hilfreich. Such dir einfach ein Bühnenbild aus der Bibliothek aus.

## Variablen
In unserem Spiel möchten wir 2 Variablen verwenden. Achte darauf, dass die Variablen mit einem Häckchen bei **"Für alle Figuren"**
angelegt werden.

:::bild
![Variablen für alle Figuren](img/variables.png)

- geimpfte
- infizierte
:::

## Steuern der Impfspritze
:::bild
![Spritze steuern](img/injection_script_1.png)

Um die Spritze zu steuern, werden wir die Pfeil-Tasten verwenden. Da es bei diesem Spiel um schnelles Reagieren geht,
können wir leider die Ereignisblöcke (z.B. _Wenn **Pfeil nach unten** gedrückt wird_) **nicht** verwenden.

Wir werden stattdessen die Abfrage, ob eine Taste gerade nach unten gehalten wird, verwenden.
:::

:::bild
![Impfung verabreichen](img/injection_script_2.png)

Für das Verabreichen der Spritze können wir das Ereignis _"Wenn Taste **Leertaste** gedrückt wird"_ nehmen.
Wir senden damit eine neue Nachricht (z.B. **"impfen"**) an alle.
:::

:::bild
![Zielpunkt erzeugen](img/injection_mod_1.png)

Wir müssen noch einen kleinen Farbklecks an die Spitze der Spritze machen. Bitte verwende dazu eine Farbe, die sonst im Spiel nicht vorkommt (nicht im Hintergrund und nicht auf anderen Figuren, die das Virus berühren könnten). Dieser wird als unser "Trefferpunkt" dienen.
:::

## Die Viren
Unsere Viren sollen nach dem Freisetzen von rechts nach links über den Bildschirm fliegen. Wir müssen sie unschädlich machen, bevor sie den rechten Rand erreichen und weitere Menschen infizieren.

:::bild
![Variablen initialisieren](img/variables_init.png)

Beim Spielstart sollten wir die Punktestände auf 0 stellen.
:::


:::bild
![Klänge für das Virus](img/virus_sounds_1.png)

Als nächstes holen wir uns noch Töne für das Freisetzen des Virus und deren Bekämpfung. Du kannst diese Klänge ganz einfach aus der Scratch-Bibliothek importieren.

Du kannst natürlich auch eigene Klänge verwenden, wenn dir diese besser gefallen.
:::

:::bild
![Virus start](img/virus_script_1.png)

Da wir mehrere Viren auf dem Bildschirm haben möchten, werden wir zuerst die Figur unsichtbar machen. Nach einer zufälligen Zeit erzeugen wir dann einen Klon.
:::

:::bild
![Virus steuern](img/virus_script_2.png)

Den Klon bringen wir anschließend an eine zufällige Position an der rechten Seite und machen ihn sichtbar. Von dort aus tritt das Virus seine Reise über den Bildschirm an.

Das verwendete Kostüm soll uns Auskunft darüber geben, ob das Virus noch gefährlich oder schon unschädlich ist. Daher stellen wir es am Anfang auf das erste Kostüm (*covid_red*).

Gelangt das Virus zum Rand können wir so feststellen, ob noch jemand infiziert wurde oder nicht.

Als Abschluss zerstören wir den Klon.
:::

:::bild
![Virus unschädlich machen](img/virus_script_3.png)

Nun fehlt uns nur noch das eigentliche Impfen. Wir haben bei der Spritze die Nachricht *"impfen"* abgeschickt und wollen nun wissen, ob wir einen Virus erwischt haben oder nicht.

Dabei wird uns unser Trefferpunkt (siehe Spritze) helfen. Bitte achte darauf, dass du genau die Farbe des Trefferpunktes beim "**Wird Farbe .. berührt**" Block einstellst. Du kannst dazu das Pipetten-Werkzeug verwenden.
:::

## Erweiterungen
Wie du sicher bereits bemerkt hast, haben wir Dinge importiert, die wir noch nicht verwenden.

Bei den Hustentönen muss nicht jedesmal der gleiche Ton verwendet werden. Du kannst zufällig entweder *Cough1* oder *Cough2* abspielen.

Ausserdem verwenden wir die Figur *"Vaccines"* noch nicht. Kannst du dein Skript so erweitern, dass nur 3 Spritzen verabreicht werden können bevor du z.B. 2 Sekunden warten musst?

## Ausprobieren
Wenn du das Spiel ausprobieren möchtest, kannst du es [hier herunterladen](assets/virus_buster_v1.sb3).
