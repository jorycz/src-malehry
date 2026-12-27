# Malé hry

Jednoduché HTML hry pro malé děti. Statický web bez serverové části a bez externích závislostí, všechny cesty jsou relativní,
takže web funguje na vlastním serveru, na github.io v podsložce i po otevření `html/index.html` z disku.

## Přidání hry

1. Vytvořit složku hry s `index.html`, např. `html/puzzle/index.html`. Společný vzhled a tlačítko domů jsou v `html/shared/style.css`, vzor je `html/pexeso/`.
2. Přidat řádek do `html/games.js`. Dlaždice na úvodní stránce se vytvoří sama.

## Pexeso

Velikosti, obrázky a délka pauzy jsou konstanty na začátku `html/pexeso/game.js`.

## Nasazení

Web je ve složce `html/`. Na CT `dev-malehry` ho z větve `main` nasazuje playbook `guest-malehry.yml` z repozitáře ansible-home.
