# Jesteś Impostorem!

## Uruchomienie krok po kroku

### A. Firebase (darmowy plan Spark, bez karty)
1. Wejdź na https://console.firebase.google.com i utwórz nowy projekt (Google Analytics nie jest potrzebne).
2. **Authentication** → Rozpocznij → Metoda logowania → włącz **Anonimowe**.
3. **Firestore Database** → Utwórz bazę danych → tryb produkcyjny → region w Europie.
   Potem zakładka **Reguły**: usuń wszystko, wklej zawartość pliku `firestore.rules` i kliknij **Opublikuj**.
4. Ustawienia projektu (koło zębate) → Twoje aplikacje → ikona `</>` (aplikacja internetowa).
   Skopiuj `apiKey`, `authDomain`, `projectId` i `appId` do pliku `firebase-config.js`.

Te cztery wartości nie są hasłem i mogą być w publicznym repozytorium. Dostęp do danych ograniczają reguły z kroku 3.

### B. GitHub Pages
1. Utwórz na GitHubie nowe publiczne repozytorium, np. `impostor`.
2. **Add file → Upload files** i przeciągnij całą zawartość tego folderu (razem z folderem `fonts`).
   `index.html` musi leżeć w głównym katalogu repozytorium. Kliknij **Commit changes**.
3. **Settings → Pages** → Source: **Deploy from a branch** → gałąź `main`, folder `/ (root)` → **Save**.
4. Po chwili gra będzie pod adresem `https://TWOJA-NAZWA.github.io/impostor/`.

### C. Test
Otwórz adres na dwóch urządzeniach. Na jednym stwórz pokój, na drugim dołącz.

## Gdy coś nie działa
- „Nie można połączyć z serwerem gry” – sprawdź `firebase-config.js` i czy logowanie anonimowe jest włączone.
- „Serwer odrzucił tę akcję” – sprawdź, czy reguły są wklejone i opublikowane.
- Otwieranie `index.html` dwuklikiem z dysku nie zadziała. Grę trzeba otwierać przez adres strony.

## Zabezpieczenia i ich granice
- Hasło pokoju odsiewa przypadkowe osoby, ale nie jest mocnym zabezpieczeniem. Nie używaj haseł z innych kont.
- Wygaszanie lobby działa w przeglądarkach graczy. Przeciw botom warto później włączyć **Firebase App Check**.
