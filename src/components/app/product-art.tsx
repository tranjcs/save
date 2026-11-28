import { useId } from "react";
import type { Category } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

/**
 * Placeholder product illustrations (no real product photos in the MVP).
 * Flat shapes on a soft tile; colors come from CSS variables so they work in
 * light and dark mode.
 */

const B = "var(--art-body)";
const B2 = "var(--art-body-2)";
const D = "var(--art-detail)";
const L = "var(--art-light)";

function Art({ category, gid }: { category: Category; gid: string }) {
  const screen = `url(#${gid}-screen)`;
  const accent = `url(#${gid}-accent)`;
  switch (category) {
    case "tv":
      return (
        <g>
          <rect x="20" y="16" width="120" height="74" rx="4" fill={B} />
          <rect x="24" y="20" width="112" height="66" rx="2" fill={screen} />
          <path d="M24 70c18-14 32-4 46-12s28-18 42-8 18 6 24 2v34H24Z" fill="#ffffff" opacity=".18" />
          <path d="M24 78c22-8 40 2 60-6s36-6 52 0v14H24Z" fill="#ffffff" opacity=".14" />
          <rect x="72" y="90" width="16" height="7" fill={B2} />
          <rect x="54" y="97" width="52" height="4" rx="2" fill={B2} />
        </g>
      );
    case "monitor":
      return (
        <g>
          <rect x="26" y="14" width="108" height="66" rx="5" fill={B} />
          <rect x="30" y="18" width="100" height="56" rx="2" fill={screen} />
          <rect x="38" y="28" width="40" height="5" rx="2.5" fill="#fff" opacity=".55" />
          <rect x="38" y="38" width="62" height="4" rx="2" fill="#fff" opacity=".3" />
          <rect x="38" y="46" width="52" height="4" rx="2" fill="#fff" opacity=".3" />
          <path d="M74 80h12l4 16H70Z" fill={B2} />
          <rect x="58" y="96" width="44" height="5" rx="2.5" fill={B2} />
        </g>
      );
    case "laptop":
      return (
        <g>
          <rect x="34" y="20" width="92" height="60" rx="5" fill={B} />
          <rect x="38" y="24" width="84" height="52" rx="2" fill={screen} />
          <circle cx="80" cy="50" r="12" fill="#fff" opacity=".25" />
          <path d="M22 82h116l-6 10H28Z" fill={B2} />
          <rect x="70" y="82" width="20" height="3" rx="1.5" fill={D} />
        </g>
      );
    case "headphones":
      return (
        <g>
          <path d="M48 74V58a32 32 0 0 1 64 0v16" fill="none" stroke={B} strokeWidth="8" strokeLinecap="round" />
          <rect x="36" y="60" width="26" height="40" rx="12" fill={B} />
          <rect x="98" y="60" width="26" height="40" rx="12" fill={B} />
          <rect x="42" y="66" width="14" height="28" rx="7" fill={accent} />
          <rect x="104" y="66" width="14" height="28" rx="7" fill={accent} />
        </g>
      );
    case "vacuum":
      return (
        <g>
          <path d="M104 14 84 78" stroke={B} strokeWidth="6" strokeLinecap="round" />
          <rect x="98" y="10" width="18" height="10" rx="5" fill={B2} />
          <rect x="72" y="56" width="26" height="34" rx="9" fill={accent} transform="rotate(17 85 73)" />
          <circle cx="86" cy="64" r="5" fill="#fff" opacity=".5" />
          <path d="M60 96h44a6 6 0 0 0 0-12H66Z" fill={B} />
          <rect x="56" y="96" width="52" height="4" rx="2" fill={D} />
        </g>
      );
    case "robot_vacuum":
      return (
        <g>
          <ellipse cx="80" cy="84" rx="50" ry="12" fill={B2} />
          <ellipse cx="80" cy="74" rx="50" ry="22" fill={B} />
          <ellipse cx="80" cy="70" rx="40" ry="15" fill={B2} />
          <circle cx="80" cy="66" r="7" fill={accent} />
          <rect x="66" y="80" width="28" height="3" rx="1.5" fill={D} />
        </g>
      );
    case "espresso":
      return (
        <g>
          <rect x="40" y="18" width="80" height="20" rx="6" fill={B} />
          <rect x="46" y="38" width="20" height="54" fill={B2} />
          <rect x="40" y="88" width="80" height="12" rx="4" fill={B} />
          <rect x="66" y="40" width="54" height="10" rx="3" fill={B2} />
          <rect x="80" y="50" width="22" height="6" rx="2" fill={D} />
          <path d="M80 66h22l-3 18H83Z" fill={L} />
          <path d="M102 70h4a5 5 0 0 1 0 10h-5" fill="none" stroke={L} strokeWidth="3" />
          <rect x="84" y="66" width="14" height="4" fill={accent} />
          <circle cx="56" cy="28" r="4" fill={accent} />
        </g>
      );
    case "purifier":
      return (
        <g>
          <rect x="56" y="12" width="48" height="90" rx="14" fill={B} />
          <rect x="62" y="18" width="36" height="12" rx="6" fill={B2} />
          <circle cx="80" cy="24" r="3" fill={accent} />
          {[40, 48, 56, 64, 72, 80, 88].map((y) => (
            <rect key={y} x="64" y={y} width="32" height="3" rx="1.5" fill={D} />
          ))}
        </g>
      );
    case "desk":
      return (
        <g>
          <rect x="20" y="58" width="120" height="8" rx="3" fill={accent} />
          <rect x="34" y="66" width="7" height="34" fill={B} />
          <rect x="119" y="66" width="7" height="34" fill={B} />
          <rect x="26" y="98" width="22" height="4" rx="2" fill={B} />
          <rect x="112" y="98" width="22" height="4" rx="2" fill={B} />
          <rect x="58" y="24" width="44" height="28" rx="3" fill={B} />
          <rect x="61" y="27" width="38" height="22" rx="1.5" fill={screen} />
          <rect x="76" y="52" width="8" height="6" fill={B2} />
        </g>
      );
    case "sofa":
      return (
        <g>
          <rect x="30" y="36" width="100" height="36" rx="10" fill={accent} />
          <rect x="18" y="52" width="24" height="40" rx="10" fill={accent} />
          <rect x="118" y="52" width="24" height="40" rx="10" fill={accent} />
          <rect x="36" y="66" width="88" height="22" rx="6" fill={accent} />
          <path d="M80 68v18" stroke="#000" opacity=".12" strokeWidth="2" />
          <rect x="30" y="92" width="6" height="8" rx="2" fill={B} />
          <rect x="124" y="92" width="6" height="8" rx="2" fill={B} />
        </g>
      );
    case "watch":
      return (
        <g>
          <rect x="66" y="8" width="28" height="30" rx="6" fill={accent} />
          <rect x="66" y="82" width="28" height="30" rx="6" fill={accent} />
          <rect x="54" y="30" width="52" height="60" rx="16" fill={B} />
          <rect x="60" y="36" width="40" height="48" rx="11" fill="#0d1210" />
          <text x="80" y="58" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" fontFamily="system-ui">10:09</text>
          <rect x="68" y="66" width="24" height="3" rx="1.5" fill={accent} />
          <rect x="106" y="50" width="4" height="12" rx="2" fill={B2} />
        </g>
      );
    case "drill":
      return (
        <g>
          <path d="M40 34h62a14 14 0 0 1 0 28H64l-6 20H44l2-20h-6a14 14 0 0 1 0-28Z" fill={accent} />
          <rect x="116" y="42" width="22" height="12" rx="3" fill={B2} />
          <rect x="138" y="46" width="12" height="4" rx="2" fill={D} />
          <rect x="36" y="82" width="34" height="18" rx="4" fill={B} />
          <circle cx="56" cy="48" r="5" fill={B} />
        </g>
      );
    case "thermostat":
      return (
        <g>
          <circle cx="80" cy="60" r="42" fill={B} />
          <circle cx="80" cy="60" r="34" fill="#0d1210" />
          <path d="M57 74a28 28 0 1 1 46 0" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <text x="80" y="68" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff" fontFamily="system-ui">68°</text>
        </g>
      );
    case "console":
      return (
        <g>
          <rect x="28" y="28" width="62" height="70" rx="8" fill={B} />
          <rect x="34" y="36" width="50" height="3" rx="1.5" fill={accent} />
          <circle cx="40" cy="88" r="3" fill={D} />
          <path d="M98 70c0-8 6-12 14-12h14c8 0 14 4 14 12l-2 18c-1 6-8 8-12 3l-4-5h-16l-4 5c-4 5-11 3-12-3Z" fill={B2} />
          <circle cx="132" cy="70" r="3" fill={accent} />
          <rect x="105" y="68" width="10" height="3" rx="1.5" fill={D} />
          <rect x="108.5" y="64.5" width="3" height="10" rx="1.5" fill={D} />
        </g>
      );
    case "speaker":
      return (
        <g>
          <rect x="14" y="52" width="132" height="24" rx="12" fill={B} />
          {Array.from({ length: 14 }, (_, i) => (
            <circle key={i} cx={28 + i * 8} cy="64" r="2" fill={D} />
          ))}
          <circle cx="132" cy="64" r="3" fill={accent} />
          <rect x="40" y="76" width="10" height="4" rx="2" fill={B2} />
          <rect x="110" y="76" width="10" height="4" rx="2" fill={B2} />
        </g>
      );
    default:
      return (
        <g>
          <path d="M80 18 128 40v46L80 108 32 86V40Z" fill={accent} />
          <path d="M32 40 80 62l48-22" fill="none" stroke="#000" opacity=".15" strokeWidth="3" />
          <path d="M80 62v46" stroke="#000" opacity=".15" strokeWidth="3" />
          <path d="m56 29 48 22v14" fill="none" stroke="#fff" opacity=".5" strokeWidth="4" />
        </g>
      );
  }
}

