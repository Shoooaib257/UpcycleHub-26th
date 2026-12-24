/*
 * Twelve pieces of wood and four things they can be. No piece changes size, is added or is removed:
 * each object is only a different position and angle for the same twelve.
 */
type Pose = [x: number, y: number, angle: number];

const size = { post: [130, 24], board: [240, 24], block: [44, 34] } as const;

export const PIECES = [
  ...["#b98d55", "#c29862", "#b98d55", "#c29862"].map((fill) => ({ size: size.post, fill })),
  ...["#d8b47c", "#cfa76d", "#d8b47c", "#cfa76d"].map((fill) => ({ size: size.board, fill })),
  ...["#a67c48", "#b0854f", "#a67c48", "#b0854f"].map((fill) => ({ size: size.block, fill })),
];

export const NAMES = ["a pallet", "an armchair", "a bookshelf", "a planter"];

// Order: 4 posts, 4 boards, 4 blocks.
export const POSES: Pose[][] = [
  [ // pallet
    [96, 182, 90], [165, 182, 90], [235, 182, 90], [304, 182, 90],
    [200, 130, 0], [200, 165, 0], [200, 200, 0], [200, 235, 0],
    [96, 265, 0], [165, 265, 0], [235, 265, 0], [304, 265, 0],
  ],
  [ // armchair
    [100, 165, 90], [300, 165, 90], [68, 240, 90], [332, 240, 90],
    [200, 128, 0], [200, 164, 0], [200, 200, 0], [200, 250, 0],
    [68, 170, 0], [332, 170, 0], [108, 285, 90], [292, 285, 90],
  ],
  [ // bookshelf: the two short pairs sit end to end as its top and base
    [135, 66, 0], [265, 66, 0], [135, 304, 0], [265, 304, 0],
    [92, 185, 90], [308, 185, 90], [200, 120, 0], [200, 215, 0],
    [138, 86, 90], [176, 86, 90], [252, 186, 0], [150, 270, 90],
  ],
  [ // planter
    [150, 135, 90], [250, 135, 90], [72, 253, 90], [328, 253, 90],
    [200, 214, 0], [200, 240, 0], [200, 266, 0], [200, 292, 0],
    [110, 321, 0], [290, 321, 0], [150, 64, 45], [250, 64, 45],
  ],
];

export const place = (x: number, y: number, angle: number) => `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)})`;

export function Plank({ i }: { i: number }) {
  const { size: [w, h], fill } = PIECES[i];
  return (
    <>
      <rect x={-w / 2} y={-h / 2 + 4} width={w} height={h} rx="5" fill="#2c3519" opacity="0.1" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="5" fill={fill} />
      <path d={`M ${-w / 2 + 16} -3 q ${w / 5} 5 ${w / 2.4} 0 M ${w / 14} 5 h ${w / 5}`} fill="none" stroke="#8a6335" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
      <circle cx={-w / 2 + 8} cy="0" r="2.2" fill="#6f4f2a" />
      <circle cx={w / 2 - 8} cy="0" r="2.2" fill="#6f4f2a" />
    </>
  );
}
