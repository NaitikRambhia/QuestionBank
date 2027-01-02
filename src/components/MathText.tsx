import { Fragment, type ReactNode } from "react";

/* Inline math typography for question content.
   Stems/choices use ASCII math (x^2, a/b, sqrt(x), <=, !=, *) — render it
   with real super/subscripts, stacked fractions, radicals, and symbols. */

type Piece = { t: string } | { n: ReactNode };
type StoreEntry = { sup: boolean; content: string };

const ATOM = String.raw`(?:\((?:[^()]|\([^()]*\))*\)|sqrt\((?:[^()]*)\)|√\([^()]*\)|\|[^|]*\||\d+(?:\.\d+)?|[A-Za-z])`;
const FRAC_RE = new RegExp(
  String.raw`(?<![A-Za-z0-9_.$^])(${ATOM})\s*\/\s*(${ATOM})(?![A-Za-z0-9_/])`,
  "g"
);
const SQRT_RE = /sqrt\(((?:[^()]|\([^()]*\))*)\)|√\(((?:[^()]|\([^()]*\))*)\)/g;
// ^(expr), ^{expr}, ^atom  |  _atom   (single _ only, so "____" blanks are untouched)
const EXPO_RE = /\^(?:\(((?:[^()]|\([^()]*\))*)\)|\{([^{}]*)\}|(-?[A-Za-z0-9.]+))|(?<!_)_(?!_)([A-Za-z0-9]+)/g;
const SENT_RE = /\uE000(\d+)\uE001/g;

// Slash-separated words that are not fractions.
const NON_MATH_FRACS = new Set(["w/o", "n/a", "a/c", "b/c", "i/o", "s/he"]);

function Sup({ children }: { children: ReactNode }) {
  return <sup className="text-[0.72em] font-normal">{children}</sup>;
}
function Sub({ children }: { children: ReactNode }) {
  return <sub className="text-[0.72em] font-normal">{children}</sub>;
}
function Frac({ n, d }: { n: ReactNode; d: ReactNode }) {
  return (
    <span className="mx-0.5 inline-flex flex-col items-center align-middle text-[0.85em] leading-tight">
      <span className="px-0.5">{n}</span>
      <span className="my-0.5 w-full border-t border-zinc-500" />
      <span className="px-0.5">{d}</span>
    </span>
  );
}
function Radical({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-start align-middle">
      <span className="leading-none">√</span>
      <span className="border-t border-current px-0.5">{children}</span>
    </span>
  );
}

function stripAtom(a: string): string {
  const s = a.trim();
  if (s.startsWith("(") && s.endsWith(")")) {
    let depth = 0;
    let balanced = true;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === "(") depth++;
      else if (s[i] === ")") {
        depth--;
        if (depth === 0 && i < s.length - 1) { balanced = false; break; }
      }
    }
    if (balanced && depth === 0) return s.slice(1, -1);
  }
  return s;
}

function splitPieces(text: string, re: RegExp, make: (m: RegExpExecArray) => ReactNode | string): Piece[] {
  const r = new RegExp(re.source, re.flags);
  const pieces: Piece[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = r.exec(text))) {
    if (m.index > last) pieces.push({ t: text.slice(last, m.index) });
    const node = make(m);
    pieces.push(typeof node === "string" ? { t: node } : { n: node });
    last = m.index + m[0].length;
  }
  if (last < text.length) pieces.push({ t: text.slice(last) });
  return pieces.filter((p) => ("t" in p ? p.t.length > 0 : true));
}

// `masked` is text whose super/subscripts were already extracted into
// `store` sentinels — so this stage must NOT run expo extraction again.
function renderMasked(masked: string, store: StoreEntry[]): ReactNode[] {
  let pieces: Piece[] = splitPieces(masked, FRAC_RE, (m) => {
    const l = m[1].trim();
    const r = m[2].trim();
    if (NON_MATH_FRACS.has(`${l}/${r}`.toLowerCase())) return m[0];
    return <Frac n={renderMasked(stripAtom(l), store)} d={renderMasked(stripAtom(r), store)} />;
  });
  pieces = pieces.flatMap((p) =>
    "n" in p ? [p] : splitPieces(p.t, SQRT_RE, (m) => <Radical>{renderMasked(m[1] ?? m[2], store)}</Radical>)
  );

  const out: ReactNode[] = [];
  const emitText = (t: string) => {
    const r = new RegExp(SENT_RE.source, "g");
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = r.exec(t))) {
      if (m.index > last) out.push(symbolize(t.slice(last, m.index)));
      const s = store[Number(m[1])];
      if (s) {
        out.push(s.sup ? <Sup>{renderInline(s.content)}</Sup> : <Sub>{renderInline(s.content)}</Sub>);
      } else {
        out.push(t.slice(m.index, m.index + m[0].length));
      }
      last = m.index + m[0].length;
    }
    if (last < t.length) out.push(symbolize(t.slice(last)));
  };

  for (const p of pieces) {
    if ("n" in p) out.push(p.n);
    else emitText(p.t);
  }
  return out;
}

function renderInline(text: string): ReactNode[] {
  // Pull super/subscripts out into sentinels first so the fraction/radical
  // passes can't break the "^"/"_" binding (e.g. x^(1/2), (x^2-25)/(x+5)).
  const store: StoreEntry[] = [];
  const masked = text.replace(EXPO_RE, (_m, p1, p2, p3, p4) => {
    const isSub = p4 !== undefined;
    const content = isSub ? p4 : (p1 ?? p2 ?? p3 ?? "");
    store.push({ sup: !isSub, content });
    return `\uE000${store.length - 1}\uE001`;
  });
  return renderMasked(masked, store);
}

function symbolize(s: string): string {
  return s
    .replace(/<=/g, "≤")
    .replace(/>=/g, "≥")
    .replace(/!=/g, "≠")
    .replace(/<>/g, "≠")
    .replace(/->/g, "→")
    .replace(/\*/g, "×");
}

export default function MathText({ text, className }: { text?: string | null; className?: string }) {
  if (text === null || text === undefined || text === "") return null;
  return <span className={className}>{renderInline(text).map((n, i) => <Fragment key={i}>{n}</Fragment>)}</span>;
}
