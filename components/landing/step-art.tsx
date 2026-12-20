import type { CSSProperties, ReactNode } from "react";

const INK = "#12211c", CHALK = "#f4f1e6", MUTED = "#a9bab1";
const YELLOW = "#f2d16b", CORAL = "#e58a6f", CELL = "#22382f";
const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label={label} className="block w-full bg-[#16281f]">
      {children}
    </svg>
  );
}

export function CalendarArt() {
  return (
    <Frame label="Calendar with holidays and exam days marked">
      <text x={24} y={30} fill={CHALK} fontSize={16}>August</text>
      {Array.from({ length: 28 }, (_, i) => {
        const x = 24 + (i % 7) * 40;
        const y = 46 + Math.floor(i / 7) * 35;
        const holiday = i === 5 || i === 14;
        const exam = i >= 22 && i <= 25;
        return (
          <g key={i} className={holiday || exam ? "pop" : undefined} style={delay(i * 35)}>
            <rect x={x} y={y} width={32} height={27} rx={4} fill={holiday ? YELLOW : exam ? CORAL : CELL} />
            <text x={x + 16} y={y + 18} fontSize={12} textAnchor="middle"
              fill={holiday || exam ? INK : i % 7 === 0 ? "#6b8077" : "#cdd8d1"}>{i + 1}</text>
          </g>
        );
      })}
    </Frame>
  );
}

const CLASSES: [number, number, string][] = [
  [0, 0, "DBMS"], [0, 2, "OS"], [1, 1, "Maths"], [2, 0, "OS"],
  [2, 3, "DBMS"], [3, 1, "CN"], [4, 0, "Maths"], [4, 2, "CN"],
];

export function TimetableArt() {
  return (
    <Frame label="Weekly timetable with only batch B2's lab highlighted">
      {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d, i) => (
        <text key={d} x={50 + i * 56} y={28} fill={MUTED} fontSize={12} textAnchor="middle">{d}</text>
      ))}
      {CLASSES.map(([day, row, name]) => (
        <g key={`${day}-${row}`}>
          <rect x={26 + day * 56} y={40 + row * 37} width={48} height={31} rx={4} fill="#2f5a49" />
          <text x={50 + day * 56} y={60 + row * 37} fill={CHALK} fontSize={12} textAnchor="middle">{name}</text>
        </g>
      ))}
      <g className="pop" style={delay(250)}>
        <rect x={82} y={114} width={48} height={68} rx={4} fill={YELLOW} />
        <text x={106} y={145} fill={INK} fontSize={12} textAnchor="middle">Lab</text>
        <text x={106} y={161} fill={INK} fontSize={12} textAnchor="middle">B2</text>
      </g>
      <rect x={194} y={114} width={48} height={68} rx={4} fill="none" stroke="#6b8077" strokeDasharray="4 4" />
      <text x={218} y={152} fill="#8fa399" fontSize={12} textAnchor="middle">B1</text>
    </Frame>
  );
}

const ROWS = [
  { name: "DBMS", count: "34 / 42", on: 0 },
  { name: "OS", count: "27 / 38", on: 1 },
  { name: "Networks lab", count: "10 / 12", on: 0 },
];

export function MarkArt() {
  return (
    <Frame label="Subjects with present, absent and cancelled buttons">
      {ROWS.map((r, i) => {
        const y = 20 + i * 56;
        return (
          <g key={r.name}>
            <rect x={20} y={y} width={280} height={46} rx={6} fill={CELL} />
            <text x={34} y={y + 20} fill={CHALK} fontSize={13}>{r.name}</text>
            <text x={34} y={y + 37} fill={MUTED} fontSize={12}>{r.count}</text>
            {["P", "A", "C"].map((t, j) => {
              const on = r.on === j;
              return (
                <g key={t} className={on ? "pop" : undefined} style={delay(200 + i * 250)}>
                  <circle cx={206 + j * 36} cy={y + 23} r={14}
                    fill={on ? (j === 0 ? "#6fd3a4" : CORAL) : "none"} stroke={on ? "none" : "#6b8077"} />
                  <text x={206 + j * 36} y={y + 28} fontSize={13} textAnchor="middle" fill={on ? INK : MUTED}>{t}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </Frame>
  );
}
