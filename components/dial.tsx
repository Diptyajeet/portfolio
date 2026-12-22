"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Skill } from "@/lib/content";

const MINOR = 4; // small ticks between two skills
const fix = (n: number) => n.toFixed(2); // same text on server and client

/** The portrait inside a ring with one long tick per skill. Point around it to scrub. */
export function Dial(props: {
  photo: string;
  name: string;
  skills: Skill[];
  describe: (s: Skill) => string;
  onOpen: (s: Skill) => void;
}) {
  const { photo, name, skills, describe, onOpen } = props;
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const ring = useRef<HTMLDivElement>(null);
  const count = skills.length;

  useEffect(() => {
    if (held || count < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActive((a) => (a + 1) % count), 2400);
    return () => clearInterval(t);
  }, [held, count]);

  const point = (e: React.PointerEvent) => {
    if (!count) return;
    const box = ring.current!.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    const deg = (Math.atan2(y, x) * 180) / Math.PI + 90;
    setActive(Math.round((((deg + 360) % 360) / 360) * count) % count);
  };

  const total = count * MINOR;
  const skill = skills[Math.min(active, count - 1)];

  return (
    <div
      className="mx-auto w-full max-w-[27rem]"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        ref={ring}
        className="relative aspect-square cursor-pointer touch-pan-y"
        onPointerMove={point}
        onPointerDown={point}
        onClick={() => skill && onOpen(skill)}
      >
        <svg viewBox="0 0 400 400" className="absolute inset-0" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => {
            const major = i % MINOR === 0;
            const gap = Math.abs(i - active * MINOR);
            const near = Math.min(gap, total - gap);
            const on = near === 0;
            const length = (major ? 9 : 4) + Math.max(0, 16 - near * 3.5);
            return (
              <g key={i} transform={`rotate(${fix((i / total) * 360)} 200 200)`}>
                <rect
                  x={199}
                  y={2}
                  width={2}
                  height={26}
                  rx={1}
                  className={`origin-bottom transition-transform duration-300 ease-out [transform-box:fill-box] ${
                    on ? "fill-rose" : major ? "fill-soft" : "fill-edge"
                  }`}
                  style={{ transform: `scaleY(${fix(length / 26)})` }}
                />
              </g>
            );
          })}
        </svg>
        <div className="absolute inset-[9%] overflow-hidden rounded-full bg-raise">
          <Image src={photo} alt={`${name}'s portrait`} fill priority sizes="(min-width: 768px) 22rem, 80vw" className="scale-[1.045] object-cover" />
        </div>
      </div>
      {skill && (
        <div className="mt-4 flex min-h-14 items-center justify-between gap-4">
          <p>
            <span className="block text-xl font-medium">{skill.name}</span>
            <span className="text-soft">{describe(skill)}</span>
          </p>
          <button className="btn shrink-0" onClick={() => onOpen(skill)}>See it</button>
        </div>
      )}
    </div>
  );
}
