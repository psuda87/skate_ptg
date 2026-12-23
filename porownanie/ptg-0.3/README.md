# PTG 0.3 • wariant do porównania z wersją 14

To źródła osobnego prototypu mapy i chodzenia. Bazą była wersja 0.2 P2. Numeracja tego prototypu jest niezależna od wersji 13 i 14. Kod w tym katalogu nie wchodzi do standardowego buildu. Współdzielone biblioteki, modele i tekstury są odczytywane z projektu głównego. Nie ma tu nowych plików z grafikami desek ani kopii całego HTML.

## Uruchomienie

Z głównego katalogu repozytorium wykonaj

```sh
python3 porownanie/ptg-0.3/build.py
node porownanie/ptg-0.3/test.cjs
```

Na Windows można użyć `py` zamiast `python3`. Otwórz `dist/ptg-0.3.html` w Chrome lub Edge i podłącz pada. Na DualSense trójkąt przełącza deskę i chód, lewa gałka porusza postacią, prawa obraca kamerę, krzyżyk włącza bieg. Options → Wybierz miejsce przenosi do przeszkody. Po powrocie na deskę puść gałki.

## Najważniejsze różnice dla Claude’a

Punktem odniesienia jest [wersja 14 z PR #2](https://github.com/psuda87/skate_ptg/pull/2) na etapie `1e49710`. Kierunki lewo i prawo określamy, stojąc na placu przodem do pomnika. Współrzędne są w metrach. Wysokości i dokładne położenia są robocze.

| Co sprawdzić | Miejsce w tym prototypie |
| --- | --- |
| Cztery fale rosną od ul. Pułaskiego do skateshopu. W wersji 14 są jeszcze równe. | [world.js](src/world.js), funkcja `roller`. Szczyty przy u = −19, −15, −11 i −7. Przyjąłem 18, 26, 34 i 42 cm nad tarasem. |
| Dwa banki przy zieleńcach. Lewy bez poręczy. W wersji 14 jest na nim dodatkowa rurka. | [world.js](src/world.js), funkcja `bank`. Szczyty przy v = 8,35 i −24,25. Tylko na prawym banku poręcz biegnie od szczytu do końca zjazdu dalej od pomnika. |
| Pole jam jest osobną rurką na płaskim łuku za PTG. | [world.js](src/world.js), obiekt `pole`, oraz [scene.js](src/scene.js), warunek `r.jam`. Zachowano pozycję z wcześniejszego podglądu 3D. |
| Brak stołu i dodatkowego murka przy schodach, prostokątna końcówka, styk betonu z ćwiartką i schodami. | [world.js](src/world.js) i [scene.js](src/scene.js). |
| Skateshop obok końca fal i przystanek na chodniku przy Pułaskiego. | [structures.js](src/structures.js) tworzy bryły, szyld i ekspozycję desek. W [world.js](src/world.js) są uproszczone kolizje. |
| Wyhamowanie przed zejściem, zabezpieczenie powrotu na deskę przy krawędzi i blokada ruchu do zwolnienia gałek. | [walk.js](src/walk.js), funkcje `toggle`, `free`, `step`. |
| Deska w ręce, praca nóg i płynne przejście. | [walkpose.js](src/walkpose.js) jest wstawiany w [skater.js](src/skater.js) podczas budowania. |
| Kamera, wybór miejsca i obsługa pada. | [main.js](src/main.js), [pad.js](src/pad.js) i [index.src.html](src/index.src.html). |

Warto przenosić wybrane fragmenty do nowszej gry. Podmiana całego katalogu src cofnęłaby m.in. nowszą fizykę trików i obsługę sklepu. Prototyp korzysta ze starszego dźwięku. Nowe stuki na fugach są rozwijane w [PR #1](https://github.com/psuda87/skate_ptg/pull/1).

## Odtworzenie wersji testowej

Na bazie `b61b6bf` wynik ma identyczną sumę SHA-256 jak przekazany plik PTG-Skate-0.3.html przy zakończeniach wierszy LF.

```text
9290dd58a942ed8e4b725a5ccdb1aea136c2032144517a6ff0a948195a6bb36d
```

Test prototypu sprawdza jego geometrię i ruch postaci w Node. Główny zestaw npm test dotyczy gry w katalogu głównym. Do pełnej oceny obrazu i sterowania potrzebne są WebGL i fizyczny pad.
