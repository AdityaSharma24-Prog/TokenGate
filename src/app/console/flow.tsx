import { useState } from "react";
const lanes = ["Fast", "Reasoning", "Cache"];
export function Flow({
  counts,
  active,
}: {
  counts?: number[];
  active?: number;
}) {
  const [focus, F] = useState<number>();
  return (
    <div className="flight">
      <svg viewBox="0 0 420 136" role="img" aria-label="Gateway routing paths">
        <defs>
          <linearGradient id="layerTG" x2="1" y2="1">
            <stop stopColor="var(--v)" />
            <stop offset="1" stopColor="#7352f5" />
          </linearGradient>
        </defs>
        {lanes.map((l, i) => {
          const y = 21 + 47 * i;
          const d = "M8 68H138 C230 68 198 " + y + " 280 " + y + "H304";
          return (
            <g
              key={l}
              opacity={
                (focus ?? active) === undefined || (focus ?? active) === i
                  ? 1
                  : 0.28
              }
            >
              <path d={d} stroke="var(--v)" strokeOpacity=".5" fill="none" />
              <path
                d={d}
                stroke={["#c8bcff", "#74d8ff", "#66ebc6"][i]}
                fill="none"
                strokeWidth="2"
                pathLength="100"
                strokeDasharray="6 94"
                className="pulseLine"
                style={{ animationDelay: -i * 0.65 + "s" }}
              />
              <circle cx="304" cy={y} r="3" fill="var(--v)" />
              <text x="318" y={y + 5} fill="#eceaff" fontSize="13">
                {l} {counts?.[i]}
              </text>
            </g>
          );
        })}
        {[18, 9, 0].map((y) => (
          <path
            key={y}
            transform={"translate(0 " + y + ")"}
            d="M89 56L139 32L189 56L139 80Z"
            fill="url(#layerTG)"
            stroke="#edddff"
            strokeWidth="1.5"
          />
        ))}
        <path
          d="M124 55L139 48L154 55L139 62Z M124 61L139 68L154 61"
          stroke="white"
          fill="none"
          strokeWidth="3"
        />
      </svg>
      <div className="line tools">
        {lanes.map((l, i) => (
          <button
            key={l}
            aria-pressed={focus === i}
            onClick={() => F(focus === i ? undefined : i)}
          >
            {l}
          </button>
        ))}
      </div>
      <span>
        {[
          "Routine requests use the fast tier.",
          "Complex requests use the reasoning tier.",
          "Exact matches can reuse a cached response.",
        ][focus ?? active ?? -1] ||
          "Select a path to inspect it · illustrative motion"}
      </span>
    </div>
  );
}
