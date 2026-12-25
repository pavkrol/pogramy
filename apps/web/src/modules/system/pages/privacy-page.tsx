import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { LanguageToggle } from "@/shared/components/language-toggle";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Wordmark } from "@/shared/components/wordmark";

const CONTACT_EMAIL = "kontakt@pogramy.app";

const Section = ({ title, children }: { title: ReactNode; children: ReactNode }) => (
  <section className="flex flex-col gap-3">
    <h2 className="text-title-3">{title}</h2>
    {children}
  </section>
);

const List = ({ children }: { children: ReactNode }) => (
  <ul className="flex list-disc flex-col gap-1.5 pl-5">{children}</ul>
);

const Mail = () => (
  <a
    href={`mailto:${CONTACT_EMAIL}`}
    className="rounded-sm font-bold text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    {CONTACT_EMAIL}
  </a>
);

// SR-DATA-10: what the app collects now; a new kind of processing updates this page and its date.
export const PrivacyPage = () => (
  <div className="flex min-h-dvh flex-col px-5 pt-6 pb-16 md:px-10 md:pt-10 md:pb-24 xl:px-22">
    <header className="flex items-center justify-between">
      <Link
        to="/"
        aria-label={t`Pogramy`}
        className="flex rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Wordmark />
      </Link>
      <div className="-mr-3 flex items-center">
        <LanguageToggle />
        <ThemeToggle />
      </div>
    </header>
    <main className="mx-auto mt-8 flex w-full max-w-170 flex-col gap-8 text-body md:mt-14">
      <div className="flex flex-col gap-3">
        <h1 className="text-title-1">
          <Trans>Polityka prywatności</Trans>
        </h1>
        <p className="text-body-sm text-muted-foreground">
          <Trans>Obowiązuje od 25 grudnia 2026 r.</Trans>
        </p>
        <p>
          <Trans>
            Pogramy jest w trakcie rozwoju. Ta polityka opisuje to, co aplikacja zbiera teraz. Gdy
            zacznie zbierać coś nowego, zmienimy ją i datę powyżej.
          </Trans>
        </p>
      </div>

      <Section title={<Trans>Kto odpowiada za Twoje dane</Trans>}>
        <p>
          <Trans>
            Administratorem danych jest Paweł Król. W każdej sprawie dotyczącej danych napisz na{" "}
            <Mail />.
          </Trans>
        </p>
      </Section>

      <Section title={<Trans>Konto demonstracyjne</Trans>}>
        <p>
          <Trans>
            Konto demonstracyjne jest wspólne dla wszystkich odwiedzających i nie wymaga podania
            żadnych danych. Gdy z niego korzystasz, zapisujemy:
          </Trans>
        </p>
        <List>
          <li>
            <Trans>moment wejścia na konto,</Trans>
          </li>
          <li>
            <Trans>
              jakie działania wykonujesz, np. wysłanie zaproszenia albo zmianę profilu, i czy się
              udały,
            </Trans>
          </li>
          <li>
            <Trans>losowy identyfikator wizyty, który łączy te działania.</Trans>
          </li>
        </List>
        <p>
          <Trans>
            Nie zapisujemy adresu IP, przeglądarki ani treści, które wpisujesz. Robimy to, żeby
            wiedzieć, czy ktoś korzysta z konta demonstracyjnego i czy nikt go nie nadużywa.
            Podstawą jest nasz prawnie uzasadniony interes (art. 6 ust. 1 lit. f RODO). Zapisy
            usuwamy po 30 dniach. Nie wiemy, kim jesteś, więc nie możemy ich przypisać do Ciebie
            (art. 11 RODO).
          </Trans>
        </p>
        <p>
          <Trans>
            To, co wpiszesz na tym koncie (opis, wiadomości), widzą kolejni odwiedzający do północy,
            gdy konto wraca do stanu początkowego. Nie podawaj tam swoich danych.
          </Trans>
        </p>
      </Section>

      <Section title={<Trans>Twoje konto</Trans>}>
        <p>
          <Trans>
            Gdy zakładasz konto, przetwarzamy dane, które podajesz, i te, które powstają, gdy
            korzystasz z aplikacji:
          </Trans>
        </p>
        <List>
          <li>
            <Trans>adres e-mail i hasło (zapisane tak, że nie da się go odczytać),</Trans>
          </li>
          <li>
            <Trans>
              profil: imię lub pseudonim, zdjęcie, opis, poziom, stronę kortu, od kiedy grasz, jak
              grasz (mecze, treningi, turnieje) i kluby,
            </Trans>
          </li>
          <li>
            <Trans>to, kiedy możesz grać,</Trans>
          </li>
          <li>
            <Trans>
              zaproszenia do gry, wiadomości, oceny po grze, znajomych, obserwowanych i
              zablokowanych graczy,
            </Trans>
          </li>
          <li>
            <Trans>
              zgłoszenia, które wysyłasz lub które Ciebie dotyczą, i decyzje w ich sprawie,
            </Trans>
          </li>
          <li>
            <Trans>ustawienia powiadomień, język i datę akceptacji tej polityki.</Trans>
          </li>
        </List>
        <p>
          <Trans>
            Przetwarzamy je, żeby aplikacja działała dla Ciebie tak, jak przy zakładaniu konta (art.
            6 ust. 1 lit. b RODO). Rozpatrywanie zgłoszeń i ochrona przed nadużyciami to nasz
            prawnie uzasadniony interes (art. 6 ust. 1 lit. f RODO). Twój profil widzą inni gracze,
            a zaproszenia i wiadomości – ich odbiorcy.
          </Trans>
        </p>
      </Section>

      <Section title={<Trans>Dane techniczne</Trans>}>
        <List>
          <li>
            <Trans>
              Ciasteczko sesji utrzymuje zalogowanie. Bez niego aplikacja nie działa, dlatego nie
              pytamy o zgodę. Nie używamy ciasteczek analitycznych ani reklamowych.
            </Trans>
          </li>
          <li>
            <Trans>
              W pamięci przeglądarki zapisujemy motyw, język, niedokończony onboarding, link z
              zaproszenia i to, czy zamknięto pasek konta demonstracyjnego. Te dane zostają na Twoim
              urządzeniu.
            </Trans>
          </li>
          <li>
            <Trans>
              Logi serwera zapisują otwierany adres i skrócony adres IP, bez jego końcówki. Służą do
              szukania błędów; Railway przechowuje je przez 7 dni.
            </Trans>
          </li>
          <li>
            <Trans>
              Żeby ograniczyć liczbę prób logowania i działań, serwer używa pełnego adresu IP: w
              pamięci przez najwyżej godzinę, a w bazie danych przez dobę od ostatniej próby
              logowania.
            </Trans>
          </li>
        </List>
      </Section>

      <Section title={<Trans>Komu powierzamy dane</Trans>}>
        <p>
          <Trans>Dane przetwarzają w naszym imieniu:</Trans>
        </p>
        <List>
          <li>
            <Trans>Railway – serwer i baza danych (w Unii Europejskiej),</Trans>
          </li>
          <li>
            <Trans>
              Cloudflare – strona, zdjęcia profilowe, kopie zapasowe bazy i przekazywanie poczty z{" "}
              {CONTACT_EMAIL},
            </Trans>
          </li>
          <li>
            <Trans>Resend – wysyłka e-maili,</Trans>
          </li>
          <li>
            <Trans>
              Anthropic (przetwarzanie w USA) – automatyczne sprawdzanie opisów i zdjęć profilu pod
              kątem treści łamiących zasady. Przekazujemy tylko treść opisu albo zdjęcie, bez
              imienia i adresu e-mail. Anthropic nie używa ich do trenowania modeli i usuwa je w
              ciągu 30 dni, a treści oznaczone przez jego systemy bezpieczeństwa może przechowywać
              do 2 lat.
            </Trans>
          </li>
        </List>
        <p>
          <Trans>
            To firmy z USA. Gdy dane trafiają poza Europejski Obszar Gospodarczy, chronią je
            standardowe klauzule umowne zatwierdzone przez Komisję Europejską lub EU-US Data Privacy
            Framework. Nie sprzedajemy danych i nie pokazujemy reklam.
          </Trans>
        </p>
      </Section>

      <Section title={<Trans>Jak długo przechowujemy dane</Trans>}>
        <List>
          <li>
            <Trans>
              konto – do jego usunięcia; usunięcie kasuje dane osobowe, a w historii innych graczy
              zostaje konto bez nich,
            </Trans>
          </li>
          <li>
            <Trans>rozmowy – 12 miesięcy od ostatniej wiadomości,</Trans>
          </li>
          <li>
            <Trans>powiadomienia – 30 dni,</Trans>
          </li>
          <li>
            <Trans>sprawdzone wersje opisu profilu – 30 dni od decyzji,</Trans>
          </li>
          <li>
            <Trans>
              zdjęcie profilowe odrzucone przy automatycznym sprawdzaniu – 30 dni od decyzji, żeby
              można było poprosić o sprawdzenie,
            </Trans>
          </li>
          <li>
            <Trans>zapisy konta demonstracyjnego – 30 dni,</Trans>
          </li>
          <li>
            <Trans>kopie zapasowe bazy – 30 dni; usunięte dane znikają z nich w tym czasie.</Trans>
          </li>
        </List>
      </Section>

      <Section title={<Trans>Twoje prawa</Trans>}>
        <p>
          <Trans>
            Masz prawo dostępu do swoich danych, ich sprostowania, usunięcia, ograniczenia
            przetwarzania i przeniesienia, a także sprzeciwu wobec przetwarzania opartego na naszym
            prawnie uzasadnionym interesie. Profil zmienisz i konto usuniesz w „Profilu”. W innych
            sprawach napisz na <Mail />.
          </Trans>
        </p>
        <p>
          <Trans>
            Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2,
            00-193 Warszawa, uodo.gov.pl).
          </Trans>
        </p>
        <p>
          <Trans>
            Opisy i zdjęcia profilu sprawdza model AI, który może je zatwierdzić albo odrzucić bez
            udziału człowieka. Odrzuconych treści nie widzą inni gracze. Przez 30 dni od odrzucenia
            możesz poprosić, żeby sprawdził je człowiek. O zawieszeniu konta zawsze decyduje
            człowiek.
          </Trans>
        </p>
      </Section>
    </main>
  </div>
);
