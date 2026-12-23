import { type CSSProperties } from "react";

/* Découpe un texte en mots et lettres animables. Les lecteurs d'écran lisent la phrase entière. */
export default function Letters({ text, by = "letter" }: { text: string; by?: "letter" | "word" }) {
  let i = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(/ +/).map((w, k) => (
          <span key={k}>
            {k > 0 && " "}
            {by === "word"
              ? <span className="l" style={{ "--i": i++ } as CSSProperties}>{w}</span>
              : <span className="w">{Array.from(w).map((c, j) => (<span className="l" key={j} style={{ "--i": i++ } as CSSProperties}>{c}</span>))}</span>}
          </span>
        ))}
      </span>
    </>
  );
}
