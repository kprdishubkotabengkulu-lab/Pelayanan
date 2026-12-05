import React from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
}

/**
 * Generates a deterministic, sharp vector QR-like matrix from a ticket/pole string
 * so E-Tickets and PJU QR scans render crisply at any DPI without external URLs.
 */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  value,
  size = 136,
  className = '',
}) => {
  const grid = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinderCell = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= grid - 7;
    const inBottomLeft = r >= grid - 7 && c < 7;
    if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

    const lr = r >= grid - 7 ? r - (grid - 7) : r;
    const lc = c >= grid - 7 ? c - (grid - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: React.ReactNode[] = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const finder = isFinderCell(r, c);
      let filled = false;
      if (finder !== null) {
        filled = finder;
      } else {
        const seed = Math.imul(hash ^ (r * 31 + c * 17), 2654435761) >>> 0;
        filled = (seed & 1) === 1 || (r === 6 && c % 2 === 0) || (c === 6 && r % 2 === 0);
      }
      if (filled) {
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={c}
            y={r}
            width={1}
            height={1}
            fill="#0B1F3A"
          />
        );
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      className={className}
      role="img"
      aria-label={`Kode QR ${value}`}
    >
      <rect width={grid} height={grid} fill="#FFFFFF" />
      {cells}
    </svg>
  );
};
