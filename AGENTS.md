# Wskazówki dla asystentów AI

Rozmowa z właścicielem projektu odbywa się po polsku.

## Zasady wspólnej pracy
W tym repozytorium pracują dwa asystenty: Claude i drugi chat. Przeczytaj ten rozdział na początku każdego zadania.

- **main** zawiera tylko działającą wersję. Nikt nie zmienia jej bezpośrednio.
- **Osobne gałęzie:** jedna na każde zadanie. Gałęzie Claude zaczynają się od `claude/`, gałęzie czata od `chat/`.
- **Łączenie:** każda zmiana trafia do main przez pull request. Zanim zaczniesz nowe zadanie, pobierz świeże main.
- **Po połączeniu cudzej zmiany** dołącz main do swojej gałęzi, zanim pójdziesz dalej.
- **Nie zmieniajcie naraz tych samych plików.** Gałęzie przed tym nie chronią, konflikt wychodzi dopiero przy łączeniu.
- Przed pull requestem uruchom `python3 build.py` i `npm test`. W opisie napisz, które pliki się zmieniły i co sprawdzono.
- Nie nadpisuj historii (`push --force`) ani cudzych gałęzi.

### Podział pracy
| Kto | Co | Pliki |
| --- | --- | --- |
| Claude | fizyka, triki, mapa, postać, menu | `src/physics.js`, `src/tricks.js`, `src/world.js`, `src/scene.js`, `src/skater.js`, `src/main.js`, `src/pad.js`, `src/index.src.html`, `src/gfx.js`, testy ruchu |
| Chat | dźwięki | `src/audio.js`, `assets/snd_*.mp3`, `tools/sounds.py`, `tools/sounds.txt`, `test/sound.js` |

Jeśli zadanie wymaga zmiany w pliku drugiej strony (na przykład nowego zdarzenia dźwiękowego w `physics.js`), opisz ją w pull requeście i poproś właściciela, żeby przekazał ją dalej. Podział zmienia tylko właściciel projektu.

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
- Po każdej zmianie fizyki, trików lub placu uruchom `node test/book.js` (111 trików, 0 błędów) `node test/slide.js` (0 przeskoków deski), `node test/slajdy.js`, `node test/chodzenie.js` i `node test/plac.js` (0 błędów).
- Testy trików jeżdżą po murku ćwiczebnym z `test/murek.js`, który istnieje tylko w testach. Dzięki temu zmiany na placu ich nie psują.
- Nowy trik dodaj w `src/tricks.js` razem z ruchem gałek, wtedy test sprawdzi go sam.

## Sterowanie grindami
- Przednia gałka w górę i tylna w dół: 50-50. Sama tylna w dół: 5-0. Sama przednia w górę: nosegrind.
- Tylna w dół po skosie: salad lub suski. Przednia w górę po skosie: crooked lub overcrook.
- Tylna w dół i przednia w bok: smith lub feeble.
- Sama przednia w bok: zawsze noseslide. Sama tylna w bok: zawsze tailslide. Obie w przeciwne boki: boardslide lub lipslide.
- Obie w dół po skosie, w przeciwne boki: bluntslide. Obie w górę po skosie: noseblunt.
- Frontside: przeszkoda jest po stronie palców stóp. Backside: po stronie pięt.
- Po czystym ollie (gałka w dół, druga prosto w górę) ruch gałki w bok nigdy nie robi flipa. Pilnuje tego funkcja `straight`.
- O rodzaju decyduje skos gałki w stopniach (0 = prosto, 90 = w bok): do `cfg.grindA` prosto, dalej po skosie, od `cfg.slideA` bokiem. Flip zaczyna się od `cfg.flipA`, shove-it od `cfg.shoveA`. Właściciel ustawia progi suwakami w menu „Czułość gałek”, więc nie wpisuj ich na sztywno. Sprawdza to `node test/skos.js`, a menu `node test/czulosc.js`.
- Szybkość ruchu gałki (`speedOf`, `flickRate`) zmienia szybkość flipa. Flip i obrót deski naraz idą równo i kończą się razem.
- Odpychanie, ollie, lądowanie i kamera są wzorowane na klipie „How To Boned Ollie” z Session: odepchnięcie co 0,85 s, w locie kamera unosi się mniej niż postać. Ten sam przebieg z naszej gry rysuje `node test/klip.js`.
- Ciężar w locie (`AG` w `src/physics.js`) jest większy niż w klipie: ollie trwa 0,70 s i ma ok. 0,9 m. Przy locie 0,83 s właściciel uznał grawitację za zbyt słabą. Po zmianie `AG` trzeba przeskalować czas flipów i obrót ciała.
- Deska przekręcona przy lądowaniu o więcej niż 20 stopni (`ROLL`) albo skręcona o ponad 34 stopnie, zanim stopy ją złapią, oznacza upadek. Sprawdza to `node test/niedokrecone.js`.
- Noseslide i tailslide: na krawędzi leży koniec deski, więc zasięg łapania liczy się od nosa lub ogona (`reach` w `src/physics.js`), a nie od środka deski. Jak często który grind łapie: `node test/wskok.js`.
- Boned Ollie: po wybiciu obie gałki w górę i przytrzymane, nos deski idzie w dół. Tuż przed lądowaniem deska prostuje się sama.
- Kąt deski: przy wybiciu najwyżej ok. 45 stopni, w zwykłym ollie poziomo, w Boned Ollie nos schodzi płynnie do 15 stopni. Tak chce właściciel, choć w klipie z Session kąty są większe.
- Ręce: pozy `ARM` i `PUSHARM` w `src/skater.js` to kierunki ramienia i przedramienia z nagrania ruchu skatera (mocap.cs.cmu.edu, osoba 134, dane wolno używać bez ograniczeń). Skręt rękawa w barku liczy `shoulder`.
- Kostka przechyla się na bok najwyżej o ok. 32 stopnie, więc przy wybiciu but opiera się krawędzią, a nie staje razem z deską.
- Postać z bliska rysuje `node test/zblizenie.js`.
- Ruch 360 flipa jest wzorowany na klipie ze strony Session w Steam: kąt nosa to tablica `TRE` w `src/skater.js`.
- Gałki rozpoznaje `stickShape`, a stronę obrotu deski `slideSide`, obie w `src/physics.js`.

