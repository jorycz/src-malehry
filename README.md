# Malé hry

Jednoduché HTML hry pro malé děti. Statický web bez serverové části a bez externích závislostí, všechny cesty jsou relativní,
takže web funguje na vlastním serveru, na github.io v podsložce i po otevření `docs/index.html` z disku.

## Přidání hry

1. Vytvořit složku hry s `index.html`, např. `docs/puzzle/index.html`. Společný vzhled a tlačítko domů jsou v `docs/shared/style.css`, vzor je `docs/pexeso/`.
   Tlačítko pro celou obrazovku přidá `<script src="../shared/fullscreen.js"></script>`.
   Při dotyku kartičky se volá `tapSound()` z `docs/shared/tap.js`, ve všech hrách zní stejně.
2. Přidat řádek do `docs/games.js`. Dlaždice na úvodní stránce se vytvoří sama.

## Hry s obrázky

Obrázky jsou emoji v seznamu `PICTURES` v `docs/shared/cards.js`, společném pro všechny hry. Kartičky a mřížka jsou v `cards.js` a `cards.css` tamtéž.

- **Pexeso**: pro 1 až 5 hráčů, kdo najde dvojici, dostane bod a hraje dál. Barvy hráčů, velikosti a volby čekání jsou konstanty na začátku `docs/pexeso/game.js`.
- **Schovávaná**: ťuknutí obrázek schová nebo ukáže, dítě hádá, který chybí. Tlačítko 🔄 začne znovu s jinými obrázky.
  Velikosti jsou na začátku `docs/schovavana/game.js`.
- **Třídění**: dítě přetáhne obrázek na místo, kam patří (nebo ťukne na obrázek a pak na místo). Místa a úrovně jsou na začátku
  `docs/trideni/game.js`. Nové místo = skupina v `PICTURE_GROUPS`, obrázek `docs/trideni/<místo>.svg` a řádek v `PLACES`.
- **Velikosti**: dítě seřadí 3 až 5 velikostí stejného obrázku zleva od nejmenší po největší. Řad může být víc, každá má jiný obrázek.
  Velikosti jsou v `SCALES` na začátku `docs/velikosti/game.js`.
- **Malé Počítání**: dítě označí pole, vyťuká číslo, pak druhé a `=` ukáže výsledek. Všechno jsou obrázky zvířat, ovoce a zeleniny.
  Obrázky jsou v `COUNTED` a nejvyšší počty v `LIMITS` na začátku `docs/male-pocitani/game.js`.
- **Velké Počítání**: hra vymyslí příklad s čísly, dítě vyťuká výsledek a správný zezelená. `=` výsledek prozradí, nový příklad dá 🔄.
  Rozsahy čísel pro tři obtížnosti jsou v `LEVELS` na začátku `docs/velke-pocitani/game.js`.
- **Metro**: dítě ťukáním otáčí dlaždice s tunelem, dokud nevede od metra do stanice. Správná cesta je vždy jen jedna (`docs/metro/puzzle.js`).
  Po spojení zazní gong, hlášení o zavírání dveří (`doors.mp3`, nahrávka z pražského metra, CC0) a zvuk jízdy (`sound.js`).
  Po dojetí se ukáže jméno stanice trasy A a mapa celé trasy se směrem jízdy a aktuální stanicí (na výšku svislá),
  další hra jede do následující. Velikosti a trasy (`LINES`) jsou na začátku `docs/metro/game.js`.

Společné pro obě počítání je `docs/shared/counting.js` a `counting.css`.
Přetahování obrázků (Třídění, Velikosti) je v `docs/shared/drag.js` a `drag.css`.

## Nasazení

Web je ve složce `docs/`, protože jen tu (nebo kořen repozitáře) umí GitHub Pages zveřejnit z větve bez workflow.

Jednou nastavit *Settings → Pages → Deploy from a branch → `main`, `/docs`*. Pak se zveřejní každý push do `main`.
Soubor `docs/.nojekyll` vypíná zpracování Jekyllem, soubory se zveřejní tak, jak jsou.
