---
title: Lego EV3
description: Hier erfährst du wie du einen Lego-Mindstorms Roboter über Scratch steuern kannst
level: 1
img: ./ev3.png
imgposition: center
sprites: 0
scripts: 1
data: 0
---

Hier lernen wir, wie du deinen Lego Mindstorms Roboter mit Scratch steuern kannst! Dazu brauchst du:

1. Einen [Lego Mindstorms EV3 Controller](https://www.lego.com/en-us/product/ev3-intelligent-brick-45500)
2. Einen [Lego-Motor](https://www.lego.com/en-us/product/technic-large-motor-88013) der an diesen EV3 Controller angeschlossen ist
3. Einen Laptop oder Computer der Bluetooth unterstützt

## Scratch Link installieren
1. Damit Scratch mit dem EV3 Brick reden kann brauchen wir ein kleines Tool das Scratch Link heißt. Du kannst es direkt von der Scratch Homepage herunterladen: [Scratch Link für Windows](https://downloads.scratch.mit.edu/link/windows.zip). Für macOS findest du es auf der [Scratch-Seite zum EV3](https://scratch.mit.edu/ev3).

2. :::bild{breite=2}
   ![Scratch Link installieren](img/01-scratch-link-icon.png)

   Wenn du die Datei heruntergeladen hast entpacke den Inhalt und führe die Datei ScratchLinkSetup.msi aus um Scratch Link zu installieren. Danach kannst du das Programm Scratch Link starten und wenn alles gut geht solltest du das Icon rechts unten in deiner Taskleiste sehen.
   :::

## Den EV3 vorbereiten
3. :::bild{breite=5}
   ![Scratch Link installieren](img/02-bluethooth-einstellungen.jpg)

   Beginne damit den EV3 einzuschalten indem du auf den mittleren Knopf drückst.
   Sobald der EV3 gestartet ist müssen wir sicherstellen dass Bluetooth eingeschalten ist. Dafür gehst du im Menü zu den Bluetootheinstellungen.
   :::

4. :::bild{breite=5}
   ![Scratch Link installieren](img/03-bluetooth-aktiviert.jpg)

   Und stellst sicher dass sowohl der Punkt "Visibility" als auch "Bluetooth" aktiv sind.
   :::

## Die EV3 Extension
5. :::bild
   ![Scratch Link installieren](img/04-erweiterung-laden.png)

   Jetzt können wir ein neues Scratch Projekt erstellen und müssen zuerst einmal die EV3 Erweiterung laden.
   Das kannst du tun indem du zuerst auf das Icon links unten klickst.
   :::

6. :::bild
   ![Scratch Link installieren](img/05-lego-ev3-erweiterung.png)

   Und dann die LEGO MINDSTORMS EV3 extension auswählst.
   :::

7. :::bild
   ![Scratch Link installieren](img/06-brick-auswahl.png)

   Dann wirst du ein Fenster sehen in dem du hoffentlich deinen EV3 Controller sehen kannst. Wenn nicht probiere unten den "Erneuere" Button aus.

   HINWEIS: Wenn du dich zum ersten mal mit dem EV3 verbindest musst du am EV3 die Verbindung bestätigen! Stelle dabei auch sicher dass als Passwort am EV3 "1234" eingegeben ist.
   :::

8. :::bild
   ![Scratch Link installieren](img/07-erfolgreich-verbunden.png)

   Sobald du deinen EV3 Controller in der Liste siehst kannst du auf Verbinden klicken. Wenn alles gut geht sollte sich Scratch erfolgreich zu dem EV3 Contoller verbunden haben. Du kannst das Fenster mit einem Klick auf "Gehe zum Editor" schließen.
   :::

## Motoren bewegen
9. :::bild
   ![Scratch Link installieren](img/08-programm.png)

   Da wir jetzt erfolgreich verbunden sind können wir jetzt endlich Motoren ansteuern!
   Dafür verwenden wir zum Beispiel einen "drehe Motor A für 1 Sekunden rechtsherum" Block und starten dann unser Scratch-Projekt mit der grünen Flagge! Und schon bewegt sich der Motor :)

   Wenn sich bei dir noch nichts bewegt hat dann stelle sicher dass du den richtigen Motor ausgewählt hast! Du kannst oben auf deinem EV3 Controller nachsehen auf welchem sogenannten Port dein Motor angehängt ist. Das sind die Buchstaben A, B, C oder D. Und du musst in deinem Scratch Projekt natürlich den selben Buchstaben in deinem "drehe Motor A für 1 Sekunden rechtsherum" Block auswählen!
   :::
