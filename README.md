# PTG Skate

Gra deskorolkowa 3D w przeglądarce. Jedna mapa: plac przy Pomniku Trudu Górniczego w Katowicach. Sterowanie i triki są wzorowane na Session: Skate Sim i Skate XL, każda gałka pada to jedna stopa. Grać można tylko padem.

Aktualna wersja: **20**.

![Podgląd ruchu postaci z wersji 9](podglad/podglad-v9.jpg)

## Uruchomienie

Potrzebny jest Python 3, bez dodatkowych bibliotek.

```
python3 build.py
```

Na Windows: `py build.py`. Powstaje jeden plik `dist/ptg-skate.html` (ok. 17 MB). Otwórz go w Chrome, podłącz pada i naciśnij dowolny przycisk. Kliknij raz w ekran, bo przeglądarka nie włącza dźwięku od samego pada.

## Co gdzie jest

| Plik | Za co odpowiada |
| --- | --- |
| `src/physics.js` | Fizyka jazdy, popu, flipów, grindów, lądowań. Krok 1/240 s. |
| `src/tricks.js` | Lista 110 trików: opis i ruch gałek w czasie. |
| `src/skater.js` | Postać i deska: ustawienie ciała, stopy, ręce, wygląd do wyboru. |
| `src/world.js` | Kształt placu: murki, schody, banki, rurki, wysokość terenu. |
| `src/bus.js` | Rozkład jazdy przystanku Osiedle Paderewskiego Pomnik. Dane wpisuje `tools/rozklad.py`. |
| `src/scene.js` | Wygląd placu i otoczenia. |
| `src/gfx.js` | Materiały, cienie, odbicia, jakość obrazu. |
| `src/pad.js` | Rozpoznawanie padów i przycisków. |
| `src/audio.js` | Dźwięki. |
| `src/main.js` | Pętla gry, menu, ustawienia, kamera, powtórki. |
| `src/index.src.html` | Strona, style i teksty licencji. |
| `src/body.js`, `src/board.js` | Dane siatek postaci oraz trucków i kółek. Tworzą je skrypty z `tools/`, nie edytuj ręcznie. |
| `src/deck.js` | Kształt blatu deski, liczony z wymiarów prawdziwego blatu 8,5 cala. |
| `assets/` | Gotowe tekstury, grafiki desek i dźwięki. |
| `lib/` | Three.js 0.160.1 i dodatki do grafiki. |
| `test/` | Testy fizyki i testy w przeglądarce. |
| `tools/` | Skrypty, które przygotowały tekstury, postacie, deskę i dźwięki. Ich pliki źródłowe nie są w repozytorium. |
| `rysunek/` | Orientacyjny rysunek placu z wymiarami. |

## Testy

```
npm test                 # sama fizyka, wystarczy Node.js
npm install              # Playwright do testów w przeglądarce
npm run test:browser     # wymaga zbudowanej gry i Chrome
```

Najważniejszy jest `node test/book.js`: odtwarza wszystkie 110 trików i ma pokazać 0 błędów. Ścieżkę do Chrome można podać w zmiennej `CHROME`.

Podgląd ruchu klatka po klatce (wymaga też Pythona z biblioteką Pillow):

```
node test/trick.js out/podglad.jpg 105 "Kickflip" "360 Flip"
```

## Licencje

Kod i zasoby innych autorów (MIT i CC0) są wypisane w `src/index.src.html`, a źródła dźwięków w `tools/sounds.txt`. Grafiki desek należą do Etam Boards i są użyte prywatnie. Przed upublicznieniem repozytorium trzeba mieć na nie zgodę.
