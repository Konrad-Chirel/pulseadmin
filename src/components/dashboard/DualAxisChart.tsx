'use client';

import React, { useMemo, useState } from 'react';
import type { ChartPoint } from '@/data/seedData';
import { formatFrNumber } from '@/components/ui/Badges';

interface DualAxisChartProps {
  points: ChartPoint[];
  subtitle: string;
}

export function DualAxisChart({ points, subtitle }: DualAxisChartProps) {
  const defaultPeakIndex = useMemo(() => {
    const idx = points.findIndex((p) => p.isPeak);
    return idx >= 0 ? idx : Math.max(0, points.length - 2);
  }, [points]);

  const [activeIndex, setActiveIndex] = useState<number>(defaultPeakIndex);
  const safeIndex = Math.min(activeIndex, points.length - 1);
  const activePoint = points[safeIndex] ?? points[0];

  // SVG geometry
  const xStart = 94;
  const xStep = 74;
  const yTop = 24;
  const yBottom = 168;
  const plotH = yBottom - yTop; // 144px

  const revMin = 5000;
  const revMax = 20000;
  const sigMax = 60;

  const coords = points.map((p, i) => {
    const x = xStart + i * xStep;
    const revRatio = Math.max(0, Math.min(1, (p.revenue - revMin) / (revMax - revMin)));
    const revY = yBottom - revRatio * plotH;
    const sigRatio = Math.max(0, Math.min(1, p.signups / sigMax));
    const barH = Math.max(8, sigRatio * plotH);
    const barY = yBottom - barH;
    return { ...p, x, revY, barY, barH };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.revY.toFixed(1)}`).join(' ');
  const activeCoord = coords[safeIndex];

  // Position tooltip neatly left or right of active guide line
  const tooltipOnLeft = safeIndex >= 4;

  return (
    <article className="lg:col-span-2 bg-surface border border-border-hairline rounded-card p-5 md:p-6 shadow-card flex flex-col justify-between gap-5">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[16px] font-semibold text-ink">
            Évolution des revenus &amp; inscriptions
          </h2>
          <p className="text-[13px] font-medium text-ink-secondary">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-secondary">
            <span className="w-2.5 h-2.5 rounded-[4px] bg-primary" aria-hidden="true" />
            <span>Revenus (€)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-secondary">
            <span className="w-2.5 h-2.5 rounded-[4px] bg-primary-light" aria-hidden="true" />
            <span>Inscriptions</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-secondary">
            <span className="w-2.5 h-2.5 rounded-full bg-accent-tangerine" aria-hidden="true" />
            <span>Pic</span>
          </span>
        </div>
      </header>

      <div className="relative w-full">
        {/* Dual Y-Axis Titles */}
        <div className="flex items-center justify-between mb-1 px-1">
          <span className="text-[12px] font-semibold text-ink-secondary">Revenus (€)</span>
          <span className="text-[12px] font-semibold text-ink-secondary">Inscriptions</span>
        </div>

        {/* Interactive Floating Tooltip Card */}
        {activePoint && activeCoord && (
          <div
            className="hidden sm:flex flex-col gap-1 bg-surface border border-border-hairline rounded-control px-3 py-2 shadow-elevated absolute top-6 z-10 pointer-events-none transition-all duration-150"
            style={{
              left: tooltipOnLeft
                ? `calc(${(activeCoord.x / 640) * 100}% - 195px)`
                : `calc(${(activeCoord.x / 640) * 100}% + 14px)`,
            }}
          >
            <span className="text-[12px] font-semibold text-ink">{activePoint.fullDate}</span>
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-secondary">
                <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                <span>Revenus :</span>
              </span>
              <span className="font-mono text-[12px] font-medium text-ink tabular-nums">
                {formatFrNumber(activePoint.revenue)} €
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-secondary">
                <span className="w-2 h-2 rounded-full bg-primary-light" aria-hidden="true" />
                <span>Inscriptions :</span>
              </span>
              <span className="font-mono text-[12px] font-medium text-ink tabular-nums">
                {activePoint.signups}
              </span>
            </div>
          </div>
        )}

        <svg
          viewBox="0 0 640 212"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Graphique double axe des revenus en euros et des inscriptions"
        >
          {/* Horizontal Gridlines (#EFEDE6) */}
          {[24, 72, 120, 168].map((y) => (
            <line key={y} x1="56" y1={y} x2="584" y2={y} stroke="#EFEDE6" strokeWidth="1" />
          ))}

          {/* Left Y-Axis Labels: Revenus (€) */}
          <text x="48" y="28" textAnchor="end" fill="#555B66" className="font-mono text-[11px]">
            20 k€
          </text>
          <text x="48" y="76" textAnchor="end" fill="#555B66" className="font-mono text-[11px]">
            15 k€
          </text>
          <text x="48" y="124" textAnchor="end" fill="#555B66" className="font-mono text-[11px]">
            10 k€
          </text>
          <text x="48" y="172" textAnchor="end" fill="#555B66" className="font-mono text-[11px]">
            5 k€
          </text>

          {/* Right Y-Axis Labels: Inscriptions */}
          <text x="594" y="28" textAnchor="start" fill="#555B66" className="font-mono text-[11px]">
            60
          </text>
          <text x="594" y="76" textAnchor="start" fill="#555B66" className="font-mono text-[11px]">
            40
          </text>
          <text x="594" y="124" textAnchor="start" fill="#555B66" className="font-mono text-[11px]">
            20
          </text>
          <text x="594" y="172" textAnchor="start" fill="#555B66" className="font-mono text-[11px]">
            0
          </text>

          {/* Vertical Dashed Guide Line at Active Point */}
          {activeCoord && (
            <line
              x1={activeCoord.x}
              y1="24"
              x2={activeCoord.x}
              y2="168"
              stroke="#D9D6CC"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          )}

          {/* Secondary Series: Light Cobalt Bars (Inscriptions) */}
          {coords.map((c, idx) => (
            <rect
              key={`bar-${c.label}`}
              x={c.x - 9}
              y={c.barY}
              width="18"
              height={c.barH}
              rx="3"
              fill={idx === safeIndex ? '#7D96EA' : '#9DB0EE'}
              className="transition-colors duration-150 cursor-pointer"
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => setActiveIndex(idx)}
            />
          ))}

          {/* Main Series: Cobalt Line (Revenus) */}
          <polyline
            fill="none"
            stroke="#2547D0"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />

          {/* Interactive Data Points + Hit Zones */}
          {coords.map((c, idx) => {
            const isSelected = idx === safeIndex;
            const isPeak = Boolean(c.isPeak);
            return (
              <g
                key={`pt-${c.label}`}
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
              >
                <rect x={c.x - 28} y="16" width="56" height="186" fill="transparent" />
                <circle
                  cx={c.x}
                  cy={c.revY}
                  r={isSelected || isPeak ? 5.5 : 4}
                  fill={isPeak ? '#E8643A' : isSelected ? '#2547D0' : '#FFFFFF'}
                  stroke={isPeak ? '#FFFFFF' : '#2547D0'}
                  strokeWidth="2"
                />
                <text
                  x={c.x}
                  y="194"
                  textAnchor="middle"
                  fill={isSelected ? '#14161C' : '#555B66'}
                  fontWeight={isSelected ? '600' : '400'}
                  className="font-mono text-[11px]"
                >
                  {c.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Mobile Compact Selected Point Readout */}
        {activePoint && (
          <div className="sm:hidden mt-2.5 px-3 py-2.5 rounded-control bg-surface-subtle border border-border-hairline flex items-center justify-between gap-2 text-[12px]">
            <span className="font-semibold text-ink whitespace-nowrap">{activePoint.fullDate}</span>
            <div className="flex items-center gap-2 font-mono text-ink tabular-nums whitespace-nowrap">
              <span className="font-semibold text-primary">{formatFrNumber(activePoint.revenue)} €</span>
              <span className="text-ink-muted">·</span>
              <span>{activePoint.signups} inscrits</span>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
