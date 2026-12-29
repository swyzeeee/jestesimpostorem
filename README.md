# Jesteś Impostorem!

## A. Supabase
1. Wejdź na https://supabase.com i utwórz nowy projekt (region w Europie).
2. **SQL Editor → New query**: wklej całą zawartość `supabase-setup.sql` i kliknij **Run**.
3. **Authentication → Sign In / Providers**: włącz **Allow anonymous sign-ins** i zapisz.
4. Skopiuj **Project URL** (przycisk **Connect**) oraz klucz **publishable** / **anon**
   (**Project Settings → API Keys**) i wklej do `supabase-config.js`.

Klucz publishable/anon może być w publicznym repozytorium. Klucza **secret** / **service_role** nigdy tam nie wklejaj.

## B. GitHub Pages
1. Utwórz publiczne repozytorium, np. `impostor`.
2. **Add file → Upload files**: przeciągnij wszystkie pliki i folder `fonts`. `index.html` ma być w głównym katalogu.
3. **Settings → Pages → Deploy from a branch**: `main`, `/ (root)` → **Save**.
4. Gra będzie pod `https://TWOJA-NAZWA.github.io/impostor/`.

## C. Test
Otwórz adres na dwóch urządzeniach: na jednym stwórz pokój, na drugim dołącz.
Dwuklik na `index.html` z dysku nie zadziała.

## Gdy coś nie działa
- „Nie można połączyć z serwerem gry”: sprawdź `supabase-config.js` i logowanie anonimowe.
- „Serwer odrzucił tę akcję” / „Coś poszło nie tak”: uruchom ponownie `supabase-setup.sql`. Szczegóły błędu są w konsoli (F12).

## Ograniczenia
- Hasło pokoju odsiewa przypadkowe osoby, ale nie jest mocnym zabezpieczeniem.
- Supabase limituje liczbę anonimowych logowań z jednego adresu IP na godzinę.