const HUES: Partial<Record<Category, [string, string]>> = {
  tv: ["#0f766e", "#65c18c"],
  monitor: ["#1d4ed8", "#38bdf8"],
  laptop: ["#4338ca", "#a78bfa"],
  headphones: ["#9ca3af", "#6b7280"],
  vacuum: ["#7c3aed", "#c084fc"],
  robot_vacuum: ["#10b981", "#34d399"],
  espresso: ["#b45309", "#f59e0b"],
  purifier: ["#0ea5e9", "#7dd3fc"],
  desk: ["#a16207", "#d6a35c"],
  sofa: ["#d6c7ad", "#c2b08f"],
  watch: ["#f97316", "#fb923c"],
  drill: ["#f59e0b", "#fbbf24"],
  thermostat: ["#f97316", "#f59e0b"],
  console: ["#2563eb", "#60a5fa"],
  speaker: ["#22c55e", "#86efac"],
  other: ["#94a3b8", "#cbd5e1"],
};

export function ProductArt({
  category,
  className,
  rounded = "rounded-xl",
}: {
  category: Category;
  className?: string;
  rounded?: string;
}) {
  const gid = useId().replace(/:/g, "");
  const [a, b] = HUES[category] ?? HUES.other!;
  return (
    <div
      aria-hidden
      className={cn("relative overflow-hidden", rounded, className)}
      style={{ background: "linear-gradient(160deg, var(--art-bg), var(--art-bg-2))" }}
    >
      <svg viewBox="0 0 160 116" className="absolute inset-0 size-full p-[6%]" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id={`${gid}-screen`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
          <linearGradient id={`${gid}-accent`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={b} />
            <stop offset="1" stopColor={a} />
          </linearGradient>
        </defs>
        <ellipse cx="80" cy="108" rx="56" ry="4" fill="#000" opacity=".06" />
        <Art category={category} gid={gid} />
      </svg>
    </div>
  );
}
