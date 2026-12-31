export default function Wordmark() {
  return (
    <svg
      id="wordmark"
      className="marktext"
      viewBox="0 0 1000 174"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="gate-fade" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#39384e" />
          <stop offset="1" stopColor="#0d0d19" />
        </linearGradient>
        <radialGradient id="gate-light">
          <stop stopColor="#c5afff" stopOpacity=".72" />
          <stop offset="1" stopColor="#8354ff" stopOpacity="0" />
        </radialGradient>
        <text
          id="gate-type"
          x="4"
          y="156"
          textLength="992"
          lengthAdjust="spacingAndGlyphs"
        >
          TokenGate
        </text>
      </defs>
      <use href="#gate-type" fill="url(#gate-fade)" />
      <use href="#gate-type" className="marklight" fill="url(#gate-light)" />
    </svg>
  );
}