## Chodzenie i skateshop
- `S.mode==='walk'`: ruch w `stepWalk` (`src/physics.js`), animacja w `walkPose` (`src/skater.js`), kamera w `walkCam` (`src/main.js`).
- Skateshop i przystanek: niewidoczne ściany do kolizji są w `src/world.js` (`SHOP`, `STOP`), wygląd w `src/scene.js` (`shop`, `busStop`). Sklep jest obrócony: `SHOP.at(u, v)` zamienia układ sklepu na plac, `SHOP.loc(u, v)` odwrotnie. Otoczenie sklepu: `YARD` i `yard`.
- Rozkład jazdy (`src/bus.js`) obejmuje dni od 2026-12-23 do 2027-01-12. Nowy okres: zapisz strony z rj.transportgzm.pl i uruchom `tools/rozklad.py`.
- Zejście ze slajdu: L2 obraca deskę w lewo, R2 w prawo, już na przeszkodzie i jeszcze w locie. Bez spustu deska spada bokiem, a powyżej 2,3 m/s kończy się to upadkiem. Wybicie bez spustu prostuje deskę. Sprawdza to `node test/zejscia.js`.
- Chodzenie wysyła zdarzenia `step` (`v` to prędkość) i `land` z `foot: true`. Oba mają własne dźwięki butów w `src/audio.js`.
- Sklep nazywa się KORPOW. Logo to `assets/korpow.webp` (maska ze strony sklepu). Karta z linkiem: `card` i `openK` w `src/main.js`. Przeglądarka nie uznaje przycisku pada za kliknięcie, dlatego link trzeba kliknąć albo dotknąć.

## Deska i miejsce przy murkach
- Kształt blatu (obrys, podgięcia, wklęśnięcie) jest liczony w `src/deck.js` z wymiarów prawdziwego blatu 8,5 cala. Stopy, kolizje z rurkami i deski w sklepie biorą kształt stamtąd. `src/board.js` to same trucki i kółka.
- Profil blatu: kąty, promień i głębokość wklęśnięcia są z tabeli Powell Peralta (K15), a fala wzdłuż blatu (`ang`, `DEPTH`) z pomiaru gotowego modelu 3D. Z tego modelu wzięto tylko liczby, nie siatkę. Podgląd samej deski: `node test/deska.js`.
- Podczas jazdy `sideClear` w `src/physics.js` odsuwa deskę od murka, zanim noga lub blat w niego wejdzie. Cały plac sprawdza `node test/przenikanie.js` (przeglądarka).
- Ruch nóg przy odpychaniu sprawdza `node test/push.js`. Z nazwą pliku zapisuje klatki do obejrzenia.

## Wygląd placu i otoczenia
- Płyty placu nie są namalowane w teksturze. `tile_c` i `plate_c` to samo ziarno kamienia (1,2 m na powtórzenie), a podział na płyty, fugi, odcienie i brud liczy shader `SLAB` w `src/gfx.js` (opcja `floor`: `plaza`, `wall`).
- Cały plac, zjazdy i taras mają te same płyty z grubego granitu: 1,25 m (u) na 1,027 m (v), linie od u = -3,55 i v = -2,1, a co 10 na 11 płyt szeroka dylatacja. Tak chce właściciel, choć na ortofotomapie płyty z dala od pomnika mają 1,00 na 0,75 m. Nowa nawierzchnia dostaje je przez `look:'plate'`.
- `look` w `src/world.js` zmienia sam wygląd wierzchu bryły. Fizyka i dźwięk dalej patrzą na `mat`.
- `bounce` w `Gfx.patch` to światło odbite od placu na bokach murków. Bez niego strona w cieniu jest prawie czarna.
- Ulica, chodniki, znaki, stojaki, maszty i wiadukt: `ground`, `props` i `viaduct` w `src/scene.js`. Skarpa za ulicą i nasyp na południu są też w fizyce (`hill` w `src/world.js`).

## Znane braki
- Stuk kółek na fugach liczy jeszcze stare płyty 60 cm (`spacing` w `src/audio.js`, plik czata).
- Dźwięki są do poprawy (opinia właściciela z 2026-12-23).
- Łapanie flipa jak w Session jest na później, a duży panel suwaków fizyki czeka na decyzję właściciela.
- Shove-ity, slajdy, graby i manuale nie były porównane z nagraniami z Session.
- Wysokości murków i liczba stopni są oszacowane ze zdjęć.
- Płynność na telefonie nie była mierzona.
