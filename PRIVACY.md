# Polityka prywatności — Clover Firefox Government Services Bridge

Dodatek służy do lokalnej, kontrolowanej przez użytkownika obsługi oficjalnych stron administracji publicznej w domenach `gov.pl` i `mf.gov.pl`.

## Przetwarzane dane

Na wyraźne polecenie lokalnego użytkownika dodatek może przekazać do lokalnej aplikacji Native Messaging:

- adres i tytuł otwartej karty administracji publicznej;
- widoczną treść strony i etykiety kontrolek;
- dane wpisane w zwykłe pola formularza;
- informacje identyfikujące osobę lub organizację oraz treść korespondencji widoczną na stronie.

Dodatek blokuje odczyt wartości pól hasła, kodów jednorazowych, tokenów i innych rozpoznanych pól uwierzytelniających. Nie odczytuje ciasteczek, pamięci sesji, lokalnej pamięci strony ani baz haseł.

## Cel i odbiorcy

Dane są używane wyłącznie do wykonania polecenia użytkownika na jego komputerze. Są przekazywane przez Firefox Native Messaging do lokalnego procesu i dalej przez gniazdo systemowe dostępne tylko dla bieżącego użytkownika. Twórca dodatku nie otrzymuje tych danych. Dodatek nie używa telemetrii, reklam ani zewnętrznych serwerów analitycznych.

## Przechowywanie i synchronizacja

Dodatek nie zapisuje treści stron ani danych formularzy. Stan połączenia jest lokalny i techniczny. Dane stron oraz ustawienia mostu nie są umieszczane w `storage.sync` i nie są synchronizowane przez Firefox Sync. Firefox Sync może synchronizować jedynie samą instalację dodatku między desktopami, jeśli użytkownik włączy synchronizację dodatków.

## Kontrola użytkownika

Użytkownik może w każdej chwili wyłączyć lub usunąć dodatek w `about:addons` oraz odinstalować lokalnego hosta. Czynności wysyłki, podpisu, zatwierdzenia, usunięcia i płatności wymagają odrębnego, jednoznacznego potwierdzenia.
