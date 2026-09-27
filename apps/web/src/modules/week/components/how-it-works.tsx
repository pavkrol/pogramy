const STEPS = [
  { title: "Ustaw dostępność", text: "Dni i godziny, w które możesz grać." },
  { title: "Szukaj gracza", text: "Wybierz termin i klub, zobacz, kto ma wolne." },
  { title: "Zaproś do gry", text: "Po grze potwierdzasz, czy przyszedł." },
];

export const HowItWorks = () => (
  <section className="flex flex-col gap-3.5 rounded-lg bg-card p-5 shadow-card">
    <h2 className="text-title-3">Jak to działa</h2>
    <ol className="flex flex-col gap-3.5">
      {STEPS.map(({ title, text }, index) => (
        <li key={title} className="flex items-start gap-3">
          <span
            aria-hidden
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-caption font-extrabold text-secondary-foreground"
          >
            {index + 1}
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-button">{title}</span>
            <span className="text-body-sm font-medium text-muted-foreground">{text}</span>
          </span>
        </li>
      ))}
    </ol>
  </section>
);
