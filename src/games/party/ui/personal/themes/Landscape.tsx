import { memo, useLayoutEffect, type CSSProperties } from "react";
import type { Theme } from "./catalog";

function Winter() {
  return (
    <>
      <path
        fill="#507ca4"
        d="M0 150 140 42 215 96 322 11 515 158 711 38 765 92 860 10 1000 132V300H0Z"
      />
      <path
        fill="#c6e5f4"
        d="M75 92 140 42 194 81 149 64 142 76 124 67ZM245 72 322 11 430 93 339 48 334 67 306 44ZM794 67 860 10 948 87 873 45 865 64 850 44Z"
      />
      <path fill="#305474" d="M0 100Q160 240 420 167T1000 124V300H0Z" />
      {Array.from({ length: 42 }, (_, i) => {
        const height = 40 + ((i * 71) % 73);
        return (
          <path
            key={i}
            transform={`translate(${i * 25} ${200 + 30 * Math.sin(i * 0.23)}) scale(${height / 100})`}
            fill="#163652"
            d="M0-100 18-60 10-60 26-31 15-31 34 0V140H-34V0L-15-31H-26L-10-60H-18Z"
          />
        );
      })}
      <path fill="#163652" d="M0 180Q128 242 315 182T690 192T1000 180V300H0Z" />
      <path fill="#83b3cf" d="M0 218 Q180 170 500 239T1000 200V300H0Z" />
      <path fill="#d0e6ef" d="M0 244Q240 330 622 246T1000 246V300H0Z" />
    </>
  );
}
function Fall() {
  return (
    <>
      <path fill="#edb575" d="M0 40Q240 210 462 107T1000 54V300H0Z" />
      <path fill="#ce7544" d="M0 115Q145 48 368 151T1000 92V300H0Z" />
      {Array.from({ length: 22 }, (_, i) => {
        const x = i * 49,
          y = 185 + 35 * Math.sin(i * 0.48);
        return (
          <g
            key={i}
            transform={`translate(${x} ${y}) scale(${0.5 + ((i * 11) % 9) / 10})`}
          >
            <ellipse
              cy="-52"
              rx="39"
              ry="59"
              fill={["#9b3825", "#e45927", "#ffa629", "#b34a2a"][i % 4]}
            />
            <path
              stroke="#69362a"
              strokeWidth="4"
              fill="none"
              d="M0 147V-78M0-32 -17-51M0-14 19-48"
            />
          </g>
        );
      })}
      <path fill="#983d28" d="M0 192Q130 246 301 189T640 213T1000 170V300H0Z" />
      <path fill="#642f29" d="M0 222Q204 187 498 260T1000 214V300H0Z" />
    </>
  );
}
function Zen() {
  return (
    <>
      <path
        fill="#9fbeb0"
        d="M0 114 Q106 4 193 91T381 97T549 79T802 88T1000 46V300H0Z"
      />
      <path
        fill="#679589"
        d="M0 54 Q151 177 294 124T567 145T829 108T1000 111V300H0Z"
      />
      <path
        fill="#316760"
        d="M0 96Q134 89 280 166L496 204 800 149Q939 60 1000 78V300H0Z"
      />
      <path fill="#aed0c4" d="M0 188H1000V300H0Z" />
      <path
        stroke="#eff5df"
        strokeWidth="4"
        strokeLinecap="round"
        d="M620 205h152m-116 18h164m-234 18h132m-61 22h99M40 215h220m-95 29h148"
      />
      <path
        fill="#214f4a"
        d="M0 180Q115 253 360 300H0ZM1000 192Q900 244 765 300H1000Z"
      />
    </>
  );
}
function Retro() {
  return (
    <>
      <path
        fill="#522379"
        d="M0 43 154 105 240 70 457 160 680 118 820 48 930 74 1000 0V300H0Z"
      />
      <path
        fill="#210f44"
        stroke="#fc62bc"
        strokeWidth="2"
        d="M-4 94 119 155 286 124 490 186 868 111 903 125 1004 55V304H-4Z"
      />
      <path fill="#170f37" d="M0 186H1000V300H0Z" />
      <g stroke="#ab75ff" strokeWidth="1.8">
        {Array.from({ length: 25 }, (_, i) => (
          <path key={i} d={`M500 170L${(i - 12) * 95 + 500} 300`} />
        ))}
        <path
          className="grid-lines"
          d="M0 180.67H1000M0 186H1000M0 194H1000M0 206H1000M0 224H1000M0 251H1000M0 291H1000"
        />
      </g>
    </>
  );
}
const terrain = {
  fall: Fall,
  winter: Winter,
  zen: Zen,
  retro: Retro,
  dark: null,
  light: null,
};
export const Landscape = memo(function Landscape({ theme }: { theme: Theme }) {
  const Hills = terrain[theme];
  return (
    <>
      <span className="theme-sun" />
      {Hills && (
        <svg
          className="theme-horizon"
          viewBox="0 0 1000 300"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <Hills />
        </svg>
      )}
    </>
  );
});

function Particles({ theme }: { theme: Theme }) {
  if (theme === "retro" || theme === "light") return null;
  const count = theme === "winter" ? 78 : theme === "dark" ? 45 : 18;
  return (
    <div className="theme-particles">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: ((i * 37.7) % 100) + "%",
              top: theme === "dark" ? ((i * 61.8) % 100) + "%" : undefined,
              "--size": 0.55 + ((i * 17) % 11) / 12,
              animationDelay: -((i * 7.33) % 23) + "s",
              animationDuration:
                (theme === "dark" ? 3 : theme === "winter" ? 10 : 16) +
                (i % 8) +
                "s",
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export const ThemeBackground = memo(function ThemeBackground({
  theme,
  motion,
}: {
  theme: Theme;
  motion: boolean;
}) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (theme !== "light") root.dataset.partyTheme = theme;
    return () => {
      delete root.dataset.partyTheme;
    };
  }, [theme]);
  if (theme === "light") return null;
  return (
    <div
      className="party-landscape"
      data-party-theme={theme}
      aria-hidden="true"
      data-motion={motion}
    >
      <Landscape theme={theme} />
      <Particles theme={theme} />
    </div>
  );
});
