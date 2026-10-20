import type { TOURNAMENT_EXPERIENCES } from "@pogramy/validation";

import {
  LEVEL_CODES,
  type PlayerLevel,
  type PreferredSide,
  SIDE_LABELS,
} from "@/shared/lib/player";

export interface Choice<T extends string> {
  value: T;
  label: string;
}

export const STEPS = [
  { title: "O Tobie", description: "Imię, strona kortu, od kiedy grasz" },
  { title: "Twój poziom", description: "Opis, który do Ciebie pasuje" },
  { title: "Twoje kluby", description: "Gdzie zwykle grasz" },
] as const;

export const SIDES: Choice<PreferredSide>[] = (["LEFT", "RIGHT", "BOTH"] as const).map((value) => ({
  value,
  label: SIDE_LABELS[value],
}));

export const TOURNAMENT_CHOICES: Choice<(typeof TOURNAMENT_EXPERIENCES)[number]>[] = [
  { value: "NEVER", label: "Nie" },
  { value: "A_FEW_TIMES", label: "Czasem" },
  { value: "REGULARLY", label: "Regularnie" },
];

export const MONTHS = [
  "styczeń",
  "luty",
  "marzec",
  "kwiecień",
  "maj",
  "czerwiec",
  "lipiec",
  "sierpień",
  "wrzesień",
  "październik",
  "listopad",
  "grudzień",
];

export const FIRST_PLAYING_YEAR = 1970;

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
    title: "Dopiero zaczynam",
    points: [
      "Odbicia od ściany wciąż mnie zaskakują, wymiany są krótkie.",
      "Uczę się, gdzie stać i kiedy podejść do siatki.",
      "Wydarzenia: jeszcze nie, albo pierwsze americano dla początkujących.",
    ],
  },
  {
    value: "C3_C2",
    code: LEVEL_CODES.C3_C2,
    title: "Gram dla frajdy",
    points: [
      "Utrzymuję wymianę z końca kortu i odbijam piłkę po tylnej ścianie, jeśli nie leci za szybko.",
      "Gram przy siatce, ale wolej nie zawsze siedzi.",
      "Gram americano i mexicano w kategoriach C, zwykle w środku stawki.",
    ],
  },
  {
    value: "C1_B3",
    code: LEVEL_CODES.C1_B3,
    title: "Łapię rytm",
    points: [
      "Piłki po jednej ścianie odbieram pewnie, po dwóch jeszcze bywa różnie.",
      "Lobem odsuwam rywali od siatki; bandeję już gram, choć nie zawsze tam, gdzie chcę.",
      "W kategoriach C bywam na podium i próbuję sił w B.",
    ],
  },
  {
    value: "B2_B1",
    code: LEVEL_CODES.B2_B1,
    title: "Gram pewnie",
    points: [
      "Ściany, także dwie, rzadko są dla mnie problemem; kontruję po ścianie.",
      "Bandeją i viborą utrzymuję się przy siatce, wolejem kończę punkt.",
      "W kategoriach B walczę o podium; gram w lidze albo w turniejach PZP.",
    ],
  },
  {
    value: "A",
    code: LEVEL_CODES.A,
    title: "Gram turniejowo",
    points: [
      "Mam pełen zestaw: bandeja, vibora i smecz, który kończy punkt, także wyrzucony za kort.",
      "Z partnerem gramy taktycznie przez cały mecz.",
      "Regularnie gram turnieje PZP i najwyższe kategorie wydarzeń, bywam na podium.",
    ],
  },
];
