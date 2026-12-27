# Malé hry

Jednoduché HTML hry pro malé děti. Statický web bez serverové části a bez externích závislostí, všechny cesty jsou relativní,
takže web funguje na vlastním serveru, na github.io v podsložce i po otevření `html/index.html` z disku.

## Přidání hry

1. Vytvořit složku hry s `index.html`, např. `html/puzzle/index.html`. Společný vzhled a tlačítko domů jsou v `html/shared/style.css`, vzor je `html/pexeso/`.
2. Přidat řádek do `html/games.js`. Dlaždice na úvodní stránce se vytvoří sama.

## Hry s obrázky

Obrázky jsou emoji v seznamu `PICTURES` v `html/shared/cards.js`, společném pro všechny hry. Kartičky a mřížka jsou v `cards.js` a `cards.css` tamtéž.

- **Pexeso**: pro 1 až 5 hráčů, kdo najde dvojici, dostane bod a hraje dál. Barvy hráčů, velikosti a volby čekání jsou konstanty na začátku `html/pexeso/game.js`.
- **Schovávaná**: ťuknutí obrázek schová nebo ukáže, dítě hádá, který chybí. Tlačítko 🔄 začne znovu s jinými obrázky.
  Velikosti jsou na začátku `html/schovavana/game.js`.
- **Třídění**: dítě přetáhne obrázek na místo, kam patří (nebo ťukne na obrázek a pak na místo). Místa a úrovně jsou na začátku
  `html/trideni/game.js`. Nové místo = skupina v `PICTURE_GROUPS`, obrázek `html/trideni/<místo>.svg` a řádek v `PLACES`.
- **Velikosti**: dítě seřadí 3 až 5 velikostí stejného obrázku zleva od nejmenší po největší. Řad může být víc, každá má jiný obrázek.
  Velikosti jsou v `SCALES` na začátku `html/velikosti/game.js`.

Přetahování obrázků (Třídění, Velikosti) je v `html/shared/drag.js` a `drag.css`.

## Nasazení

Web je ve složce `html/`. Na CT `dev-malehry` ho z větve `main` nasazuje playbook `guest-malehry.yml` z repozitáře ansible-home.
