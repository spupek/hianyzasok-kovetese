# Hiányzások követése

Egy statikus webes alkalmazás, amely segít a tanév és a hiányzások követésében. A projekt célja, hogy átláthatóvá tegye a tanulók mulasztásait, és előrejelzést adjon a tanév végére várható hiányzások alakulásáról.

Az alkalmazás megtekinthető a következő linken: https://spupek.github.io/hianyzasok-kovetese/

## A projekt célja

A fő cél, hogy a felhasználók (tanárok, diákok, szülők) egyszerűen nyilvántarthassák a hiányzásokat, és láthassák, mennyire vannak még a biztonságos keretek között. Az alkalmazás a következőket támogatja:

- **Tanév és naptár kezelése**: a tanév kezdete, vége, valamint a szünetek (őszi szünet, téli szünet stb.) konfigurálhatók.
- **Hiányzások naplózása**: naplózhatók a hiányzások órában, naplószerkesztéssel és gyors dátumválasztókkal.
- **Előrejelzés**: a naplózott adatok alapján statisztikai módszerekkel (empirikus Bayes, közeli trend, szezonális súlyok) becsüli meg a tanév végére várható mulasztott órákat, és 85%-os megbízhatósági sávot is megjelenít.
- **Vizuális visszajelzés**: SVG-alapú mérőszámok és állapotsávok mutatják, mennyi az eltelt tanítási idő és mennyi a felhasznált hiányzás a 250 órás kereten belül.

## Fő funkciók

- Egyszerű összesítő nézet és tételes napló nézet
- Tanév végéig tartó előrejelzés és riasztások
- Szünetek és tanítás nélküli napok kezelése
- Adatok tárolása a böngésző `localStorage`-ában

## Technológiai háttér

- TypeScript, esbuild
- Vitest (unit tesztek), Playwright (integrációs tesztek)
- Statikus HTML/CSS/JS felület

## Parancsok

```bash
npm run build          # build
npm run typecheck      # típusellenőrzés
npm test               # unit tesztek
npm run test:integration  # Playwright tesztek
npm run check          # typecheck + build + unit tesztek (a CI "checks" job equivalents)
npm run serve          # build + helyi szerver
```

## CI és branch protection

A `.github/workflows/ci.yml` minden pull requestet és minden `main`-re történő
pushot ellenőrizzi: típusellenőrzés, build, unit tesztek és a teljes Playwright
BDD suite. A két job neve egyben a kötelező status check neve is:

- `checks` – typecheck, build, unit tesztek
- `integration-tests` – Playwright (smoke + functional)

Ezek kötelezővé tétele blokkolja a `main`-be való mergelést, ha valamelyik
meghiúsul. A beállítás a repository beállításaiban (Settings → Rules → Rulesets,
vagy paranccsal):

```bash
gh api -X POST repos/SPUPEK/hianyzasok-kovetese/rulesets \
  --input - <<'JSON'
{
  "name": "Protect main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/main"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_linear_history" },
    {
      "type": "pull_request",
      "parameters": {
        "allowed_merge_methods": ["squash"],
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "required_status_checks": [
          { "context": "checks" },
          { "context": "integration-tests" }
        ],
        "strict_required_status_checks_policy": true,
        "do_not_enforce_on_create": false
      }
    }
  ]
}
JSON
```

Megjegyzések:

- `required_approving_review_count: 0` marad: egyszemélyes fenntartójú repónál a
  saját PR-ját senki nem approválhatja, és a release-please bot PR-jét sem
  lehetne automatikusan approvolni. A szigorúságot a kötelező status check-ek
  és a PR-követelmény adják. Több fejlesztő esetén emeld 1-re.
- `strict_required_status_checks_policy: true` megköveteli, hogy a branch
  a legfrissebb `main`-nel frissítve is zöld legyen merge előtt.
- Új job hozzáadása a `ci.yml`-hez után a nevét itt is fel kell venni a
  `required_status_checks` listába, különben nem lesz kötelező.
