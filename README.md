# Johan Billing – Product image and animation portfolio

Statisk sida utan ramverk. Webbplatsen ligger i `docs/`, som publiceras med GitHub Pages. Övriga filer är verktyg. Redigera en HTML-fil, spara och ladda om sidan.

| Fil | Innehåll |
| --- | --- |
| `docs/index.html` | Startsidan med miniatyrbilder och kontakt |
| `docs/case/<projekt>.html` | En sida per projekt: text, bilder och filmer |
| `docs/js/layout.js` | Allt som är lika på alla sidor: meny, sidfot, lightbox, ordning för "Next project" |
| `docs/css/style.css` | Utseendet på alla sidor |
| `docs/js/main.js` | Animationer, filter, galleri och lightbox |

## Text

Skriv mellan `<p>` och `</p>` under "About the project" och "My contribution" i projektets sida. Punktlista:

    <ul>
      <li>Första punkten</li>
      <li>Andra punkten</li>
    </ul>

## YouTube-film

Klistra in länken i galleriet: `<a href="https://www.youtube.com/watch?v=..."></a>`. Miniatyrbilden hämtas automatiskt.
YouTube spelar inte filmer på sidor som öppnas direkt från disk (fel 153). Dubbelklicka på `start-site.bat` för att se sidan med fungerande filmer. På den publicerade sidan behövs inget extra.

## Nya bilder och filmer

1. Lägg originalet i `work/<projekt>/`. Mappen finns bara lokalt och följer inte med till git.
2. Dubbelklicka på `convert-media.bat`. Den gör lagom stora webbversioner och skriver ut HTML-koden att klistra in.

Första gången installeras två verktyg i `.venv` (kräver Python och internet).

## Nytt projekt

1. Kopiera en fil i `docs/case/` och byt innehåll. Sidans bakgrundsfärg är `--dark` på raden `<body ...>`.
2. Kopiera ett kort (`<a class="card">`) i `docs/index.html`. Kategorierna i kortet styr filterknapparna.
3. Lägg till projektet i listan överst i `docs/js/layout.js`.
4. Lägg en förhandsbild (JPG, 1200 x 630) i `docs/assets/share/` och ändra raderna med `og:` högst upp i projektets sida. Bilden visas när någon delar länken, t.ex. på LinkedIn.

## Publicera

Pusha till `main`. Första gången: välj **Settings > Pages > Deploy from a branch**, grenen `main` och mappen `/docs` på GitHub.
