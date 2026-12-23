# Wskazówki dla asystentów AI

Rozmowa z właścicielem projektu odbywa się po polsku.

## Założenia
- Gra działa tylko w przeglądarce i tylko z padem. Najważniejsza jest fizyka i ruch trików, wzór to Session: Skate Sim.
- Musi działać na komputerze z Windows i na telefonie z Androidem, z padem PS5.
- Wynik to jeden plik HTML bez pobierania kodu i zasobów z sieci. Wyjątkiem jest krój pisma z Google Fonts.

## Praca z kodem
- Zmieniaj pliki w `src/`, potem uruchom `python3 build.py`. Katalogu `dist/` nie ma w repozytorium.
- Skrypty są zwykłymi plikami bez modułów. Kolejność ich ładowania jest w `build.py`.
- Współrzędne fizyki: `u` = wschód, `v` = północ, `h` = góra. W obrazie: x = u, y = h, z = -v.
- Krok fizyki to 1/240 s. `S` w `physics.js` to stan gracza, `cfg` to ustawienia.
- `S.br`, `S.by`, `S.bp` to obrót deski: wokół osi długiej, w poziomie i pochylenie nosa.
- Po każdej zmianie fizyki, trików lub placu uruchom `node test/book.js` (110 trików, 0 błędów) i `node test/slide.js` (0 przeskoków deski).
- Nowy trik dodaj w `src/tricks.js` razem z ruchem gałek, wtedy test sprawdzi go sam.

## Sterowanie grindami
- Przednia gałka w górę i tylna w dół: 50-50. Sama tylna w dół: 5-0. Sama przednia w górę: nosegrind.
- Tylna w dół po skosie: salad lub suski. Przednia w górę po skosie: crooked lub overcrook.
- Tylna w dół i przednia w bok: smith lub feeble.
- Sama przednia w bok: noseslide. Sama tylna w bok: tailslide. Obie w przeciwne boki: boardslide lub lipslide.
- Rozpoznaje to funkcja `stickShape` w `src/physics.js`.

## Znane braki
- Dźwięki są do poprawy (opinia właściciela z 2026-12-23).
- Shove-ity, slajdy, graby i manuale nie były porównane z nagraniami z Session.
- Wysokości murków i liczba stopni są oszacowane ze zdjęć.
- Płynność na telefonie nie była mierzona.
