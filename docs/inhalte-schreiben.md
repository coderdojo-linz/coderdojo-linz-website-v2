# Inhalte schreiben

Alle Texte sind Markdown-Dateien im Ordner `src/content`. Für einen Tippfehler brauchst du nur GitHub im Browser: Datei öffnen, auf den Stift klicken, ändern, Änderung vorschlagen.

| Ordner     | Inhalt                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `uebungen` | Übungsanleitungen. Der Ordnername ist die Adresse: `uebungen/programmieren/scratch/fang-mich` wird zu `/uebungsanleitungen/programmieren/scratch/fang-mich/` |
| `seiten`   | Infos, Sponsoring, Linz Codes, Tipps für Online-CoderDojos                                                                                                   |
| `mentoren` | Kurze Profile für die Seite „Mentoren“                                                                                                                       |

Termine stehen nicht hier. Die trägt die Organisation im Mentorenbereich ein.

## Eine neue Übung

1. Lege einen neuen Ordner an. Verwende nur Kleinbuchstaben, Ziffern und `-`.
2. Kopiere den Text von [docs/vorlage/index.md](vorlage/index.md) in eine Datei `index.md` in diesem Ordner.
3. Lege Bilder und Downloads in denselben Ordner, gerne in einen Unterordner `img`.
4. Sieh dir das Ergebnis mit `npm run dev` an und prüfe es mit `npm run check:content`.

### Angaben am Anfang der Datei

| Angabe                       | Bedeutung                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------- |
| `title`                      | Titel. Muss sein                                                                            |
| `description`                | Ein bis zwei Sätze für die Karte in der Übersicht und für KI-Assistenten (`llms.txt`)       |
| `level`                      | Schwierigkeit: 0 (ganz leicht) bis 3 (schwer). Danach wird sortiert                         |
| `weight`                     | Reihenfolge innerhalb eines Levels, kleine Zahlen zuerst                                    |
| `img`                        | Bild für die Karte, zum Beispiel `./img/titelbild.png`                                      |
| `imgposition`                | Welcher Teil des Bilds zu sehen ist, zum Beispiel `center bottom`                           |
| `categories`                 | Themen für die Filterknöpfe, zum Beispiel `[HTML, CSS]`                                     |
| `file`                       | Statt einer Seite führt die Karte direkt zu einer PDF-Datei im Ordner oder zu einer Adresse |
| `sprites`, `scripts`, `data` | Nur Scratch: Anzahl der Figuren, Skripte und Variablen                                      |
| `aliases`                    | Frühere Adressen dieser Seite. Sie werden weitergeleitet. Bitte nie löschen                 |

Der Titel steht automatisch über dem Text. Beginne die Überschriften im Text mit `##`.

Jeder Text ist auch im Original abrufbar: Hänge `.md` an die Adresse der Seite an. So kann man eine Übung zum Beispiel einem KI-Assistenten geben. Dafür musst du nichts tun, aber alles in der Datei ist öffentlich, auch Kommentare wie `<!-- … -->`.

## Besondere Blöcke

**Bild neben Text.** Die Breite reicht von 1 bis 12, ohne Angabe ist sie 6. Auf dem Handy steht das Bild über dem Text. Der Text in `[ ]` beschreibt das Bild für Menschen, die es nicht sehen.

```
:::bild{breite=4}
![Die grüne Fahne in Scratch](img/fahne.png)

Hier steht der Text neben dem Bild.
:::
```

**Hinweis**

```
:::hinweis
Speichere dein Projekt, bevor du weitermachst.
:::
```

**Video, Spiel oder Demo.** Es startet erst nach einem Klick, weil vorher nichts von anderen Websites geladen werden soll. `tastatur=ja` zeigt den Hinweis, dass man eine Tastatur braucht.

```
::einbettung{src="https://scratch.mit.edu/projects/554364689/embed" titel="Das fertige Spiel" breite=485 hoehe=402 tastatur=ja}
```

**PDF-Datei und Knopf**

```
::pdf{src="arbeitsblatt.pdf"}
::knopf[Projekt herunterladen]{href="projekt.zip"}
```

**Programmcode.** Schreib die Sprache dazu, dann wird der Code bunt. Der Knopf „Kopieren“ erscheint von selbst. `{2-3}` hebt Zeilen hervor.

````
```js {2-3}
function setup() {
  createCanvas(400, 400);
  background('skyblue');
}
```
````

## Bilder

- Verkleinere Fotos vorher auf höchstens 2000 Pixel Breite. Handys bekommen automatisch noch kleinere Fassungen der Kartenbilder.
- Fotos vom Handy enthalten oft den Aufnahmeort. Die Prüfung lehnt solche Bilder ab. Am einfachsten verschwindet er, wenn du ein Bildschirmfoto davon machst oder das Bild neu exportierst.
- Zeige Kinder nur, wenn sie und ihre Eltern einverstanden sind.
