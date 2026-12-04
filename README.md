# Clover – polskie usługi publiczne

Rozszerzenie dla Firefoksa i lokalny host Native Messaging, które tworzą kontrolowany most do pracy z oficjalnymi polskimi usługami publicznymi w domenach `gov.pl` i `mf.gov.pl`.

Projekt jest otwartym oprogramowaniem na licencji Mozilla Public License 2.0.

## Najważniejsze zabezpieczenia

- rozszerzenie działa wyłącznie na stronach HTTPS w domenach `gov.pl` i `mf.gov.pl`;
- nie odczytuje ciasteczek, pamięci sesji ani bazy haseł Firefoksa;
- pola haseł, tokenów i kodów jednorazowych są rozpoznawane i blokowane;
- wysyłka, podpis, zatwierdzenie, usunięcie i płatność wymagają jawnego potwierdzenia;
- komunikacja z hostem odbywa się przez Firefox Native Messaging i lokalne gniazdo Unix z prawami `0600`;
- projekt nie zawiera telemetrii, reklam ani zdalnie ładowanego kodu.

Pełny opis przetwarzania danych znajduje się w [PRIVACY.md](PRIVACY.md).

## Struktura projektu

- `extension/` — kod rozszerzenia Firefox;
- `native-host/` — lokalny host Native Messaging, klient CLI oraz skrypty instalacji i weryfikacji;
- `scripts/build_extension.sh` — budowanie paczki ZIP do AMO;
- `.github/workflows/validate.yml` — automatyczna kontrola składni i pakietu.

## Budowanie rozszerzenia

Wymagane są `bash`, `python3` i `zip`.

```bash
./scripts/build_extension.sh
```

Gotowa paczka powstaje w katalogu `dist/`. Do walidacji zgodnej z Mozilla Add-ons można dodatkowo uruchomić:

```bash
npx --yes web-ext lint --source-dir extension
```

## Instalacja lokalnego hosta

Po zainstalowaniu podpisanego rozszerzenia z AMO uruchom na każdym komputerze:

```bash
./native-host/install_native_host.sh
./native-host/verify_installation.sh
```

Skrypt tworzy datowane kopie zastępowanych plików. Nie wyłącza wymogu podpisu rozszerzeń i nie modyfikuje danych logowania Firefoksa.

## Aktualizacje

1. Zmień kod i podnieś numer `version` w `extension/manifest.json`.
2. Uruchom walidację i zbuduj ZIP.
3. Opublikuj zmianę w GitHubie i utwórz wydanie/tag, np. `v1.0.1`.
4. Wgraj ZIP jako nową wersję istniejącego dodatku w Mozilla Add-ons. Identyfikator `clover-government-services@bastion-biznesu.pl` musi pozostać bez zmian.
5. Po podpisaniu i zatwierdzeniu przez Mozilla Firefox pobierze aktualizację rozszerzenia automatycznie.
6. Jeżeli zmienił się katalog `native-host/`, uruchom ponownie skrypt instalacyjny na każdym komputerze.

GitHub nie publikuje wersji w AMO automatycznie. Można to później zautomatyzować przez GitHub Actions i API Mozilla Add-ons, przechowując klucze wyłącznie jako sekrety repozytorium. Host Native Messaging jest komponentem systemowym i nie jest aktualizowany przez Firefox Sync ani AMO.

## Zgłaszanie problemów

W zgłoszeniach nie umieszczaj haseł, kodów jednorazowych, tokenów, identyfikatorów sesji ani danych z formularzy urzędowych.

## Licencja

[Mozilla Public License 2.0](LICENSE)
