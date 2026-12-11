import { t } from "@lingui/core/macro";

import { LEVEL_CODES, type PlayerLevel } from "@/shared/lib/player";

export const STEPS = [
  {
    get title() {
      return t`O Tobie`;
    },
    get description() {
      return t`Imię, strona kortu, od kiedy grasz, co Cię interesuje`;
    },
  },
  {
    get title() {
      return t`Twój poziom`;
    },
    get description() {
      return t`Opis, który do Ciebie pasuje`;
    },
  },
  {
    get title() {
      return t`Twoje kluby`;
    },
    get description() {
      return t`Gdzie zwykle grasz`;
    },
  },
] as const;

interface LevelDescription {
  value: PlayerLevel;
  code: string;
  title: string;
  points: string[];
}

// D-065
export const LEVELS: LevelDescription[] = [
  {
    value: "D",
    code: LEVEL_CODES.D,
    get title() {
      return t`Dopiero zaczynam`;
    },
    get points() {
      return [
        t`Odbicia od ściany wciąż mnie zaskakują, wymiany są krótkie.`,
        t`Uczę się, gdzie stać i kiedy podejść do siatki.`,
        t`Wydarzenia: jeszcze nie, albo pierwsze americano dla początkujących.`,
      ];
    },
  },
  {
    value: "C3_C2",
    code: LEVEL_CODES.C3_C2,
    get title() {
      return t`Gram dla frajdy`;
    },
    get points() {
      return [
        t`Utrzymuję wymianę z końca kortu i odbijam piłkę po tylnej ścianie, jeśli nie leci za szybko.`,
        t`Gram przy siatce, ale wolej nie zawsze siedzi.`,
        t`Gram americano i mexicano w kategoriach C, zwykle w środku stawki.`,
      ];
    },
  },
  {
    value: "C1_B3",
    code: LEVEL_CODES.C1_B3,
    get title() {
      return t`Łapię rytm`;
    },
    get points() {
      return [
        t`Piłki po jednej ścianie odbieram pewnie, po dwóch jeszcze bywa różnie.`,
        t`Lobem odsuwam rywali od siatki; bandeję już gram, choć nie zawsze tam, gdzie chcę.`,
        t`W kategoriach C bywam na podium i próbuję sił w B.`,
      ];
    },
  },
  {
    value: "B2_B1",
    code: LEVEL_CODES.B2_B1,
    get title() {
      return t`Gram pewnie`;
    },
    get points() {
      return [
        t`Ściany, także dwie, rzadko są dla mnie problemem; kontruję po ścianie.`,
        t`Bandeją i viborą utrzymuję się przy siatce, wolejem kończę punkt.`,
        t`W kategoriach B walczę o podium; gram w lidze albo w turniejach PZP.`,
      ];
    },
  },
  {
    value: "A",
    code: LEVEL_CODES.A,
    get title() {
      return t`Gram turniejowo`;
    },
    get points() {
      return [
        t`Mam pełen zestaw: bandeja, vibora i smecz, który kończy punkt, także wyrzucony za kort.`,
        t`Z partnerem gramy taktycznie przez cały mecz.`,
        t`Regularnie gram turnieje PZP i najwyższe kategorie wydarzeń, bywam na podium.`,
      ];
    },
  },
];
