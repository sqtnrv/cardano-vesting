import React, { memo } from "react";

// A contour plot of three overlapping ridges. All coordinates use the hero viewBox.
function contours(layer: number) {
  const curves = [
    "M0 224 Q430 140 585 178 T855 146 T1130 107 T1320 82",
    "M0 248 Q310 145 530 185 T797 159 T1020 155 T1310 104",
    "M0 260 Q450 210 630 139 C744 90 787 218 947 172 S1190 105 1310 150",
  ];
  return (
    <g key={layer}>
      <path
        d={curves[layer] + " V420 H0Z"}
        fill={["#0b3335", "#092226", "#08191e"][layer]}
      />
      {Array.from({ length: 43 }, (_, i) => (
        <path
          key={i}
          d={curves[layer]}
          fill="none"
          transform={`translate(${i * (layer === 1 ? -4 : 2)} ${i * 3.8})`}
          stroke={["#38cfa9", "#43d1ab", "#85ffd3"][layer]}
          strokeWidth={i === 0 ? 1.5 : 0.8}
          opacity={0.86 - i * 0.016}
        />
      ))}
    </g>
  );
}
export default memo(function Horizon() {
  return (
    <svg
      className="horizon"
      viewBox="0 0 1200 240"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="aura">
          <stop stopColor="#53f9ac" />
          <stop offset=".34" stopColor="#137f68" />
          <stop offset="1" stopColor="#0d2025" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#f2ffbe" />
          <stop offset="1" stopColor="#47edac" />
        </linearGradient>
        <linearGradient id="veil">
          <stop stopColor="#0c1b20" />
          <stop offset=".32" stopColor="#0c1b20" />
          <stop offset=".64" stopColor="#0c1b20" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1200" height="240" fill="#0c1b20" />
      <ellipse cx="910" cy="144" rx="460" ry="260" fill="url(#aura)" />
      {Array.from({ length: 117 }, (_, i) => (
        <circle
          key={i}
          cx={460 + ((i * 181.37) % 741)}
          cy={(i * i * 21.73) % 185}
          r={i % 11 === 0 ? 1.3 : 0.7}
          fill="#a0ffec"
          opacity=".6"
        />
      ))}
      {[100, 130, 166, 208].map((r) => (
        <circle
          key={r}
          cx="910"
          cy="128"
          r={r}
          stroke="#bcffe6"
          opacity=".23"
          strokeDasharray={r === 130 ? "2 5" : "none"}
          fill="none"
        />
      ))}
      <circle cx="910" cy="128" r="77" fill="url(#sun)" />
      {[0, 1, 2].map(contours)}
      <rect width="1200" height="240" fill="url(#veil)" />
    </svg>
  );
});
