---
title: Animierte Ansichtskarte
description: Die gute alte Ansichtskarte mit Briefmarke war Gestern - heute bauen wir uns unsere eigene animierte Karte und verschicken sie an unsere Freunde.
level: 2
img: ./img/endgame.png
imgposition: center bottom
sprites: 2
scripts: 5
data: 0
aliases:
  - /trainingsanleitungen/scratch/scratch-animated-postcard.html
---

Eine solche Karte kannst du zum Beispiel verwenden:

* als Ansichtskarte vom Urlaub
* als Grußkarte zum Geburtstag

## Schritt 1: Scratcher werden

Damit du deinen Freunden die Ansichtskarte schicken kannst, musst du dich bei Scratch registrieren. Die Registrierung ist kostenlos und du benötigst dafür nur einen Benutzernamen und eine E-Mail-Adresse. Wenn du dich in Zukunft vor dem Arbeiten mit Scratch anmeldest, dann werden deine Projekte automatisch gespeichert und du kannst von überall auf sie zugreifen, egal von welchem Computer!

1. Starte deinen Browser (z.B. Firefox) und öffne die Adresse [https://scratch.mit.edu](https://scratch.mit.edu).
2. :::bild
   ![Scratcher werden](img/scratcher_werden_1.jpg)

   Klicke auf den Knopf **Scratcher werden**.
   :::
3. :::bild
   ![Scratcher werden](img/scratcher_werden_2.jpg)

   Folge den Menüs von Scratch und fülle die Felder aus. Verwende einen Benutzernamen, bei dem andere nicht folgern können, dass du das bist.
   :::
4. :::bild
   ![Anmelden](img/anmelden.jpg)

   Sobald du die Registrierung abgeschlossen hast, kannst du dich mit deinem Benutzernamen und Passwort bei Scratch anmelden. Dazu klicke einfach auf den **Anmelden** Knopf und gib deinen Benutzernamen und Passwort ein.
   :::
5. :::bild
   ![Anmelden](img/angemeldet.jpg)

   Bei einer erfolgreichen Anmeldung siehst du deinen Benutzernamen rechts oben im Fenster (hier z.B. "et_nd").
   :::
6. :::bild{breite=4}
   ![Entwickeln](img/entwickeln.jpg)

   Klicke auf **Entwickeln** um mit dem Erstellen deiner Ansichtskarte fortzufahren.
   :::

## Schritt 2: Deinem Projekt einen Namen geben

:::bild{breite=8}
![Projektname vergeben](img/projektname_vergeben.jpg)

Damit du dein Projekt später leicht wiederfinden kannst, solltest du ihm einen entsprechenden Namen geben.
:::

## Schritt 3: Einen Hintergrund (Bühnenbild) verwenden

Um deiner Ansichtskarte eine persönliche Note zu verleihen, verpasse ihr einfach dein eigenes Hintergrundbild das in Scratch Bühnenbild genannt wird.

1. :::bild{breite=4}
   ![Buehnenbild hochladen](img/buehnenbild_hochladen.jpg)

   Fahre rechts unten mit der Maus über **Hintergrund wählen** und klicke auf **Hintergrund hochladen**.
   :::

2. :::bild{breite=8}
   ![Buehnenbild auswählen](img/buehnenbild_auswaehlen.jpg)

   Wähle im erschienenen Auswahlfenster ein Foto für deinen Hintergrund aus.
   :::

## Schritt 4: Eigene Figuren einbauen und animieren

In diesem Schritt bringst du etwas Leben in deine Ansichtskarte.

1. :::bild{breite=4}
   ![Scratchy entfernen](img/scratchy_entfernen.jpg)

   Entferne Scratchy (die Katzenfigur) indem du ihn mit der linken Maustaste anklickst und dann auf das Symbol mit dem **Mülleimer** klickst.
   :::
2. :::bild{breite=4}
   ![Figur hochladen](img/figur_hochladen.jpg)

   Klicke auf **Figur hochladen** und suche das Bild aus, das du für deine Figur verwenden möchtest.
   :::
3. :::bild
   ![Hintergrund von Figur entfernen](img/radierer_auswaehlen.jpg)

   Damit der Hintergrund deiner Figur nicht sichtbar ist, musst du ihn wegradieren. Klicke mit der linken Maustaste auf die Figur und öffne danach die Registerkarte (Englisch: tab) *Kostüme*. Im Zeicheneditor kannst du den Radierer auswählen und damit all jene Bereiche im Bild entfernen, die durchsichtig sein sollen.
   :::
:::bild{breite=4}
![Figur ohne Hintergrund](img/segelboot_ohne_hintergrund.jpg)

Nach dem Radieren sollte der durchsichtige Bereich das Schachbrettmuster enthalten.
:::
4. :::bild
   ![Größe der Figur einstellen](img/groesse_einstellen.jpg)

   Damit die Figur gut in die Szene passt, kannst du die Größe der Figur anpassen indem du im Feld **Größe** den Wert änderst. Je größer der Wert desto größer ist die Figur.
   :::
5. :::bild
   ![Variablen anlegen](img/variablen.jpg)

   Im nächsten Schritt leg die folgenden Variablen an.
   :::
6. :::bild
   ![Block aendereBootsRichtung](img/block_aendereBootsRichtung.jpg)

   Da sich die Figur bewegen soll, musst du ihr das noch beibringen. Erstell für deine Figur folgende Scripts:
   :::

![Block begrenzeBootsRichtung](img/block_begrenzeBootsRichtung.jpg)

![Boot main](img/boot_main.jpg)

7. :::bild
   ![Boot testen](img/bewegung_des_boots_testen.jpg)

   Wenn du jetzt auf die **grüne Flagge** klickst, sollte sich das Boot im Wasser zufällig bewegen.
   :::

## Schritt 5: Ein paar Möwen zur Szene hinzufügen

Damit noch mehr Leben in die Karte kommt, kannst du eine Möwe hinzufügen. Da sich das Vorgehen nur im verwendeten Bild und in den Scripts vom Segelboot unterscheidet, folgt hier nur das Script - der Rest ist genauso wie beim Boot durchzuführen. Die Möwe hat eine Besonderheit, sie erzeugt von sich selbst immer wieder Kopien(Klone) die nach einer zufälligen Zeit von selbst verschwinden. Sieh dir das Script an wie das funktioniert ...

:::bild
![Hauptskript der Möwe](img/moewe_main.jpg)

Scripts für die Möwen:
:::

![Skript für die Klone der Möwe](img/moewe_wenn_klon_entstehe.jpg)

:::bild
![Karte mit Boote und Möwe](img/karte_mit_segelboot_und_moewe.jpg)

Deine Szene sollte jetzt in etwa so aussehen ...
:::

Jetzt wäre wieder ein guter Zeitpunkt deine Karte zu testen. Klick auf die **grüne Fahne** um die Animation zu starten. Es sollte sich das Boot bewegen und Möwen hin und wieder auftauchen und durchs Bild fliegen.

## Schritt 6: Einen Urlaubsgruß hinzufügen

Jetzt fehlt bei deiner Ansichtskarte nur noch ein kurzer Gruß.

1. :::bild
   ![Gruß Figur malen](img/gruss_malen.jpg)

   Lege eine neue Figur an indem du auf **Malen** klickst.
   :::
2. :::bild{breite=9}
   ![Gruß erstellen](img/gruss_erstellen.jpg)

   Schreibe deinen Gruß und ziehe ihn an die Position, an der du ihn haben möchtest.
   :::

## Schritt 7: Deine Ansichtskarte für Andere freischalten/veröffentlichen

Damit die Empfänger deiner Ansichtskarte diese ansehen können ohne dass du ihnen dafür einen Scratch Benutzernamen und Passwort verraten musst, gibt es die Möglichkeit Projekte in Scratch zu veröffentlichen. Solche Projekte kann sich dann jeder ansehen und ausprobieren aber nicht ändern.

:::hinweis
Achtung: Wenn du ein Projekt veröffentlichst, dann bedenke, dass jeder dein Projekt sehen kann. Du solltest daher in deinem Projekt nur Bilder verwenden die du selbst gemacht hast. Wenn Personen auf den Bildern sind, dann sollten diese auch damit einverstanden sein, dass du das Foto verwendest!

Falls Du die Ansichtskarte als Einladung zu deiner Feier verschickst, dann bedenke, dass auch Fremde die Karte ansehen können und dann vielleicht auch deiner Einladung folgen!
:::

Deine Ansichtskarte veröffentlichst du wie folgt:

1. :::bild
   ![Projekt veröffentlichen](img/projekt_veroeffentlichen.jpg)

   Klick auf den Knopf **Veröffentlichen**.
   :::
2. :::bild
   ![Anleitung hinzufügen](img/projekt_veroeffentlichen_beschreibung.jpg)

   Damit sich die Empfänger Deiner Karte auskennen, was zu tun ist, kannst du ihnen im Textfeld **Anleitung** eine kurze Anleitung hinterlassen.
   :::

## Schritt 8: Deine Ansichtskarte verschicken

:::bild
![Projekt Link kopieren](img/projekt_link.jpg)

Jetzt hast du es fast geschafft. Klick auf den Knopf **Link kopieren** (siehe voriges Bild rechts unten). Es erscheint ein Fenster in dem du unter **Link** die Adresse (URL) deiner Ansichtskarte findest. Diese Adresse kannst du jetzt zum Beispiel per E-Mail verschicken.  

Zum Herunterladen gibt es das Projekt [hier](animated_postcard.sb3).
:::
