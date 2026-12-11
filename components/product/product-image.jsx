import { cn } from "@/lib/utils";

// Stylised vector device art used as the image fallback until real product photos are
// uploaded to Firebase Storage (Phase 04). Pure SVG: zero network cost, crisp at any size.
// Server aur client dono mein chalta hai (koi hook nahi): gradient ids sirf rang se bante hain,
// is liye ek page par kai cards ek hi rang ke hon to bhi definition bilkul ek jaisi rehti hai.

function parse(hex) {
  let h = String(hex ?? "").replace("#", "");
  if (h.length === 3)
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  return /^[0-9a-f]{6}$/i.test(h)
    ? [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
    : null;
}
// p: +0..1 safed ki taraf, -1..0 kaale ki taraf.
function shade(color, p) {
  const rgb = parse(color);
  if (!rgb) return color;
  const t = p < 0 ? 0 : 255;
  const a = Math.abs(p);
  return `rgb(${rgb.map((v) => Math.round(v + (t - v) * a)).join(",")})`;
}
const key = (color) => String(color).replace(/[^a-z0-9]/gi, "");

function Defs({ color }) {
  const k = key(color);
  return (
    <defs>
      <linearGradient id={`pi-body-${k}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={shade(color, 0.28)} />
        <stop offset="0.5" stopColor={color} />
        <stop offset="1" stopColor={shade(color, -0.35)} />
      </linearGradient>
      <linearGradient id={`pi-wall-${k}`} x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor={shade(color, -0.25)} />
        <stop offset="0.55" stopColor="#2563eb" stopOpacity="0.75" />
        <stop offset="1" stopColor="#16a085" stopOpacity="0.7" />
      </linearGradient>
      <linearGradient id="pi-metal" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#7f8a9c" />
        <stop offset="0.5" stopColor="#e5e9f0" />
        <stop offset="1" stopColor="#7f8a9c" />
      </linearGradient>
      <radialGradient id="pi-lens" cx="0.35" cy="0.35" r="0.8">
        <stop offset="0" stopColor="#4b5d8a" />
        <stop offset="0.6" stopColor="#141b2e" />
        <stop offset="1" stopColor="#05080f" />
      </radialGradient>
    </defs>
  );
}

function Lens({ cx, cy, r = 6.5 }) {
  return (
    <>
      <circle
        cx={cx}
        cy={cy}
        r={r + 1.6}
        fill="#0b1220"
        stroke="#4a5a7c"
        strokeWidth="1"
      />
      <circle cx={cx} cy={cy} r={r} fill="url(#pi-lens)" />
      <circle
        cx={cx - r * 0.3}
        cy={cy - r * 0.3}
        r={r * 0.22}
        fill="#fff"
        opacity="0.55"
      />
    </>
  );
}

function Phone({ color, view }) {
  const k = key(color);
  const body = `url(#pi-body-${k})`;
  if (view === "side") {
    return (
      <>
        <rect x="93" y="20" width="14" height="200" rx="7" fill={body} />
        <rect
          x="93"
          y="20"
          width="5"
          height="200"
          rx="2.5"
          fill="#fff"
          opacity="0.22"
        />
        <rect
          x="106"
          y="70"
          width="2.5"
          height="26"
          rx="1"
          fill={shade(color, -0.5)}
        />
        <rect
          x="91.5"
          y="64"
          width="2.5"
          height="16"
          rx="1"
          fill={shade(color, -0.5)}
        />
        <rect
          x="91.5"
          y="86"
          width="2.5"
          height="16"
          rx="1"
          fill={shade(color, -0.5)}
        />
      </>
    );
  }
  if (view === "back") {
    return (
      <>
        <rect x="58" y="18" width="84" height="204" rx="16" fill={body} />
        <rect
          x="58"
          y="18"
          width="84"
          height="204"
          rx="16"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.25"
        />
        <path d="M58 40 L110 18 H126 L58 80 Z" fill="#fff" opacity="0.1" />
        <rect
          x="65"
          y="25"
          width="42"
          height="48"
          rx="12"
          fill="#0b1220"
          opacity="0.88"
        />
        <Lens cx={78} cy={39} />
        <Lens cx={95} cy={39} />
        <Lens cx={86.5} cy={58} />
        <circle cx="100" cy="58" r="2.4" fill="#ffe9a8" />
        <circle cx="100" cy="120" r="13" fill="#fff" opacity="0.1" />
      </>
    );
  }
  return (
    <>
      <rect
        x="55.5"
        y="64"
        width="2.5"
        height="18"
        rx="1"
        fill={shade(color, -0.4)}
      />
      <rect
        x="55.5"
        y="88"
        width="2.5"
        height="18"
        rx="1"
        fill={shade(color, -0.4)}
      />
      <rect
        x="142"
        y="80"
        width="2.5"
        height="28"
        rx="1"
        fill={shade(color, -0.4)}
      />
      <rect x="58" y="18" width="84" height="204" rx="16" fill={body} />
      <rect
        x="58"
        y="18"
        width="84"
        height="204"
        rx="16"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.3"
      />
      <rect x="63" y="23" width="74" height="194" rx="12" fill="#05080f" />
      <rect
        x="65"
        y="25"
        width="70"
        height="190"
        rx="10.5"
        fill={`url(#pi-wall-${k})`}
      />
      <rect x="86" y="31" width="28" height="8" rx="4" fill="#000" />
      <circle cx="108" cy="35" r="1.6" fill="#1d2b4a" />
      <text
        x="100"
        y="82"
        textAnchor="middle"
        fontSize="23"
        fontWeight="700"
        fill="#fff"
        opacity="0.92"
        fontFamily="sans-serif"
      >
        9:41
      </text>
      <rect
        x="82"
        y="90"
        width="36"
        height="3.5"
        rx="1.75"
        fill="#fff"
        opacity="0.45"
      />
      <rect
        x="72"
        y="108"
        width="56"
        height="26"
        rx="8"
        fill="#fff"
        opacity="0.14"
      />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect
          key={i}
          x={72 + (i % 3) * 20}
          y={150 + Math.floor(i / 3) * 20}
          width="16"
          height="16"
          rx="5"
          fill="#fff"
          opacity={0.2 + (i % 3) * 0.05}
        />
      ))}
      <rect
        x="84"
        y="205"
        width="32"
        height="3"
        rx="1.5"
        fill="#fff"
        opacity="0.7"
      />
      <path d="M65 25 H104 L65 118 Z" fill="#fff" opacity="0.07" />
    </>
  );
}

function Tablet({ color, view }) {
  const k = key(color);
  const w = view === "side" ? 12 : 150;
  const x = 100 - w / 2;
  return (
    <>
      <rect
        x={x}
        y="35"
        width={w}
        height="170"
        rx={view === "side" ? 6 : 14}
        fill={`url(#pi-body-${k})`}
      />
      {view !== "side" && (
        <rect
          x={x}
          y="35"
          width={w}
          height="170"
          rx="14"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.3"
        />
      )}
      {view === "front" && (
        <>
          <rect x="30" y="42" width="140" height="156" rx="9" fill="#05080f" />
          <rect
            x="32"
            y="44"
            width="136"
            height="152"
            rx="8"
            fill={`url(#pi-wall-${k})`}
          />
          <circle cx="100" cy="48" r="1.6" fill="#05080f" opacity="0.8" />
          <text
            x="100"
            y="98"
            textAnchor="middle"
            fontSize="26"
            fontWeight="700"
            fill="#fff"
            opacity="0.9"
            fontFamily="sans-serif"
          >
            9:41
          </text>
          <rect
            x="44"
            y="120"
            width="60"
            height="6"
            rx="3"
            fill="#fff"
            opacity="0.45"
          />
          <rect
            x="44"
            y="136"
            width="112"
            height="38"
            rx="8"
            fill="#fff"
            opacity="0.14"
          />
          <path d="M32 44 H92 L32 140 Z" fill="#fff" opacity="0.06" />
        </>
      )}
      {view === "back" && (
        <>
          <rect
            x="30"
            y="42"
            width="40"
            height="40"
            rx="11"
            fill="#0b1220"
            opacity="0.85"
          />
          <Lens cx={44} cy={56} r={5.5} />
          <Lens cx={57} cy={69} r={5.5} />
        </>
      )}
    </>
  );
}

function Watch({ color, view }) {
  const k = key(color);
  return (
    <>
      <rect x="78" y="14" width="44" height="212" rx="14" fill="#2a2c33" />
      <rect
        x="78"
        y="14"
        width="44"
        height="212"
        rx="14"
        fill="#fff"
        opacity="0.05"
      />
      {[34, 46, 194, 206].map((y) => (
        <rect
          key={y}
          x="86"
          y={y}
          width="28"
          height="2"
          rx="1"
          fill="#000"
          opacity="0.35"
        />
      ))}
      <rect
        x="64"
        y="72"
        width="72"
        height="96"
        rx="24"
        fill={`url(#pi-body-${k})`}
      />
      <rect
        x="64"
        y="72"
        width="72"
        height="96"
        rx="24"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.3"
      />
      <rect
        x="136"
        y="98"
        width="5"
        height="20"
        rx="2.5"
        fill={shade(color, -0.25)}
      />
      {view !== "back" ? (
        <>
          <rect x="70" y="78" width="60" height="84" rx="19" fill="#05080f" />
          <circle
            cx="100"
            cy="106"
            r="15"
            fill="none"
            stroke="#1d2b4a"
            strokeWidth="4"
          />
          <path
            d="M100 91 A15 15 0 1 1 85 106"
            fill="none"
            stroke="#16a085"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <text
            x="100"
            y="146"
            textAnchor="middle"
            fontSize="15"
            fontWeight="700"
            fill="#fff"
            fontFamily="sans-serif"
          >
            10:09
          </text>
          <path d="M70 78 H100 L70 130 Z" fill="#fff" opacity="0.07" />
        </>
      ) : (
        <>
          <circle cx="100" cy="120" r="24" fill="#0b1220" opacity="0.85" />
          {[0, 1, 2, 3].map((i) => (
            <circle
              key={i}
              cx={92 + (i % 2) * 16}
              cy={112 + Math.floor(i / 2) * 16}
              r="3.2"
              fill="#16a085"
              opacity="0.85"
            />
          ))}
        </>
      )}
    </>
  );
}

function Earbuds({ color }) {
  const k = key(color);
  const body = `url(#pi-body-${k})`;
  return (
    <>
      <rect x="50" y="95" width="100" height="95" rx="30" fill={body} />
      <rect
        x="50"
        y="95"
        width="100"
        height="95"
        rx="30"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.3"
      />
      <path
        d="M50 125 Q100 138 150 125"
        fill="none"
        stroke="#000"
        strokeOpacity="0.2"
        strokeWidth="2"
      />
      <rect
        x="62"
        y="104"
        width="30"
        height="8"
        rx="4"
        fill="#fff"
        opacity="0.22"
      />
      <circle cx="100" cy="165" r="5" fill="#16a085" />
      <circle cx="100" cy="165" r="9" fill="#16a085" opacity="0.2" />
      <rect
        x="62"
        y="40"
        width="26"
        height="62"
        rx="13"
        fill={body}
        stroke="#000"
        strokeOpacity="0.12"
      />
      <rect
        x="112"
        y="40"
        width="26"
        height="62"
        rx="13"
        fill={body}
        stroke="#000"
        strokeOpacity="0.12"
      />
      <rect
        x="66"
        y="46"
        width="6"
        height="30"
        rx="3"
        fill="#fff"
        opacity="0.3"
      />
      <rect
        x="116"
        y="46"
        width="6"
        height="30"
        rx="3"
        fill="#fff"
        opacity="0.3"
      />
    </>
  );
}

function Charger({ color }) {
  const k = key(color);
  return (
    <>
      <rect x="86" y="28" width="6" height="30" rx="2" fill="url(#pi-metal)" />
      <rect x="108" y="28" width="6" height="30" rx="2" fill="url(#pi-metal)" />
      <rect
        x="62"
        y="56"
        width="76"
        height="110"
        rx="16"
        fill={`url(#pi-body-${k})`}
      />
      <rect
        x="62"
        y="56"
        width="76"
        height="110"
        rx="16"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.3"
      />
      <rect
        x="68"
        y="62"
        width="14"
        height="98"
        rx="7"
        fill="#fff"
        opacity="0.12"
      />
      <rect
        x="78"
        y="108"
        width="44"
        height="14"
        rx="7"
        fill="#05080f"
        opacity="0.7"
      />
      <rect
        x="78"
        y="130"
        width="44"
        height="14"
        rx="7"
        fill="#05080f"
        opacity="0.7"
      />
      <circle cx="100" cy="82" r="3" fill="#16a085" />
    </>
  );
}

function PowerBank({ color }) {
  const k = key(color);
  return (
    <>
      <rect
        x="55"
        y="30"
        width="90"
        height="180"
        rx="18"
        fill={`url(#pi-body-${k})`}
      />
      <rect
        x="55"
        y="30"
        width="90"
        height="180"
        rx="18"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.3"
      />
      <rect
        x="62"
        y="36"
        width="12"
        height="168"
        rx="6"
        fill="#fff"
        opacity="0.1"
      />
      <rect x="72" y="52" width="56" height="28" rx="7" fill="#05080f" />
      <text
        x="100"
        y="71"
        textAnchor="middle"
        fontSize="14"
        fontWeight="700"
        fill="#16a085"
        fontFamily="sans-serif"
      >
        86%
      </text>
      {[0, 1, 2, 3].map((i) => (
        <circle
          key={i}
          cx={78 + i * 15}
          cy="102"
          r="3"
          fill="#16a085"
          opacity={i === 3 ? 0.35 : 1}
        />
      ))}
      <rect
        x="78"
        y="150"
        width="44"
        height="10"
        rx="5"
        fill="#05080f"
        opacity="0.55"
      />
      <rect
        x="82"
        y="196"
        width="36"
        height="8"
        rx="3"
        fill="#000"
        opacity="0.45"
      />
    </>
  );
}

export function ProductImage({
  shape = "phone",
  color = "#64748b",
  view = "front",
  className,
  label,
}) {
  const Art =
    {
      phone: Phone,
      tablet: Tablet,
      watch: Watch,
      earbuds: Earbuds,
      charger: Charger,
      powerbank: PowerBank,
    }[shape] ?? Phone;

  return (
    <div
      className={cn(
        "relative grid aspect-square place-items-center overflow-hidden bg-muted/50",
        className,
      )}
      // Device ke rang ki halki roshni peeche (color-mix na chale to sirf muted background).
      style={{
        backgroundImage: `radial-gradient(70% 70% at 50% 40%, color-mix(in srgb, ${color} 22%, transparent), transparent)`,
      }}
    >
      <svg
        viewBox="0 0 200 240"
        role="img"
        aria-label={label || "Product illustration"}
        className="h-[86%] w-auto drop-shadow-[0_14px_18px_rgb(16_24_39/0.22)] transition-transform duration-500 ease-out motion-safe:group-hover:-translate-y-1.5 motion-safe:group-hover:scale-105"
      >
        <Defs color={color} />
        <ellipse
          cx="100"
          cy="232"
          rx="46"
          ry="4.5"
          fill="#000"
          opacity="0.14"
        />
        <Art color={color} view={view} />
      </svg>
    </div>
  );
}
