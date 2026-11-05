"use client";

// Reference: design/references/motion/number-change/
//
// A number that changes in place (ref-01: the balance changes, nothing around it moves) by rolling each digit in its own
// column, only the digits that change, settling quickly (ref-02: about 240 ms; ours 320 ms). Columns are keyed from the
// right, so a column keeps its identity when the number gets wider; a new leading column slides in. Grouping commas and
// the currency sign never move. One accessible name with the whole value; the columns are hidden. First draw, reduced
// motion and QA mode: still. Styles in rolling-number.css.

import { useEffect, useRef, useState } from "react";

import "./rolling-number.css";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

export const formatInt = (n: number) => Math.round(n).toLocaleString("en-PH");
export const formatPeso = (n: number) => `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export interface RollingNumberProps {
  value: number;
  format?: (n: number) => string;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function RollingNumber({ value, format = formatInt, className = "", ...data }: RollingNumberProps) {
  const text = format(value);
  const chars = Array.from(text);
  // the first draw is still: columns only transition after it
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = window.requestAnimationFrame(() => setSettled(true));
    return () => window.cancelAnimationFrame(t);
  }, []);
  // the width drawn last time: a column further left than that is new and slides in
  const prevWidth = useRef(chars.length);
  useEffect(() => {
    prevWidth.current = chars.length;
  }, [chars.length]);

  return (
    <span {...data} className={`rolling-number tnum ${className}`} data-rolling={settled ? "on" : "first"} data-value={value}>
      <span className="sr-only">{text}</span>
      <span className="rn-digits" aria-hidden>
        {chars.map((ch, i) => {
          const fromRight = chars.length - i; // stable key: position from the right
          const fresh = settled && fromRight > prevWidth.current;
          if (!DIGITS.includes(ch)) {
            return (
              <span key={`s${fromRight}`} className="rn-sep" data-rn-col={fromRight}>
                {ch}
              </span>
            );
          }
          const d = Number(ch);
          return (
            <span key={`d${fromRight}`} className="rn-col" data-rn-col={fromRight} data-rn-digit={d} data-rn-fresh={fresh ? "" : undefined}>
              <span className="rn-strip" style={{ transform: `translateY(${-d * 10}%)` }}>
                {DIGITS.map((x) => (
                  <span key={x} className="rn-cell">
                    {x}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
