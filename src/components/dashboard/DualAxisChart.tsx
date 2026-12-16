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

  // Spacious SVG geometry (+54% taller plot area, zero wasted top gap)
  const xStart = 94;
  const xStep = 74;
  const yTop = 22;
  const yBottom = 244;
  const plotH = yBottom - yTop; // 222px

  const revMin = 5000;
  const revMax = 20000;
  const sigMax = 60;

  const coords = points.map((p, i) => {
    const x = xStart + i * xStep;
    const revRatio = Math.max(0, Math.min(1, (p.revenue - revMin) / (revMax - revMin)));
    const revY = yBottom - revRatio * plotH;
    const sigRatio = Math.max(0, Math.min(1, p.signups / sigMax));
    const barH = Math.max(12, sigRatio * plotH);
    const barY = yBottom - barH;
    return { ...p, x, revY, barY, barH };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.revY.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 0
      ? `M ${coords[0].x},${yBottom} ${coords
          .map((c) => `L ${c.x},${c.revY.toFixed(1)}`)
          .join(' ')} L ${coords[coords.length - 1].x},${yBottom} Z`
      : '';
  const activeCoord = coords[safeIndex];

  // Position tooltip neatly left or right of active guide line
  const tooltipOnLeft = safeIndex >= 4;

  const gridYs = [yTop, yTop + plotH / 3, yTop + (2 * plotH) / 3, yBottom];

  return (
    <article className="lg:col-span-2 bg-surface border border-border-hairline rounded-card p-5 md:p-6 shadow-card flex flex-col gap-5">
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

      <div className="relative w-full flex-1 flex flex-col justify-center">
        {/* Dual Y-Axis Titles */}
        <div className="flex items-center justify-between mb-1.5 px-1">
          <span className="text-[12px] font-semibold text-ink-secondary">Revenus (€)</span>
          <span className="text-[12px] font-semibold text-ink-secondary">Inscriptions</span>
        </div>

        {/* Interactive Floating Tooltip Card */}
        {activePoint && activeCoord && (
          <div
            className="hidden sm:flex flex-col gap-1 bg-surface border border-border-hairline rounded-control px-3 py-2 shadow-elevated absolute top-8 z-10 pointer-events-none transition-all duration-150"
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
          viewBox="0 0 640 284"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Graphique double axe des revenus en euros et des inscriptions"
        >
          <defs>
            <linearGradient id="pulseRevenueArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--color-primary))" stopOpacity="0.16" />
              <stop offset="100%" stopColor="rgb(var(--color-primary))" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines (theme-aware) */}
          {gridYs.map((y) => (
            <line
              key={y}
              x1="56"
              y1={y}
              x2="584"
              y2={y}
              stroke="rgb(var(--color-border-hairline))"
              strokeWidth="1"
            />
          ))}

          {/* Left Y-Axis Labels: Revenus (€) */}
          {[
            { y: gridYs[0] + 4, label: '20 k€' },
            { y: gridYs[1] + 4, label: '15 k€' },
            { y: gridYs[2] + 4, label: '10 k€' },
            { y: gridYs[3] + 4, label: '5 k€' },
          ].map((tick) => (
            <text
              key={tick.label}
              x="48"
              y={tick.y}
              textAnchor="end"
              fill="rgb(var(--color-ink-secondary))"
              className="font-mono text-[11px]"
            >
              {tick.label}
            </text>
          ))}

          {/* Right Y-Axis Labels: Inscriptions */}
          {[
            { y: gridYs[0] + 4, label: '60' },
            { y: gridYs[1] + 4, label: '40' },
            { y: gridYs[2] + 4, label: '20' },
            { y: gridYs[3] + 4, label: '0' },
          ].map((tick) => (
            <text
              key={tick.label}
              x="594"
              y={tick.y}
              textAnchor="start"
              fill="rgb(var(--color-ink-secondary))"
              className="font-mono text-[11px]"
            >
              {tick.label}
            </text>
          ))}

          {/* Vertical Dashed Guide Line at Active Point */}
          {activeCoord && (
            <line
              x1={activeCoord.x}
              y1={yTop}
              x2={activeCoord.x}
              y2={yBottom}
              stroke="rgb(var(--color-border-strong))"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          )}

          {/* Subtle Revenue Area Fill */}
          {areaPath && <path d={areaPath} fill="url(#pulseRevenueArea)" />}

          {/* Secondary Series: Light Cobalt Bars (Inscriptions) */}
          {coords.map((c, idx) => (
            <rect
              key={`bar-${c.label}`}
              x={c.x - 12}
              y={c.barY}
              width="24"
              height={c.barH}
              rx="5"
              fill={idx === safeIndex ? 'rgb(var(--color-primary))' : 'rgb(var(--color-primary-light))'}
              fillOpacity={idx === safeIndex ? 0.52 : 0.34}
              className="transition-all duration-150 cursor-pointer"
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => setActiveIndex(idx)}
            />
          ))}

          {/* Main Series: Cobalt Line (Revenus) */}
          <polyline
            fill="none"
            stroke="rgb(var(--color-primary))"
            strokeWidth="2.6"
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
                <rect x={c.x - 32} y={yTop - 8} width="64" height={plotH + 46} fill="transparent" />
                <circle
                  cx={c.x}
                  cy={c.revY}
                  r={isSelected || isPeak ? 6 : 4.5}
                  fill={
                    isPeak
                      ? '#E8643A'
                      : isSelected
                        ? 'rgb(var(--color-primary))'
                        : 'rgb(var(--color-surface))'
                  }
                  stroke={isPeak ? '#FFFFFF' : 'rgb(var(--color-primary))'}
                  strokeWidth="2.2"
                />
                <text
                  x={c.x}
                  y={yBottom + 26}
                  textAnchor="middle"
                  fill={
                    isSelected
                      ? 'rgb(var(--color-ink))'
                      : 'rgb(var(--color-ink-secondary))'
                  }
                  fontWeight={isSelected ? '600' : '400'}
                  className="font-mono text-[11.5px]"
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
              <span className="font-semibold text-primary">
                {formatFrNumber(activePoint.revenue)} €
              </span>
              <span className="text-ink-muted">·</span>
              <span>{activePoint.signups} inscrits</span>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
