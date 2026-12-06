import type { ReactElement } from 'react';
import type { DecorId, FlowerId, FoodId, PlantKind, TreatId, TreeId, VegId, VisitorId } from '../../state/garden';

// Artwork for the Kiskert. Plants share one 160 × 220 box standing on its
// bottom edge, so beds line up whatever grows in them.

const LEAF = '#3F8F3A';
const LEAF_LIGHT = '#5BAA4A';
/** A thirsty plant's leaves: paler and duller, never brown or dead. */
const DRY = '#8FA857';

/** Where the blueberry clusters hang, in ripening order. */
const BERRIES = [
  [48, 140],
  [108, 124],
  [86, 158]
];
const PEARS = [
  [58, 62],
  [110, 54],
  [124, 112],
  [82, 108],
  [44, 124]
];

/** Each flower kind's main colour, for its head and its seed packet. They differ in lightness too, not only in hue. */
export const FLOWER_COLORS: Record<FlowerId, string> = {
  malva: '#F4A3C4',
  tulip: '#E8603C',
  primrose: '#F2C230',
  cornflower: '#3F74C9',
  bellflower: '#8A5CC2'
};

/** A flower's head, in the flower's own 120 × 165 box (the stem runs up to y 70). */
function FlowerHead({ id }: { id: FlowerId }) {
  const color = FLOWER_COLORS[id];
  switch (id) {
    case 'tulip':
      return (
        <>
          <path d="M28 28 L44 50 L60 18 L76 50 L92 28 C96 70 82 94 60 94 C38 94 24 70 28 28 Z" fill={color} />
          <path d="M44 50 L60 18 L76 50 C70 66 50 66 44 50 Z" fill="#C9452A" />
        </>
      );
    case 'primrose':
      return (
        <>
          <g fill={color}>
            <circle cx="60" cy="32" r="19" />
            <circle cx="87" cy="52" r="19" />
            <circle cx="77" cy="83" r="19" />
            <circle cx="43" cy="83" r="19" />
            <circle cx="33" cy="52" r="19" />
          </g>
          <g stroke="#C99A12" strokeWidth="3" strokeLinecap="round">
            <path d="M60 18v8M97 46l-7 3M86 96l-4-6M34 96l4-6M23 46l7 3" />
          </g>
          <circle cx="60" cy="60" r="13" fill="#E8851A" />
        </>
      );
    case 'cornflower':
      return (
        <>
          <g fill={color}>
            {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => (
              <path key={a} d="M60 58 L48 16 L56 22 L60 12 L64 22 L72 16 Z" transform={`rotate(${a} 60 58)`} />
            ))}
          </g>
          <circle cx="60" cy="58" r="13" fill="#26315F" />
        </>
      );
    case 'bellflower':
      return (
        <>
          <path d="M60 72 C60 40 70 26 92 22 M60 50 C52 40 40 36 26 40" stroke={LEAF} strokeWidth="5" fill="none" strokeLinecap="round" />
          {[
            [92, 24],
            [28, 42],
            [66, 64]
          ].map(([x, y]) => (
            <path
              key={`${x},${y}`}
              d="M0 0 C-12 0 -16 14 -18 30 L-12 26 L-6 31 L0 26 L6 31 L12 26 L18 30 C16 14 12 0 0 0 Z"
              transform={`translate(${x} ${y})`}
              fill={color}
            />
          ))}
        </>
      );
    default:
      return (
        <>
          <g fill={color}>
            <circle cx="60" cy="34" r="18" />
            <circle cx="86" cy="54" r="18" />
            <circle cx="76" cy="82" r="18" />
            <circle cx="44" cy="82" r="18" />
            <circle cx="34" cy="54" r="18" />
          </g>
          <circle cx="60" cy="60" r="15" fill="#FFC93C" />
        </>
      );
  }
}

function Flower({ id = 'malva' }: { id?: FlowerId }) {
  return (
    <g transform="translate(20 50)">
      <path d="M60 165V70" stroke={LEAF} strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="40" cy="120" rx="20" ry="9" fill={LEAF_LIGHT} transform="rotate(-30 40 120)" />
      <ellipse cx="80" cy="105" rx="20" ry="9" fill={LEAF_LIGHT} transform="rotate(30 80 105)" />
      <FlowerHead id={id} />
    </g>
  );
}

/** A flower kind's head on its own: the choice buttons and the Magtár's seed packets. */
export function FlowerIcon({ id, size = 40 }: { id: FlowerId; size?: number }) {
  return (
    <svg aria-hidden="true" className="flower-icon" width={size} height={size} viewBox="12 6 96 96">
      <FlowerHead id={id} />
    </svg>
  );
}

/** A small flower of the Kiskert's border: the whole flower, stem and all. */
export function BorderFlower({ id }: { id: FlowerId }) {
  return (
    <svg aria-hidden="true" className="border-flower" viewBox="24 52 112 150">
      <Flower id={id} />
    </svg>
  );
}

/** A paper packet of flower seeds with the flower printed on it (Magtár). */
export function SeedPacket({ id, owned }: { id: FlowerId; owned: boolean }) {
  return (
    <svg aria-hidden="true" className="seed-packet" viewBox="0 0 92 112">
      <path d="M8 10 H84 L80 108 H12 Z" fill={owned ? '#F3E3B3' : '#FBF4E2'} stroke="#C98443" strokeWidth="3" strokeLinejoin="round" />
      <path d="M8 10 L16 2 L24 10 L32 2 L40 10 L48 2 L56 10 L64 2 L72 10 L80 2 L84 10" fill="none" stroke="#C98443" strokeWidth="3" strokeLinejoin="round" />
      <rect x="18" y="22" width="56" height="62" rx="12" fill="#FFFFFF" />
      <g transform="translate(16 24) scale(0.5)">
        <FlowerHead id={id} />
      </g>
    </svg>
  );
}

/** The seed sack the child counts seeds out of. */
export function SeedSack({ size = 96 }: { size?: number }) {
  return (
    <svg aria-hidden="true" className="seed-sack" width={size} height={size} viewBox="0 0 96 96">
      <path d="M30 26 C24 40 16 54 16 70 C16 84 30 90 48 90 C66 90 80 84 80 70 C80 54 72 40 66 26 Z" fill="#D9B27A" stroke="#A9783F" strokeWidth="3" />
      <path d="M30 26 C38 20 58 20 66 26 C60 30 36 30 30 26 Z" fill="#B88A50" />
      <path d="M34 24 C40 12 56 12 62 24" stroke="#7A5236" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="48" cy="60" rx="10" ry="13" fill="#B77B45" />
      <path d="M48 49 C45 55 45 64 48 72" stroke="#8A5A2E" strokeWidth="2" fill="none" />
    </svg>
  );
}

/** [x, y, radius] circles for the leaf masses. */
const BUSH_LEAVES = [[40, 146, 22], [58, 122, 24], [82, 110, 26], [106, 120, 24], [124, 144, 22], [52, 166, 20], [112, 166, 20], [82, 146, 32]];
const CROWN_LEAVES = [[85, 40, 32], [60, 70, 32], [110, 70, 32], [48, 106, 30], [122, 106, 30], [85, 96, 42], [64, 134, 24], [106, 134, 24]];

function Leafage({ fill, blobs }: { fill: string; blobs: number[][] }) {
  return (
    <g fill={fill}>
      {blobs.map(([x, y, r]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={r} />
      ))}
    </g>
  );
}

/** A hanging cluster of dusty-blue blueberries, each with its little dark crown. One cluster is one pick. */
function BerryCluster({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 -14 Q1 -6 0 0 M0 -10 Q8 -6 9 4 M0 -10 Q-6 -4 -7 6" stroke="#7A4A2E" strokeWidth="1.6" fill="none" />
      {[[0, 2], [9, 8], [-7, 9], [2, 14]].map(([bx, by]) => (
        <g key={`${bx},${by}`} transform={`translate(${bx} ${by})`}>
          <circle r="7" fill="#4E6DB4" />
          <ellipse cx="-2.6" cy="-2.6" rx="2.6" ry="1.7" fill="#A9BCE3" />
          <circle cx="1.4" cy="2.2" r="2.2" fill="#26315F" />
        </g>
      ))}
    </g>
  );
}

/** A ripe pear hanging on its stalk: yellow with a red blush. */
function HangingPear({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 -12 C1 -18 3 -22 6 -25" stroke="#6B4A2E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path
        d="M0 -12 C-5 -12 -6 -6 -6 -2 C-11 2 -14 8 -14 14 A14 13 0 0 0 14 14 C14 8 11 2 6 -2 C6 -6 5 -12 0 -12 Z"
        fill="#F0D75A"
        stroke="#A08A1E"
        strokeWidth="1.6"
      />
      <ellipse cx="6" cy="13" rx="6" ry="7" fill="#E9925A" fillOpacity="0.55" />
      <ellipse cx="-6" cy="8" rx="2.4" ry="5" fill="#FFFFFF" fillOpacity="0.4" />
      <g fill="#A08A1E">
        <circle cx="-2" cy="18" r="0.9" />
        <circle cx="3" cy="4" r="0.9" />
        <circle cx="-7" cy="20" r="0.9" />
      </g>
    </g>
  );
}

/** A blueberry bush: thin reddish canes from the ground under a leafy mass. A thirsty one sags a little lower and paler; its berries stay on. */
function Bush({ fruit = 3, dry = false }: { fruit?: number; dry?: boolean }) {
  return (
    <>
      <path
        d="M80 218 C74 196 52 170 36 146 M80 218 C78 184 66 150 60 120 M80 218 C82 184 96 150 102 116 M80 218 C86 196 110 170 126 144 M80 218 C80 194 80 160 82 128"
        stroke="#8A4B3A"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <g transform={dry ? 'translate(0 13) scale(1 0.94)' : undefined}>
        <Leafage fill={dry ? DRY : LEAF} blobs={BUSH_LEAVES} />
        {BERRIES.slice(0, fruit).map(([x, y]) => (
          <BerryCluster key={`${x},${y}`} x={x} y={y} />
        ))}
      </g>
    </>
  );
}

/** A red apple hanging on its stalk. */
function HangingApple({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 -10 C1 -15 3 -18 5 -20" stroke="#6B4A2E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M0 -8 C-6 -12 -14 -8 -14 2 C-14 12 -6 16 0 14 C6 16 14 12 14 2 C14 -8 6 -12 0 -8 Z" fill="#D9432E" stroke="#9E2A1B" strokeWidth="1.6" />
      <ellipse cx="-6" cy="-1" rx="2.6" ry="5" fill="#FFFFFF" fillOpacity="0.4" />
    </g>
  );
}

/** A pair of dark red cherries on their joined stalks. */
function HangingCherries({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 -18 C-2 -10 -6 -4 -7 2 M0 -18 C2 -10 6 -4 7 4" stroke="#4E7A2E" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="-7" cy="6" r="7" fill="#B3263A" stroke="#7A1424" strokeWidth="1.4" />
      <circle cx="7" cy="8" r="7" fill="#C7334A" stroke="#7A1424" strokeWidth="1.4" />
      <ellipse cx="-9" cy="4" rx="1.8" ry="2.6" fill="#FFFFFF" fillOpacity="0.45" />
    </g>
  );
}

/** A walnut in its green husk. */
function HangingNut({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 -10 V-16" stroke="#6B4A2E" strokeWidth="2.4" strokeLinecap="round" />
      <circle r="11" fill="#7FA34A" stroke="#4E6B2A" strokeWidth="1.6" />
      <path d="M-3 -8 C-6 -2 -6 4 -3 9" stroke="#4E6B2A" strokeWidth="1.4" fill="none" />
      <ellipse cx="-4" cy="-3" rx="2" ry="3.4" fill="#FFFFFF" fillOpacity="0.3" />
    </g>
  );
}

/** Each tree kind's crown colour and fruit. */
const TREE_LOOK: Record<TreeId, { leaf: string; Fruit: (pr: { x: number; y: number }) => ReactElement }> = {
  pear: { leaf: LEAF, Fruit: HangingPear },
  apple: { leaf: '#4C9A3F', Fruit: HangingApple },
  cherry: { leaf: '#3A8250', Fruit: HangingCherries },
  walnut: { leaf: '#5E9640', Fruit: HangingNut }
};

/** A fruit tree: tapering trunk, upright egg-shaped crown, hanging fruit. A thirsty one's crown droops a little and pales; its fruit stays on. */
function FruitTree({ fruit = 5, dry = false, tree = 'pear' }: { fruit?: number; dry?: boolean; tree?: TreeId }) {
  const { leaf, Fruit } = TREE_LOOK[tree];
  return (
    <>
      <path d="M72 220 C74 196 76 172 77 150 L93 150 C94 172 96 196 98 220 Z" fill="#7A5236" />
      <path d="M80 212 C80 196 82 182 81 166 M89 206 C89 192 88 178 89 164" stroke="#5E3E28" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M85 168 C72 152 58 140 48 122 M86 160 C100 142 112 130 120 112 M85 156 V100" stroke="#7A5236" strokeWidth="7" fill="none" strokeLinecap="round" />
      <g transform={dry ? 'translate(0 8)' : undefined}>
        <Leafage fill={dry ? DRY : leaf} blobs={tree === 'walnut' ? WALNUT_LEAVES : CROWN_LEAVES} />
        {PEARS.slice(0, fruit).map(([x, y]) => (
          <Fruit key={`${x},${y}`} x={x} y={y} />
        ))}
      </g>
    </>
  );
}

/** A walnut's crown is broader and rounder than the fruit trees'. */
const WALNUT_LEAVES = [[85, 50, 34], [52, 74, 32], [118, 74, 32], [36, 108, 28], [134, 108, 28], [85, 96, 44], [62, 132, 26], [108, 132, 26]];

/** A young plant that already shows its kind: a flower's closed bud in its own colour, a fruit tree's thin sapling with
 * one blossom, the bush's low wide tuft. Drawn from the bottom middle of the plant box, a little right of centre to
 * leave room for the stake. */
function Sprout({ kind, flower, dry }: { kind: PlantKind; flower: FlowerId; dry: boolean }) {
  const leaf = dry ? DRY : LEAF;
  const light = dry ? DRY : LEAF_LIGHT;
  if (kind === 'tree') {
    return (
      <g transform="translate(104 218) scale(1.5)">
        <path d="M0 2V-92" stroke="#7A5236" strokeWidth="7" strokeLinecap="round" />
        <path d="M0 -46L-20 -62M0 -64L20 -80" stroke="#7A5236" strokeWidth="4" strokeLinecap="round" />
        <circle cx="-22" cy="-66" r="12" fill={leaf} />
        <circle cx="22" cy="-84" r="12" fill={leaf} />
        <circle cx="0" cy="-98" r="14" fill={light} />
        <g transform="translate(14 -104)" fill="#FFFFFF">
          <circle cy="-5" r="5" />
          <circle cx="5" r="5" />
          <circle cy="5" r="5" />
          <circle cx="-5" r="5" />
          <circle r="3" fill="#F2C230" />
        </g>
      </g>
    );
  }
  if (kind === 'bush') {
    return (
      <g transform="translate(104 218) scale(1.3)">
        <path d="M0 0C-8 -14 -20 -24 -32 -30M0 0V-42M0 0C8 -14 20 -24 32 -30" stroke="#8A4B3A" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <circle cx="-32" cy="-32" r="12" fill={leaf} />
        <circle cx="32" cy="-32" r="12" fill={leaf} />
        <circle cx="0" cy="-44" r="13" fill={light} />
        <circle cx="-16" cy="-20" r="10" fill={light} />
        <circle cx="16" cy="-20" r="10" fill={light} />
      </g>
    );
  }
  return (
    <g transform="translate(104 218) scale(1.5)">
      <path d="M0 2V-52" stroke={leaf} strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="-13" cy="-22" rx="15" ry="7" fill={light} transform="rotate(-30 -13 -22)" />
      <ellipse cx="13" cy="-32" rx="15" ry="7" fill={light} transform="rotate(30 13 -32)" />
      <path d="M0 -84C-13 -74 -13 -56 0 -50C13 -56 13 -74 0 -84Z" fill={FLOWER_COLORS[flower]} />
      <path d="M-10 -58Q0 -42 10 -58Q0 -51 -10 -58Z" fill={leaf} />
    </g>
  );
}

/** A gardener's stake beside a young plant: a little card with the picture of what will grow there, the same as on
 * the seed choice, so a child who can't read yet still knows. It comes out once the plant has grown. */
function PlantStake({ kind, flower, tree }: { kind: PlantKind; flower: FlowerId; tree: TreeId }) {
  return (
    <g>
      <rect x="31" y="126" width="10" height="94" rx="3" fill="#A9763F" />
      <rect x="2" y="58" width="68" height="68" rx="14" fill="#FFFBEF" stroke="#A9763F" strokeWidth="4" />
      {kind === 'flower' ? (
        <svg x="9" y="65" width="54" height="54" viewBox="12 6 96 96">
          <FlowerHead id={flower} />
        </svg>
      ) : kind === 'bush' ? (
        <g transform="translate(9 65)">
          <BerryIcon size={54} />
        </g>
      ) : tree === 'pear' ? (
        <g transform="translate(13 64)">
          <PearIcon size={48} />
        </g>
      ) : (
        <g transform="translate(9 65)">
          <FruitIcon id={tree === 'walnut' ? 'nut' : tree} size={54} />
        </g>
      )}
    </g>
  );
}

/** A planting in the Kiskert: a young plant with its stake until it has grown, then the plant with its ripe fruit. */
export function GardenPlant({
  kind,
  grown,
  fruit = 0,
  thirsty = false,
  flower = 'malva',
  tree = 'pear'
}: {
  kind: PlantKind;
  grown: boolean;
  fruit?: number;
  thirsty?: boolean;
  flower?: FlowerId;
  tree?: TreeId;
}) {
  return (
    <svg aria-hidden="true" className={`gplant gplant--${grown ? kind : 'sprout'}${thirsty ? ' gplant--thirsty' : ''}`} viewBox="0 0 160 220">
      {!grown ? (
        <>
          <PlantStake kind={kind} flower={flower} tree={tree} />
          <Sprout kind={kind} flower={flower} dry={thirsty} />
        </>
      ) : kind === 'flower' ? (
        <Flower id={flower} />
      ) : kind === 'bush' ? (
        <Bush fruit={fruit} dry={thirsty} />
      ) : (
        <FruitTree fruit={fruit} dry={thirsty} tree={tree} />
      )}
    </svg>
  );
}

/** A picked pear, for the basket. */
export function PearIcon({ size = 28 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={Math.round(size * 1.15)} viewBox="0 0 36 42">
      <path d="M18 9 C18 6 19 3 21 1" stroke="#6B4A2E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M20 4 C24 0 30 0 32 3 C28 6 23 6 20 4 Z" fill={LEAF_LIGHT} />
      <path d="M18 9 C13 9 12 15 12 18 C8 21 5 26 5 31 A13 10.5 0 0 0 31 31 C31 26 28 21 24 18 C24 15 23 9 18 9 Z" fill="#F0D75A" stroke="#A08A1E" strokeWidth="1.8" />
      <ellipse cx="24" cy="31" rx="5.5" ry="6" fill="#E9925A" fillOpacity="0.55" />
      <ellipse cx="11" cy="26" rx="2" ry="4.5" fill="#FFFFFF" fillOpacity="0.4" />
    </svg>
  );
}

/** A picked bunch of blueberries, for the basket. */
export function BerryIcon({ size = 28 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 36 36">
      <path d="M18 4 C19 9 22 11 28 10" stroke={LEAF} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M28 10 C30 5 34 4 35 6 C33 9 31 10 28 10 Z" fill={LEAF_LIGHT} />
      <g fill="#4E6DB4" stroke="#2F4A8A" strokeWidth="1.6">
        <circle cx="12" cy="16" r="7" />
        <circle cx="24" cy="16" r="7" />
        <circle cx="18" cy="27" r="7" />
      </g>
      <g fill="#A9BCE3">
        <ellipse cx="9.5" cy="13.5" rx="2.2" ry="1.4" />
        <ellipse cx="21.5" cy="13.5" rx="2.2" ry="1.4" />
        <ellipse cx="15.5" cy="24.5" rx="2.2" ry="1.4" />
      </g>
      <g fill="#26315F">
        <circle cx="13.5" cy="18" r="1.8" />
        <circle cx="25.5" cy="18" r="1.8" />
        <circle cx="19.5" cy="29" r="1.8" />
      </g>
    </svg>
  );
}

/** The watering can on the Kiskert's care button. */
export function CanIcon({ size = 34 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 18h22v20a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" />
      <path d="M32 22l10-8M40 12l4 4" />
      <path d="M14 18c0-6 4-10 7-10s7 4 7 10" />
    </svg>
  );
}

/** The drop badge on a thirsty plant. */
export function DropIcon({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={Math.round(size * 1.25)} viewBox="0 0 24 30">
      <path d="M12 2C8 9 3 14 3 20a9 9 0 0 0 18 0c0-6-5-11-9-18z" fill="currentColor" />
    </svg>
  );
}

/** The plant on a choice button in the Kiskert. */
export function PlantIcon({ kind, flower = 'malva', tree = 'pear' }: { kind: PlantKind; flower?: FlowerId; tree?: TreeId }) {
  return (
    <svg aria-hidden="true" className="gplant-icon" viewBox="0 0 160 220">
      {kind === 'flower' ? <Flower id={flower} /> : kind === 'bush' ? <Bush /> : <FruitTree tree={tree} />}
    </svg>
  );
}

/** A picked apple, cherry pair or walnut, for the basket and the gift cards. */
export function FruitIcon({ id, size = 28 }: { id: 'apple' | 'cherry' | 'nut'; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="-18 -22 36 40">
      {id === 'apple' ? <HangingApple x={0} y={2} /> : id === 'cherry' ? <HangingCherries x={0} y={0} /> : <HangingNut x={0} y={2} />}
    </svg>
  );
}

/** One carrot, pulled: for counting on the gift card. */
export function CarrotIcon({ size = 28 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={Math.round(size * 1.3)} viewBox="0 0 40 52">
      <path d="M20 16 L12 2 M20 16 V0 M20 16 L28 2" stroke={LEAF} strokeWidth="4" strokeLinecap="round" />
      <path d="M10 14 H30 L22 50 H18 Z" fill="#EF6C3A" stroke="#C8552B" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M15 24h5M17 34h4" stroke="#C8552B" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** One lettuce head: for counting on the gift card. */
export function LettuceIcon({ size = 28 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40">
      <ellipse cx="11" cy="26" rx="10" ry="9" fill="#7CB342" />
      <ellipse cx="29" cy="26" rx="10" ry="9" fill="#7CB342" />
      <ellipse cx="20" cy="20" rx="13" ry="13" fill="#9CCC65" />
      <ellipse cx="20" cy="23" rx="7" ry="7" fill="#C5E1A5" />
      <path d="M20 12v16M15 19l5 4 5-4" stroke="#7CB342" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** A grain of pollen: a small yellow ball. */
export function PollenIcon({ size = 24 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" fill="#F7C948" stroke="#C99A12" strokeWidth="1.6" />
      <g fill="#C99A12">
        <circle cx="9" cy="9" r="1.4" />
        <circle cx="15" cy="10" r="1.4" />
        <circle cx="11" cy="15" r="1.4" />
      </g>
    </svg>
  );
}

/** The garden food a visitor loves, one of it, for counting. */
export function FoodIcon({ id, size = 28 }: { id: FoodId; size?: number }) {
  if (id === 'carrot') return <CarrotIcon size={size} />;
  if (id === 'lettuce') return <LettuceIcon size={size} />;
  if (id === 'pollen') return <PollenIcon size={size} />;
  return <FruitIcon id={id} size={size} />;
}

/** A Veteményes spot: three carrots' tops, or three lettuce heads, or seedlings while they grow. */
export function VegPatch({ kind, ripe }: { kind: VegId; ripe: boolean }) {
  return (
    <svg aria-hidden="true" className={`veg-art veg-art--${kind}${ripe ? '' : ' veg-art--young'}`} viewBox="0 0 110 92">
      {!ripe ? (
        <g stroke={LEAF} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M25 88V70M25 74L17 64M25 74L33 64" />
          <path d="M55 88V66M55 72L47 60M55 72L63 60" />
          <path d="M85 88V70M85 74L77 64M85 74L93 64" />
        </g>
      ) : kind === 'carrot' ? (
        <>
          <g stroke={LEAF} strokeWidth="6" strokeLinecap="round" fill="none">
            <path d="M25 74L13 32M25 74V22M25 74L37 32" />
            <path d="M55 74L43 26M55 74V14M55 74L67 26" />
            <path d="M85 74L73 32M85 74V22M85 74L97 32" />
          </g>
          <g fill="#EF6C3A">
            <path d="M15 72h20l-3 20h-14z" />
            <path d="M45 72h20l-3 20h-14z" />
            <path d="M75 72h20l-3 20h-14z" />
          </g>
        </>
      ) : (
        <g>
          {[18, 55, 92].map((x) => (
            <g key={x} transform={`translate(${x - 20} 50)`}>
              <ellipse cx="11" cy="26" rx="10" ry="9" fill="#7CB342" />
              <ellipse cx="29" cy="26" rx="10" ry="9" fill="#7CB342" />
              <ellipse cx="20" cy="20" rx="13" ry="13" fill="#9CCC65" />
              <ellipse cx="20" cy="23" rx="7" ry="7" fill="#C5E1A5" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

/** A seed packet for a tree or a vegetable a visitor brought: the fruit or vegetable printed on it. */
export function GiftPacket({ tree, veg }: { tree?: TreeId; veg?: VegId }) {
  return (
    <svg aria-hidden="true" className="seed-packet" viewBox="0 0 92 112">
      <path d="M8 10 H84 L80 108 H12 Z" fill="#F3E3B3" stroke="#C98443" strokeWidth="3" strokeLinejoin="round" />
      <path d="M8 10 L16 2 L24 10 L32 2 L40 10 L48 2 L56 10 L64 2 L72 10 L80 2 L84 10" fill="none" stroke="#C98443" strokeWidth="3" strokeLinejoin="round" />
      <rect x="18" y="22" width="56" height="62" rx="12" fill="#FFFFFF" />
      <g transform="translate(46 54) scale(1.5)">
        {veg === 'carrot' ? (
          <g transform="translate(-20 -26)">
            <path d="M20 16 L12 2 M20 16 V0 M20 16 L28 2" stroke={LEAF} strokeWidth="4" strokeLinecap="round" />
            <path d="M10 14 H30 L22 50 H18 Z" fill="#EF6C3A" />
          </g>
        ) : veg === 'lettuce' ? (
          <g transform="translate(-20 -20)">
            <ellipse cx="11" cy="26" rx="10" ry="9" fill="#7CB342" />
            <ellipse cx="29" cy="26" rx="10" ry="9" fill="#7CB342" />
            <ellipse cx="20" cy="20" rx="13" ry="13" fill="#9CCC65" />
          </g>
        ) : tree === 'apple' ? (
          <HangingApple x={0} y={0} />
        ) : tree === 'cherry' ? (
          <HangingCherries x={0} y={0} />
        ) : (
          <HangingNut x={0} y={0} />
        )}
      </g>
    </svg>
  );
}

/** A bee resting on a flower (it sits still; a tap makes it hop once). */
export function SittingBee({ size = 30 }: { size?: number }) {
  return (
    <svg aria-hidden="true" className="garden-guest garden-guest--bee" width={size} height={Math.round(size * 0.86)} viewBox="0 0 30 26">
      <ellipse cx="12" cy="6" rx="6" ry="5" fill="#E3F1FC" stroke="#9FB7C7" strokeWidth="1" />
      <ellipse cx="19" cy="6" rx="6" ry="5" fill="#E3F1FC" stroke="#9FB7C7" strokeWidth="1" />
      <ellipse cx="15" cy="16" rx="11" ry="8" fill="#F7C948" />
      <path d="M11 9v14M17 9v14" stroke="#10233A" strokeWidth="3" />
      <circle cx="26" cy="15" r="4" fill="#10233A" />
    </svg>
  );
}

/** The butterfly resting on one flower, wings up. */
export function SittingButterfly({ size = 34 }: { size?: number }) {
  return (
    <svg aria-hidden="true" className="garden-guest garden-guest--butterfly" width={size} height={Math.round(size * 0.88)} viewBox="-60 -50 120 106">
      <ellipse cx="-24" cy="-14" rx="24" ry="28" fill="#F4A3C4" transform="rotate(-20 -24 -14)" />
      <ellipse cx="-20" cy="22" rx="16" ry="18" fill="#9FCDF3" />
      <ellipse cx="24" cy="-14" rx="24" ry="28" fill="#F4A3C4" transform="rotate(20 24 -14)" />
      <ellipse cx="20" cy="22" rx="16" ry="18" fill="#9FCDF3" />
      <rect x="-5" y="-30" width="10" height="64" rx="5" fill="#10233A" />
    </svg>
  );
}

/** The basket on the one basket pill in the top bar. */
export function BasketIcon({ size = 30 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={Math.round(size * 0.87)} viewBox="0 0 30 26">
      <circle cx="10" cy="9" r="5" fill="#D9432E" />
      <circle cx="17" cy="7" r="5" fill="#F0D75A" />
      <circle cx="22" cy="10" r="4" fill="#4E6DB4" />
      <path d="M2 11h26l-3 13H5z" fill="#C98443" />
      <path d="M7 15h16M8 19h14" stroke="#8A5A2E" strokeWidth="2" />
    </svg>
  );
}

// Each visitor is drawn after the species a child could meet in a Hungarian garden, in the flat style.

/** European hedgehog: brown spines with cream tips, pointed snout. */
function Hedgehog() {
  return (
    <g className="vis-part vis-hedgehog">
      <rect x="38" y="78" width="10" height="10" rx="4" fill="#4A3524" />
      <rect x="72" y="78" width="10" height="10" rx="4" fill="#4A3524" />
      <path d="M70 52 Q86 46 100 60 Q108 66 113 70 Q111 77 102 79 Q88 85 70 83 Z" fill="#C4A57E" />
      <circle cx="113" cy="70.5" r="4" fill="#1E1A18" />
      <circle cx="92" cy="61" r="3.2" fill="#1E1A18" />
      <circle cx="93" cy="60" r="1" fill="#FFFFFF" />
      <path d="M10 84 L6 74 L12 70 L5 60 L14 56 L9 46 L19 44 L16 34 L27 35 L28 25 L39 29 L42 19 L51 26 L57 16 L63 26 L71 20 L74 30 L82 28 L83 38 L91 40 L87 48 L95 52 L85 55 L80 64 L74 84 Z" fill="#5B4332" />
      <path d="M12 70l-6-2M14 56l-7-4M19 44l-6-6M27 35l-3-8M39 29l-1-8M51 26l3-8M63 26l5-7M74 30l6-5M83 38l7-2M87 48l7 2" stroke="#E2CDA8" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M24 50l-6-6M34 42l-3-8M48 38l0-8M61 40l4-7M71 46l7-4M28 64l-8-3M42 56l-4-7M56 54l3-7M66 62l7-3M40 72l-6-2M54 68l2-7" stroke="#8C6D50" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="80" cy="53" rx="4" ry="3.5" fill="#8F7356" />
    </g>
  );
}

/** Seven-spot ladybird, seen from above, head up: seven spots, white patches on the black head shield. */
function Ladybug() {
  return (
    <g className="vis-part vis-ladybug">
      <path className="vis-part vis-legs" d="M34 44l-9-5M31 58l-10 0M34 72l-8 7M86 44l9-5M89 58l10 0M86 72l8 7" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round" />
      <path d="M56 19l-5-7M64 19l5-7" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="60" cy="22" rx="8" ry="6" fill="#1A1A1A" />
      <ellipse cx="60" cy="59" rx="29" ry="30" fill="#D7261E" />
      <path d="M60 32 V89" stroke="#1A1A1A" strokeWidth="1.6" />
      <g fill="#1A1A1A">
        <circle cx="60" cy="36" r="6" />
        <circle cx="45" cy="46" r="6" />
        <circle cx="39" cy="62" r="7" />
        <circle cx="48" cy="77" r="5.5" />
        <circle cx="75" cy="46" r="6" />
        <circle cx="81" cy="62" r="7" />
        <circle cx="72" cy="77" r="5.5" />
      </g>
      <path d="M42 32 C50 26 70 26 78 32 C76 38 44 38 42 32 Z" fill="#1A1A1A" />
      <ellipse cx="49" cy="32" rx="4.5" ry="2.8" fill="#FFFFFF" />
      <ellipse cx="71" cy="32" rx="4.5" ry="2.8" fill="#FFFFFF" />
      <ellipse cx="47" cy="44" rx="5" ry="2.5" fill="#FFFFFF" opacity="0.3" transform="rotate(-30 47 44)" />
    </g>
  );
}

/** Peacock butterfly: rust-red wings with dark edges and an eyespot on each wing. */
function Butterfly() {
  return (
    <g className="vis-part vis-butterfly">
      <g className="vis-part vis-wing vis-wing--l">
        <path d="M58 30 C40 10 14 8 8 20 C4 30 10 44 18 50 C30 54 46 52 58 48 Z" fill="#B0322A" stroke="#3D2E2A" strokeWidth="3" strokeLinejoin="round" />
        <path d="M58 50 C44 52 26 56 20 70 C18 82 30 90 42 86 C52 82 56 70 58 60 Z" fill="#A82E28" stroke="#3D2E2A" strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="22" cy="24" rx="9" ry="7" fill="#E9C25A" />
        <ellipse cx="22" cy="24" rx="6" ry="4.5" fill="#2D2A3A" />
        <circle cx="19.5" cy="23" r="1.8" fill="#7DB3E8" />
        <circle cx="24.5" cy="25.5" r="1.4" fill="#7DB3E8" />
        <path d="M32 15 l8 2" stroke="#E8D8B0" strokeWidth="3" strokeLinecap="round" />
        <circle cx="37" cy="74" r="9" fill="#8D8D96" />
        <circle cx="37" cy="74" r="7" fill="#1E1B22" />
        <circle cx="34.5" cy="72" r="2" fill="#7DB3E8" />
        <circle cx="39.5" cy="76.5" r="1.6" fill="#7DB3E8" />
      </g>
      <g className="vis-part vis-wing vis-wing--r">
        <path d="M62 30 C80 10 106 8 112 20 C116 30 110 44 102 50 C90 54 74 52 62 48 Z" fill="#B0322A" stroke="#3D2E2A" strokeWidth="3" strokeLinejoin="round" />
        <path d="M62 50 C76 52 94 56 100 70 C102 82 90 90 78 86 C68 82 64 70 62 60 Z" fill="#A82E28" stroke="#3D2E2A" strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="98" cy="24" rx="9" ry="7" fill="#E9C25A" />
        <ellipse cx="98" cy="24" rx="6" ry="4.5" fill="#2D2A3A" />
        <circle cx="100.5" cy="23" r="1.8" fill="#7DB3E8" />
        <circle cx="95.5" cy="25.5" r="1.4" fill="#7DB3E8" />
        <path d="M88 15 l-8 2" stroke="#E8D8B0" strokeWidth="3" strokeLinecap="round" />
        <circle cx="83" cy="74" r="9" fill="#8D8D96" />
        <circle cx="83" cy="74" r="7" fill="#1E1B22" />
        <circle cx="85.5" cy="72" r="2" fill="#7DB3E8" />
        <circle cx="80.5" cy="76.5" r="1.6" fill="#7DB3E8" />
      </g>
      <ellipse cx="60" cy="54" rx="3.5" ry="22" fill="#2B211E" />
      <circle cx="60" cy="30" r="4.5" fill="#2B211E" />
      <path d="M58 27 Q52 14 48 10 M62 27 Q68 14 72 10" stroke="#2B211E" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <circle cx="48" cy="10" r="2" fill="#2B211E" />
      <circle cx="72" cy="10" r="2" fill="#2B211E" />
    </g>
  );
}

/** Male blackbird: all black, orange-yellow beak, yellow ring round a dark eye. */
function Blackbird() {
  return (
    <g className="vis-part vis-blackbird">
      <path d="M54 75 L52 90 M66 75 L68 90 M47 90 h10 M63 90 h10" stroke="#4A3A30" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M36 60 L4 78 L9 85 L42 70 Z" fill="#1C1C1F" />
      <path d="M30 58 C34 42 52 36 70 38 C80 40 86 46 88 52 C88 64 76 74 60 76 C46 76 34 70 30 58 Z" fill="#1C1C1F" />
      <ellipse cx="78" cy="43" rx="12" ry="12" fill="#1C1C1F" />
      <path d="M40 52 C52 44 70 46 76 54 C66 64 50 66 38 62 Z" fill="#2A2B30" />
      <path d="M46 56 C54 54 62 55 68 58 M44 60 C52 59 60 60 64 62" stroke="#3E4047" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <g className="vis-part vis-head">
        <circle cx="84" cy="34" r="13" fill="#1C1C1F" />
        <path d="M95 30 L111 35 L95 39 Z" fill="#F2A516" />
        <circle cx="88" cy="31" r="4.2" fill="#F2C230" />
        <circle cx="88" cy="31" r="2.6" fill="#120E0C" />
        <circle cx="88.8" cy="30.2" r="0.8" fill="#FFFFFF" />
      </g>
    </g>
  );
}

/** European tree frog: bright green, dark side stripe, golden eye, round toe pads. */
function Frog() {
  return (
    <g>
      <path d="M24 74 C20 56 34 40 56 38 C72 36 86 40 96 48 C104 54 106 62 100 66 C92 72 76 76 60 78 C44 80 28 80 24 74 Z" fill="#4CAF3A" />
      <path d="M40 76 C54 72 76 70 99 64 C96 71 84 76 60 79 C50 80 44 79 40 76 Z" fill="#EFE8C8" />
      <path d="M104 55 L88 51 L72 53 C58 55 44 58 33 66" stroke="#5A3E2A" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M88 54.5 L72 56.5 C58 58.5 46 61 36 68" stroke="#F4F1E6" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M30 72 C26 62 38 56 50 62 C56 66 52 76 44 78 Z" fill="#45A034" />
      <path d="M40 79 l-8 6 M44 80 l-2 8 M48 79 l6 7 M80 68 L84 82 M84 82 l-6 5 M84 82 l0 7 M84 82 l6 5" stroke="#45A034" strokeWidth="2.6" strokeLinecap="round" />
      <g fill="#5CC048">
        <circle cx="31" cy="86" r="2.3" />
        <circle cx="42" cy="89" r="2.3" />
        <circle cx="55" cy="87" r="2.3" />
        <circle cx="77" cy="88" r="2.3" />
        <circle cx="84" cy="90" r="2.3" />
        <circle cx="91" cy="88" r="2.3" />
      </g>
      <circle cx="82" cy="42" r="9" fill="#4CAF3A" />
      <circle cx="82" cy="41" r="6.5" fill="#C9A23A" />
      <ellipse cx="82" cy="41" rx="4" ry="1.8" fill="#111111" />
      <circle cx="84" cy="39" r="1.1" fill="#FFFFFF" />
      <circle cx="100" cy="48" r="1" fill="#2E7A26" />
      <path d="M101 59 Q90 61 82 57" stroke="#2E7A26" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Red squirrel: russet with a white belly, ear tufts, bushy tail held up behind. */
function Squirrel() {
  return (
    <g>
      <path d="M44 86 C14 86 4 58 12 38 C18 22 36 12 48 18 C57 22 57 34 48 36 C40 38 34 46 36 58 C38 68 46 74 50 82 Z" fill="#B9541F" />
      <path d="M18 62 C14 48 18 32 30 24 M24 72 C20 58 24 42 36 34" stroke="#D07A3E" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M44 86 C40 70 44 56 56 50 C66 46 74 52 76 62 C78 74 74 84 66 88 Z" fill="#C25E24" />
      <path d="M62 54 C70 56 74 66 72 76 C70 84 64 86 60 84 C60 74 58 62 62 54 Z" fill="#F3E9DA" />
      <ellipse cx="58" cy="88" rx="10" ry="3.5" fill="#A2481B" />
      <ellipse cx="72" cy="88" rx="8" ry="3.5" fill="#A2481B" />
      <path d="M70 31 L67 12 L72 18 L72 10 L77 21 L78 31 Z" fill="#8E3D16" />
      <path d="M64 42 C64 30 74 26 82 30 C88 32 92 38 94 44 C94 48 90 50 84 50 C74 52 64 50 64 42 Z" fill="#C25E24" />
      <path d="M78 50 C84 52 90 50 93 47 C88 55 80 56 74 52 Z" fill="#F3E9DA" />
      <circle cx="82" cy="38" r="4.2" fill="#E8C9A8" />
      <circle cx="82" cy="38" r="3" fill="#120E0C" />
      <circle cx="83" cy="37" r="0.9" fill="#FFFFFF" />
      <circle cx="94" cy="44" r="1.6" fill="#3A2418" />
      <ellipse cx="86" cy="62" rx="6" ry="5" fill="#A0702F" />
      <path d="M80 59 C82 55 90 55 92 59 Z" fill="#6E4A1E" />
      <path d="M70 56 Q78 60 82 61" stroke="#C25E24" strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Roman snail: one spiral shell, two long eye stalks and two short feelers. */
function Snail() {
  return (
    <g>
      <path d="M8 86 C10 80 20 78 34 78 L84 78 C92 74 96 64 98 56 C100 50 106 50 108 56 C110 66 106 80 96 86 Z" fill="#BFAF95" />
      <path d="M30 82 l4 -2 M44 82 l4 -2 M58 82 l4 -2 M72 82 l4 -2 M100 62 l4 1 M98 70 l5 0" stroke="#A6957A" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M100 54 L95 28 M105 54 L111 30" stroke="#BFAF95" strokeWidth="4" strokeLinecap="round" />
      <circle cx="95" cy="27" r="2.6" fill="#3C3226" />
      <circle cx="111" cy="29" r="2.6" fill="#3C3226" />
      <path d="M106 64 L114 61 M106 68 L114 68" stroke="#BFAF95" strokeWidth="3" strokeLinecap="round" />
      <circle cx="52" cy="50" r="28" fill="#C9A070" stroke="#8A6440" strokeWidth="2" />
      <path d="M52 50 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0 a12 12 0 0 1 -24 0 a15 15 0 0 1 30 0 a18 18 0 0 1 -36 0 a21 21 0 0 1 42 0 a24 24 0 0 1 -48 0" stroke="#8A6440" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M36 32 a22 22 0 0 1 18 -8" stroke="#FFFFFF" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.35" />
    </g>
  );
}

/** Honeybee: amber and brown bands, furry thorax, four clear wings, pollen on the hind leg. */
function Bee() {
  return (
    <g>
      <path d="M70 64 L66 80 L62 84 M78 64 L80 80 M84 62 L92 76" stroke="#2A2420" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="66" cy="77" rx="4" ry="5" fill="#E8892B" />
      <ellipse cx="44" cy="58" rx="26" ry="16" fill="#D9A441" />
      <path d="M22 49.5 Q17 52 18 58 Q17 64 22 66.5 Z M27 45.9 L33 43.5 L33 72.5 L27 70.1 Z M39 42.3 L45 42 L45 74 L39 73.7 Z M51 42.6 L56 43.8 L56 72.2 L51 73.4 Z" fill="#3B2A1C" />
      <circle cx="76" cy="54" r="14" fill="#9C7440" />
      <path d="M68 44l-2-3M74 41l0-4M81 42l2-3M86 48l3-2M70 62l-2 3M82 64l2 3" stroke="#C9A266" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="96" cy="57" rx="10" ry="11" fill="#2A2420" />
      <ellipse cx="98" cy="53" rx="5" ry="7" fill="#4A3C34" />
      <circle cx="99" cy="50" r="1.3" fill="#FFFFFF" />
      <path d="M100 47 L104 37 L112 33" stroke="#2A2420" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M74 42 C68 18 46 10 38 16 C34 22 50 34 72 44 Z" fill="#DDEBF5" opacity="0.75" stroke="#8BA3B5" strokeWidth="1" />
      <path d="M70 44 C58 32 44 30 42 36 C44 42 58 46 70 46 Z" fill="#DDEBF5" opacity="0.75" stroke="#8BA3B5" strokeWidth="1" />
      <path d="M60 22 C52 22 46 22 42 20" stroke="#8BA3B5" strokeWidth="0.8" fill="none" />
    </g>
  );
}

/** Wild rabbit: grey-brown, white tail, dark-tipped ears, eye on the side of the head. */
function Rabbit() {
  return (
    <g>
      <path d="M78 36 C78 18 84 6 90 8 C93 14 89 26 85 38 Z" fill="#8C735A" />
      <circle cx="18" cy="70" r="6.5" fill="#F2EEE6" />
      <path d="M20 80 C16 60 30 46 50 46 C66 46 76 56 78 68 C80 80 72 88 60 88 L30 88 C24 88 20 86 20 80 Z" fill="#9A8268" />
      <path d="M60 60 C70 64 74 76 70 86 C66 80 62 70 60 60 Z" fill="#C8B59D" />
      <ellipse cx="36" cy="74" rx="16" ry="13" fill="#8C735A" />
      <ellipse cx="40" cy="89" rx="16" ry="3.5" fill="#7E6650" />
      <path d="M68 72 L74 87" stroke="#9A8268" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="76" cy="88" rx="6" ry="2.5" fill="#B9A288" />
      <ellipse cx="82" cy="46" rx="16" ry="12.5" transform="rotate(12 82 46)" fill="#9A8268" />
      <path d="M72 37 C66 19 70 4 76 4 C80 8 80 22 78 37 Z" fill="#9A8268" />
      <path d="M74 30 C71 18 73 9 76 8 C78 12 78 22 77 30 Z" fill="#D7B9A6" />
      <path d="M71.5 9 C72 5 74 3.5 76 4 C78 5 79 7 79 10 C77 8 74 8 71.5 9 Z" fill="#3E3128" />
      <circle cx="86" cy="42" r="5.2" fill="#E5D7C3" />
      <circle cx="86" cy="42" r="4" fill="#1D1612" />
      <circle cx="87.2" cy="40.8" r="1.1" fill="#FFFFFF" />
      <circle cx="97" cy="50" r="1.8" fill="#C99386" />
      <path d="M95 53 l9 1 M95 54 l8 4" stroke="#D9CDBD" strokeWidth="0.8" strokeLinecap="round" />
    </g>
  );
}

/** European mole: velvet black, no ears, long pink snout, big pink digging paws. */
function Mole() {
  return (
    <g>
      <path d="M2 94 Q20 60 60 58 Q100 60 118 94 Z" fill="#7A5537" />
      <g fill="#6A4830">
        <circle cx="24" cy="80" r="4" />
        <circle cx="96" cy="78" r="3.5" />
        <circle cx="84" cy="88" r="3" />
        <circle cx="34" cy="90" r="3" />
      </g>
      <ellipse cx="60" cy="56" rx="30" ry="25" fill="#2E2C30" />
      <path d="M42 40 C50 34 64 33 74 38" stroke="#4A474F" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M53 62 C55 74 58 82 60 85 C62 82 65 74 67 62 Z" fill="#E59AA6" />
      <ellipse cx="60" cy="85" rx="4.5" ry="2.8" fill="#D07888" />
      <circle cx="58.5" cy="85" r="0.9" fill="#7A3A46" />
      <circle cx="61.5" cy="85" r="0.9" fill="#7A3A46" />
      <path d="M54 68 l-8 -1 M54 71 l-7 2 M66 68 l8 -1 M66 71 l7 2" stroke="#8D8892" strokeWidth="0.9" strokeLinecap="round" />
      <circle cx="49" cy="54" r="2.2" fill="#45424A" />
      <circle cx="49" cy="54" r="1.2" fill="#0E0D10" />
      <circle cx="71" cy="54" r="2.2" fill="#45424A" />
      <circle cx="71" cy="54" r="1.2" fill="#0E0D10" />
      <path d="M36 64 C24 60 12 64 9 72 C13 80 26 82 37 76 Z" fill="#F0AEB8" />
      <path d="M84 64 C96 60 108 64 111 72 C107 80 94 82 83 76 Z" fill="#F0AEB8" />
      <path d="M9 72 l-5 1 M10 76 l-5 3 M14 79 l-3 5 M20 81 l-1 5 M111 72 l5 1 M110 76 l5 3 M106 79 l3 5 M100 81 l1 5" stroke="#F4EEE4" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

/** Sand lizard, seen from above: green sides, brown back with white-centred spots, five-toed legs. */
function Lizard() {
  return (
    <g>
      <g stroke="#5E8F30" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M88 41 L92 33 L97 31" />
        <path d="M88 51 L92 59 L97 61" />
        <path d="M58 44 L52 36 L46 34" />
        <path d="M58 53 L52 61 L46 63" />
      </g>
      <path d="M97 31 l4 -3 M97 31 l5 0 M97 31 l3 3 M97 61 l4 3 M97 61 l5 0 M97 61 l3 -3 M46 34 l-4 -3 M46 34 l-5 0 M46 34 l-3 3 M46 63 l-4 3 M46 63 l-5 0 M46 63 l-3 -3" stroke="#5E8F30" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M100 40 C108 41 112 44 112 47 C112 50 108 53 100 53 C84 55 70 56 58 55 C46 55 34 61 24 68 C16 74 8 76 3 75 C10 72 18 66 26 59 C36 50 48 43 60 41 C72 39 86 39 100 40 Z" fill="#6DAA3A" />
      <path d="M100 46.5 C84 46 70 46 58 48 C46 50 34 57 22 66" stroke="#8A6A45" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M22 66 C16 70 10 73 5 74.5" stroke="#8A6A45" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <g fill="#3A2A1C">
        <circle cx="88" cy="46" r="2.4" />
        <circle cx="76" cy="46" r="2.4" />
        <circle cx="64" cy="47.3" r="2.4" />
        <circle cx="52" cy="50.3" r="2.4" />
        <circle cx="41" cy="55.5" r="2.2" />
      </g>
      <g fill="#F4F1E6">
        <circle cx="88" cy="46" r="0.9" />
        <circle cx="76" cy="46" r="0.9" />
        <circle cx="64" cy="47.3" r="0.9" />
        <circle cx="52" cy="50.3" r="0.9" />
        <circle cx="41" cy="55.5" r="0.8" />
      </g>
      <ellipse cx="106" cy="46.5" rx="10" ry="6.8" fill="#7A6040" />
      <circle cx="108" cy="42.3" r="1.7" fill="#14100C" />
      <circle cx="108" cy="50.7" r="1.7" fill="#14100C" />
    </g>
  );
}

/** Tawny owl: round head with no ear tufts, dark eyes in a pale face disc, streaked breast. */
function Owl() {
  return (
    <g>
      <path d="M4 91 L116 87" stroke="#6B4A2E" strokeWidth="6" strokeLinecap="round" />
      <path d="M28 86 C22 64 26 44 40 34 C50 28 70 28 80 34 C94 44 98 64 92 86 Z" fill="#8B5E3C" />
      <path d="M30 80 C26 64 30 50 38 44 C40 58 40 72 36 84 Z M90 80 C94 64 90 50 82 44 C80 58 80 72 84 84 Z" fill="#74492C" />
      <g fill="#E8D2B4">
        <circle cx="34" cy="58" r="1.4" />
        <circle cx="35" cy="68" r="1.4" />
        <circle cx="86" cy="58" r="1.4" />
        <circle cx="85" cy="68" r="1.4" />
      </g>
      <ellipse cx="60" cy="70" rx="19" ry="15" fill="#B48A60" />
      <path d="M52 62v5M60 64v5M68 62v5M48 72v5M56 74v5M64 74v5M72 72v5" stroke="#5E3B22" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="60" cy="38" r="24" fill="#8B5E3C" />
      <path d="M50 18l3 2M60 15v3M70 18l-3 2M42 24l3 1M78 24l-3 1" stroke="#5E3B22" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M60 30 C52 22 36 26 36 40 C36 52 48 56 60 52 C72 56 84 52 84 40 C84 26 68 22 60 30 Z" fill="#C9A27A" stroke="#5E3B22" strokeWidth="2" />
      <path d="M51 32 Q60 37 69 32" stroke="#EADBC2" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="50" cy="41" r="6" fill="#1B1310" />
      <circle cx="70" cy="41" r="6" fill="#1B1310" />
      <circle cx="51.6" cy="39.4" r="1.6" fill="#FFFFFF" />
      <circle cx="71.6" cy="39.4" r="1.6" fill="#FFFFFF" />
      <path d="M57 45 L60 52 L63 45 Z" fill="#E2C36A" />
      <g fill="#C9A27A">
        <ellipse cx="52" cy="87" rx="5" ry="3" />
        <ellipse cx="68" cy="87" rx="5" ry="3" />
      </g>
      <path d="M48 89 l-1 2 M52 90 v2 M56 89 l1 2 M64 89 l-1 2 M68 90 v2 M72 89 l1 2" stroke="#2A1E16" strokeWidth="1.4" strokeLinecap="round" />
    </g>
  );
}

const VISITOR_ART: Record<VisitorId, () => ReactElement> = {
  hedgehog: Hedgehog,
  ladybug: Ladybug,
  butterfly: Butterfly,
  blackbird: Blackbird,
  frog: Frog,
  squirrel: Squirrel,
  snail: Snail,
  bee: Bee,
  rabbit: Rabbit,
  mole: Mole,
  lizard: Lizard,
  owl: Owl
};

/** A Kiskert visitor, drawn in a 120 × 100 box. */
export function VisitorArt({ id, width = 120 }: { id: VisitorId; width?: number }) {
  const Art = VISITOR_ART[id];
  return (
    <svg aria-hidden="true" className={`visitor-art visitor-art--${id}`} width={width} height={Math.round((width * 100) / 120)} viewBox="0 0 120 100">
      <Art />
    </svg>
  );
}

function Jar({ fill, fruit }: { fill: string; fruit: 'pear' | 'berry' }) {
  return (
    <g>
      <rect x="14" y="12" width="44" height="12" rx="4" fill="#E0533A" />
      <path d="M14 18h44" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="4 4" />
      <path d="M18 24h36v34a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8z" fill="#EAF6FB" stroke="#9FCDF3" strokeWidth="3" />
      <path d="M21 34h30v24a5 5 0 0 1-5 5H26a5 5 0 0 1-5-5z" fill={fill} />
      {fruit === 'pear' ? (
        <path d="M36 38c-3 0-4 3-4 5-3 2-5 5-5 8a9 8 0 0 0 18 0c0-3-2-6-5-8 0-2-1-5-4-5z" fill="#FFE08A" stroke="#B07A10" strokeWidth="1.5" />
      ) : (
        <g fill="#7FB6EE">
          <circle cx="30" cy="44" r="4" />
          <circle cx="42" cy="46" r="4" />
          <circle cx="36" cy="54" r="4" />
        </g>
      )}
      <path d="M24 28v8" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
    </g>
  );
}

/** A treat from the Kiskert's pantry, drawn in a 72 × 72 box. */
export function TreatArt({ id, size = 72 }: { id: TreatId; size?: number }) {
  return (
    <svg aria-hidden="true" className="treat-art" width={size} height={size} viewBox="0 0 72 72">
      {id === 'jam' && <Jar fill="#2E5FA8" fruit="berry" />}
      {id === 'compote' && <Jar fill="#F5CF55" fruit="pear" />}
      {id === 'pie' && (
        <g>
          <ellipse cx="36" cy="50" rx="30" ry="12" fill="#B9773D" />
          <path d="M6 46c0-12 14-20 30-20s30 8 30 20c0 6-14 10-30 10S6 52 6 46z" fill="#E8A95C" />
          <path d="M14 42h44M18 36h36M24 30h24M24 30l-6 16M36 28v18M48 30l6 16" stroke="#C98443" strokeWidth="3" strokeLinecap="round" />
          <circle cx="30" cy="39" r="3" fill="#2E5FA8" />
          <circle cx="44" cy="35" r="3" fill="#2E5FA8" />
          <circle cx="40" cy="43" r="3" fill="#FFC93C" />
        </g>
      )}
      {id === 'loaf' && (
        <g>
          <path d="M8 50c0-16 12-26 28-26s28 10 28 26c0 6-4 8-8 8H16c-4 0-8-2-8-8z" fill="#C98443" />
          <path d="M18 34c4 6 4 14 0 22M30 28c4 8 4 20 0 28M42 28c4 8 4 20 0 28M54 34c4 6 4 14 0 22" stroke="#A86A2E" strokeWidth="3" fill="none" strokeLinecap="round" />
          <g fill="#F3D2A8">
            <ellipse cx="24" cy="38" rx="2" ry="3" />
            <ellipse cx="36" cy="34" rx="2" ry="3" />
            <ellipse cx="48" cy="38" rx="2" ry="3" />
            <ellipse cx="30" cy="46" rx="2" ry="3" />
            <ellipse cx="42" cy="46" rx="2" ry="3" />
          </g>
        </g>
      )}
    </svg>
  );
}

// ---------- decorations the visitors leave ----------
// Each stands on the bottom edge of an 80 × 80 box, small and plain, so a corner of three reads at a glance.

const WOOD = '#B0763F';
const WOOD_DARK = '#7E5128';
const STONE = '#B8C2CC';
const WATER = '#7FB6EE';

/** The pinecone's scales: rows of small diamonds inside its oval, every other row shifted half a scale. */
const PINECONE_SCALES: [number, number][] = Array.from({ length: 9 }, (_, r) => {
  const y = 26 + r * 5.2;
  const t = (y - 44) / 22;
  const half = 14 * Math.sqrt(Math.max(0, 1 - t * t));
  const row: [number, number][] = [];
  for (let x = 40 - half + 3 + (r % 2 ? 0 : 3.5); x <= 40 + half - 3; x += 7) row.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  return row;
}).flat();

const DECOR: Record<DecorId, () => ReactElement> = {
  mushroom: () => (
    <g>
      <path d="M32 78V56h16v22z" fill="#F3E6D0" />
      <path d="M14 58c0-16 12-28 26-28s26 12 26 28z" fill="#E0533A" />
      <circle cx="30" cy="44" r="4" fill="#FFFFFF" />
      <circle cx="48" cy="40" r="5" fill="#FFFFFF" />
      <circle cx="56" cy="52" r="3" fill="#FFFFFF" />
    </g>
  ),
  leaves: () => (
    <g>
      <ellipse cx="40" cy="70" rx="34" ry="12" fill="#C8642A" />
      <ellipse cx="26" cy="60" rx="14" ry="7" fill="#D9741A" transform="rotate(-20 26 60)" />
      <ellipse cx="52" cy="58" rx="14" ry="7" fill="#F2B33D" transform="rotate(18 52 58)" />
      <ellipse cx="40" cy="50" rx="13" ry="6" fill="#E0533A" transform="rotate(-6 40 50)" />
      <path d="M30 50h20M16 62l20-4M44 62l18-6" stroke="#8A4A1A" strokeWidth="2" strokeLinecap="round" />
    </g>
  ),
  // A wooden hedgehog house with a sloping roof and a low arched door, heaped with autumn leaves.
  'hedgehog-house': () => (
    <g>
      <rect x="0" y="72" width="80" height="8" fill="#7FB35E" />
      <rect x="12" y="36" width="56" height="38" fill="#B07A48" />
      <path d="M12 46 H68 M12 56 H68 M12 66 H68" stroke="#8A5A33" strokeWidth="1.4" />
      <path d="M18 74 V62 A7 7 0 0 1 32 62 V74 Z" fill="#3A2418" />
      <path d="M6 38 L74 28 V34 L6 44 Z" fill="#5A4A42" />
      <g><ellipse cx="22" cy="34" rx="7" ry="3.4" fill="#D9741A" transform="rotate(-15 22 34)" /><ellipse cx="36" cy="31" rx="6" ry="3" fill="#C8553D" transform="rotate(10 36 31)" /><ellipse cx="50" cy="30" rx="7" ry="3.2" fill="#E0A63A" transform="rotate(-8 50 30)" /><ellipse cx="62" cy="27" rx="5.5" ry="2.8" fill="#A0673F" transform="rotate(18 62 27)" /></g>
      <g><ellipse cx="66" cy="70" rx="7" ry="3.4" fill="#D9741A" transform="rotate(12 66 70)" /><ellipse cx="72" cy="66" rx="5" ry="2.6" fill="#E0A63A" transform="rotate(-20 72 66)" /><ellipse cx="8" cy="70" rx="6" ry="3" fill="#C8553D" transform="rotate(-12 8 70)" /></g>
    </g>
  ),
  'spotted-stone': () => (
    <g>
      <ellipse cx="40" cy="62" rx="30" ry="18" fill="#E0533A" />
      <path d="M40 44v36" stroke="#10233A" strokeWidth="3" />
      <circle cx="26" cy="58" r="5" fill="#10233A" />
      <circle cx="54" cy="58" r="5" fill="#10233A" />
      <circle cx="30" cy="70" r="4" fill="#10233A" />
      <circle cx="50" cy="70" r="4" fill="#10233A" />
    </g>
  ),
  fence: () => (
    <g fill="#FFFFFF" stroke="#8A9AA8" strokeWidth="2">
      <rect x="4" y="50" width="72" height="7" rx="2" />
      <rect x="4" y="64" width="72" height="7" rx="2" />
      <path d="M10 78V40l6-8 6 8v38zM34 78V36l6-8 6 8v42zM58 78V40l6-8 6 8v38z" />
    </g>
  ),
  daisies: () => (
    <g>
      {[14, 40, 66].map((x, k) => (
        <g key={x} transform={`translate(${x} ${k === 1 ? 34 : 46})`}>
          <path d={`M0 6V${k === 1 ? 44 : 32}`} stroke={LEAF} strokeWidth="4" strokeLinecap="round" />
          <g fill="#FFFFFF" stroke="#D5DADF" strokeWidth="1">
            <ellipse cx="0" cy="-8" rx="4" ry="7" />
            <ellipse cx="0" cy="8" rx="4" ry="7" />
            <ellipse cx="-8" cy="0" rx="7" ry="4" />
            <ellipse cx="8" cy="0" rx="7" ry="4" />
          </g>
          <circle r="5" fill="#FFC93C" />
        </g>
      ))}
    </g>
  ),
  lavender: () => (
    <g>
      {[22, 40, 58].map((x, k) => {
        const top = k === 1 ? 24 : 34;
        return (
          <g key={x}>
            <path d={`M40 78Q${x} 60 ${x} ${top}`} stroke={LEAF} strokeWidth="3" fill="none" />
            {[0, 1, 2, 3].map((d) => (
              <ellipse key={d} cx={x} cy={top + d * 7} rx="4.5" ry="4" fill={d % 2 ? '#7A4FB5' : '#9B76D1'} />
            ))}
          </g>
        );
      })}
    </g>
  ),
  sunflower: () => (
    <g>
      <path d="M40 78V36" stroke={LEAF} strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="30" cy="60" rx="10" ry="5" fill={LEAF_LIGHT} transform="rotate(-30 30 60)" />
      <ellipse cx="50" cy="66" rx="10" ry="5" fill={LEAF_LIGHT} transform="rotate(30 50 66)" />
      <g fill="#FFC93C">
        {Array.from({ length: 10 }, (_, k) => (
          <ellipse key={k} cx="40" cy="12" rx="5" ry="9" transform={`rotate(${k * 36} 40 26)`} />
        ))}
      </g>
      <circle cx="40" cy="26" r="9" fill="#8A5A3B" />
    </g>
  ),
  arch: () => (
    <g>
      <path d="M12 78V40a28 28 0 0 1 56 0v38" fill="none" stroke={LEAF} strokeWidth="7" />
      <g fill="#F4A3C4">
        <circle cx="12" cy="52" r="5" />
        <circle cx="16" cy="28" r="5" />
        <circle cx="30" cy="15" r="5" />
        <circle cx="50" cy="15" r="5" />
        <circle cx="64" cy="28" r="5" />
        <circle cx="68" cy="52" r="5" />
      </g>
      <g fill="#FFC93C">
        <circle cx="12" cy="66" r="4" />
        <circle cx="40" cy="12" r="4" />
        <circle cx="68" cy="66" r="4" />
      </g>
    </g>
  ),
  feeder: () => (
    <g>
      <path d="M38 78V54h4v24z" fill={WOOD_DARK} />
      <path d="M18 44h44l-4 10H22z" fill={WOOD} />
      <path d="M22 30v14M58 30v14" stroke={WOOD_DARK} strokeWidth="3" />
      <path d="M14 30l26-14 26 14z" fill="#E0533A" />
      <g fill="#F3D2A8">
        <ellipse cx="32" cy="42" rx="2" ry="3" />
        <ellipse cx="40" cy="40" rx="2" ry="3" />
        <ellipse cx="48" cy="42" rx="2" ry="3" />
      </g>
    </g>
  ),
  birdbath: () => (
    <g>
      <path d="M32 78l4-30h8l4 30z" fill={STONE} />
      <path d="M10 44c0 8 14 12 30 12s30-4 30-12z" fill={STONE} />
      <ellipse cx="40" cy="44" rx="30" ry="6" fill={WATER} />
      <path d="M28 44h10" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  ),
  birdhouse: () => (
    <g>
      <path d="M38 78V54h4v24z" fill={WOOD_DARK} />
      <path d="M22 54V30l18-14 18 14v24z" fill="#F2B33D" />
      <path d="M16 32l24-20 24 20" fill="none" stroke="#E0533A" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="40" cy="36" r="7" fill="#4A2F18" />
      <path d="M40 48v4" stroke={WOOD_DARK} strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  reeds: () => (
    <g>
      <path d="M24 78V30M40 78V20M56 78V34" stroke="#6E8F3A" strokeWidth="4" strokeLinecap="round" />
      <rect x="20" y="28" width="8" height="18" rx="4" fill="#8A5A3B" />
      <rect x="36" y="18" width="8" height="20" rx="4" fill="#8A5A3B" />
      <rect x="52" y="32" width="8" height="16" rx="4" fill="#8A5A3B" />
      <path d="M32 78Q30 56 18 48M48 78Q52 60 66 54" stroke={LEAF_LIGHT} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </g>
  ),
  'stepping-stones': () => (
    <g fill={STONE} stroke="#8A9AA8" strokeWidth="2">
      <ellipse cx="16" cy="72" rx="13" ry="6" />
      <ellipse cx="40" cy="62" rx="12" ry="5.5" />
      <ellipse cx="64" cy="72" rx="13" ry="6" />
    </g>
  ),
  pond: () => (
    <g>
      <ellipse cx="40" cy="66" rx="38" ry="13" fill={STONE} />
      <ellipse cx="40" cy="65" rx="33" ry="10" fill={WATER} />
      <path d="M44 63a9 5 0 1 0 2-5l-6 4z" fill={LEAF_LIGHT} />
      <circle cx="22" cy="64" r="4" fill="#F4A3C4" />
      <path d="M26 70h10" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  ),
  // A Scots pine cone: woody scales in tight rows, each ending in a small diamond tip.
  pinecone: () => (
    <g>
      <path d="M40 22V14" stroke="#5A3A22" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="40" cy="44" rx="15" ry="23" fill="#6E4428" />
      {PINECONE_SCALES.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <path d={`M${x} ${y - 3} l3.4 3 -3.4 3.4 -3.4 -3.4 Z`} fill="#A86E3E" />
          <path d={`M${x - 1.6} ${y + 0.6} l1.6 1.4 1.6 -1.4`} stroke="#E0B07A" strokeWidth="0.9" fill="none" strokeLinecap="round" />
        </g>
      ))}
    </g>
  ),
  stump: () => (
    <g>
      <path d="M14 78l4-34h44l4 34z" fill={WOOD} />
      <path d="M26 78V52M42 78V50M56 78V54" stroke={WOOD_DARK} strokeWidth="2.5" />
      <ellipse cx="40" cy="44" rx="22" ry="7" fill="#E9C08A" />
      <ellipse cx="40" cy="44" rx="12" ry="3.5" fill="none" stroke={WOOD} strokeWidth="2" />
    </g>
  ),
  swing: () => (
    <g>
      <path d="M10 78L18 10M70 78L62 10M14 12h52" stroke={WOOD_DARK} strokeWidth="5" strokeLinecap="round" />
      <path d="M30 12v44M50 12v44" stroke="#8A9AA8" strokeWidth="2.5" />
      <rect x="24" y="54" width="32" height="7" rx="3" fill="#E0533A" />
    </g>
  ),
  'apple-basket': () => (
    <g>
      <circle cx="28" cy="46" r="10" fill="#D9432E" />
      <circle cx="46" cy="42" r="10" fill="#E0533A" />
      <circle cx="56" cy="50" r="9" fill="#D9432E" />
      <path d="M8 52h64l-8 26H16z" fill={WOOD} stroke={WOOD_DARK} strokeWidth="2.5" />
      <path d="M14 62h52M18 70h44" stroke={WOOD_DARK} strokeWidth="2" />
      <path d="M14 52 Q40 18 66 52" stroke={WOOD_DARK} strokeWidth="3.5" fill="none" />
    </g>
  ),
  brushwood: () => (
    <g stroke={WOOD_DARK} strokeWidth="5" strokeLinecap="round">
      <path d="M8 74L66 56M12 62L72 72M16 52L62 66M24 44L56 52" />
      <path d="M20 70l-6-10M50 60l6-10" stroke={WOOD} strokeWidth="3" />
    </g>
  ),
  poppies: () => (
    <g>
      {[18, 40, 62].map((x, k) => (
        <g key={x} transform={`translate(${x} ${k === 1 ? 30 : 42})`}>
          <path d={`M0 6V${k === 1 ? 48 : 36}`} stroke={LEAF} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="-5" cy="0" r="8" fill="#E0533A" />
          <circle cx="5" cy="0" r="8" fill="#E0533A" />
          <circle cx="0" cy="-5" r="8" fill="#EF6C3A" />
          <circle r="4" fill="#10233A" />
        </g>
      ))}
    </g>
  ),
  // An insect hotel: a roofed wooden frame with rooms of drilled logs, hollow canes, pinecones, straw and a holed brick.
  'bug-hotel': () => (
    <g>
      <rect x="16" y="72" width="4" height="6" fill="#6E4529" /><rect x="60" y="72" width="4" height="6" fill="#6E4529" />
      <path d="M6 25 L40 6 L74 25 Z" fill="#C8553D" />
      <rect x="12" y="23" width="56" height="51" fill="#8A5A3B" />
      <rect x="16" y="27" width="23" height="18" fill="#6E4529" />
      <circle cx="27.5" cy="36" r="8" fill="#D9B07A" />
      <circle cx="27.5" cy="36" r="5" fill="none" stroke="#B08350" strokeWidth="1.2" />
      <g fill="#3A2418"><circle cx="24" cy="33" r="1.3" /><circle cx="30" cy="34" r="1.3" /><circle cx="27" cy="39" r="1.3" /><circle cx="31" cy="39" r="1" /></g>
      <rect x="41" y="27" width="23" height="18" fill="#5A3A22" />
      <g fill="#E2C98A"><circle cx="45.5" cy="31" r="3" /><circle cx="52" cy="31" r="3" /><circle cx="58.5" cy="31" r="3" /><circle cx="48.7" cy="36.5" r="3" /><circle cx="55.3" cy="36.5" r="3" /><circle cx="61" cy="36.5" r="2.6" /><circle cx="45.5" cy="41.5" r="3" /><circle cx="52" cy="41.5" r="3" /><circle cx="58.5" cy="41.5" r="3" /></g>
      <g fill="#5A3E2A"><circle cx="45.5" cy="31" r="1.3" /><circle cx="52" cy="31" r="1.3" /><circle cx="58.5" cy="31" r="1.3" /><circle cx="48.7" cy="36.5" r="1.3" /><circle cx="55.3" cy="36.5" r="1.3" /><circle cx="45.5" cy="41.5" r="1.3" /><circle cx="52" cy="41.5" r="1.3" /><circle cx="58.5" cy="41.5" r="1.3" /></g>
      <rect x="16" y="47" width="48" height="11" fill="#6E4529" />
      <g fill="#A06A3C"><ellipse cx="24" cy="52.5" rx="6" ry="4" /><ellipse cx="38" cy="52.5" rx="6" ry="4" /><ellipse cx="52" cy="52.5" rx="6" ry="4" /></g>
      <path d="M20 51 l2 1.5 2-1.5 2 1.5 2-1.5 M34 51 l2 1.5 2-1.5 2 1.5 2-1.5 M48 51 l2 1.5 2-1.5 2 1.5 2-1.5" stroke="#6E4529" strokeWidth="1" fill="none" />
      <rect x="16" y="60" width="23" height="11" fill="#E8C770" />
      <path d="M18 62 L24 69 M22 61 L30 70 M28 61 L36 70 M33 61 L38 67" stroke="#C9A24A" strokeWidth="1.2" />
      <rect x="41" y="60" width="23" height="11" fill="#C8553D" />
      <g fill="#5A2A1E"><circle cx="46" cy="63.5" r="1.3" /><circle cx="52" cy="63.5" r="1.3" /><circle cx="58" cy="63.5" r="1.3" /><circle cx="49" cy="67.5" r="1.3" /><circle cx="55" cy="67.5" r="1.3" /><circle cx="61" cy="67.5" r="1.3" /></g>
    </g>
  ),
  dandelions: () => (
    <g>
      {[20, 44, 62].map((x, k) => (
        <g key={x}>
          <path d={`M${x} 78V${30 + k * 6}`} stroke={LEAF} strokeWidth="3" />
          {k === 1 ? (
            <g fill="#FFFFFF" stroke="#C8D2DA" strokeWidth="1">
              <circle cx={x} cy={30 + k * 6} r="12" />
            </g>
          ) : (
            <circle cx={x} cy={30 + k * 6} r="9" fill="#FFC93C" />
          )}
        </g>
      ))}
    </g>
  ),
  flag: () => (
    <g>
      <path d="M16 78V8" stroke={WOOD_DARK} strokeWidth="4" strokeLinecap="round" />
      {['#E0533A', '#F2994A', '#FFC93C', '#5BAA4A', '#3F74C9', '#8A5CC2'].map((c, k) => (
        <rect key={c} x="18" y={10 + k * 6} width="48" height="6" fill={c} />
      ))}
    </g>
  ),
  nest: () => (
    <g>
      <path d="M8 56c0 14 14 22 32 22s32-8 32-22z" fill={WOOD} stroke={WOOD_DARK} strokeWidth="2.5" />
      <path d="M12 60c10 4 20 2 28 6M36 70c10-4 22-4 32-10M16 70c8-2 14 0 20 2" stroke={WOOD_DARK} strokeWidth="2" fill="none" />
      <ellipse cx="30" cy="54" rx="8" ry="10" fill="#9FCDF3" />
      <ellipse cx="48" cy="54" rx="8" ry="10" fill="#B7DAF5" />
    </g>
  ),
  'cherry-branch': () => (
    <g>
      <path d="M6 30 Q40 20 74 36" stroke={WOOD_DARK} strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="28" cy="20" rx="10" ry="5" fill={LEAF_LIGHT} transform="rotate(-20 28 20)" />
      <ellipse cx="56" cy="22" rx="10" ry="5" fill={LEAF_LIGHT} transform="rotate(20 56 22)" />
      <path d="M30 28 L24 52 M30 28 L36 56 M58 32 L54 58 M58 32 L66 54" stroke="#4E7A2E" strokeWidth="2" />
      <g fill="#B3263A">
        <circle cx="24" cy="56" r="6" />
        <circle cx="36" cy="60" r="6" />
        <circle cx="54" cy="62" r="6" />
        <circle cx="66" cy="58" r="6" />
      </g>
    </g>
  ),
  waterlily: () => (
    <g>
      <ellipse cx="40" cy="68" rx="34" ry="10" fill={WATER} />
      <path d="M22 66a14 6 0 1 0 4-6l-8 4z" fill={LEAF_LIGHT} />
      <g fill="#F4A3C4" stroke="#D9729C" strokeWidth="1.5">
        <path d="M48 62 L42 48 L50 54 L54 42 L58 54 L66 48 L60 62 Z" />
      </g>
      <circle cx="54" cy="58" r="3" fill="#FFC93C" />
    </g>
  ),
  bridge: () => (
    <g>
      <ellipse cx="40" cy="72" rx="36" ry="6" fill={WATER} />
      <path d="M4 66 Q40 34 76 66" stroke={WOOD} strokeWidth="9" fill="none" />
      <path d="M8 56 Q40 26 72 56" stroke={WOOD_DARK} strokeWidth="3" fill="none" />
      <path d="M16 52v10M28 44v12M40 40v12M52 44v12M64 52v10" stroke={WOOD_DARK} strokeWidth="2.5" />
    </g>
  ),
  'nut-pile': () => (
    <g fill="#B0763F" stroke={WOOD_DARK} strokeWidth="1.8">
      <circle cx="22" cy="68" r="9" />
      <circle cx="40" cy="68" r="9" />
      <circle cx="58" cy="68" r="9" />
      <circle cx="31" cy="54" r="9" />
      <circle cx="49" cy="54" r="9" />
      <circle cx="40" cy="40" r="9" />
    </g>
  ),
  'rope-bridge': () => (
    <g>
      <path d="M10 78V22M70 78V22" stroke={WOOD_DARK} strokeWidth="5" strokeLinecap="round" />
      <path d="M10 26 Q40 50 70 26 M10 40 Q40 64 70 40" stroke="#C9A36A" strokeWidth="3" fill="none" />
      <path d="M22 44v10M32 50v10M40 52v10M48 50v10M58 44v10" stroke={WOOD} strokeWidth="5" />
    </g>
  ),
  'lettuce-leaf': () => (
    <g>
      <path d="M40 76C14 68 12 40 30 20c4 18 34 22 34 40 0 10-8 16-24 16z" fill="#9CCC65" />
      <path d="M40 76C36 60 34 44 30 22" stroke="#7CB342" strokeWidth="3" fill="none" />
    </g>
  ),
  'mossy-stone': () => (
    <g>
      <ellipse cx="40" cy="62" rx="32" ry="18" fill={STONE} />
      <path d="M12 56 Q24 40 44 44 Q62 46 70 58" stroke="#5BAA4A" strokeWidth="9" fill="none" strokeLinecap="round" />
    </g>
  ),
  puddle: () => (
    <g>
      <ellipse cx="40" cy="68" rx="34" ry="10" fill={WATER} />
      <ellipse cx="30" cy="66" rx="10" ry="3" fill="#FFFFFF" fillOpacity="0.6" />
      <path d="M58 40c-4 7-7 10-7 14a7 7 0 0 0 14 0c0-4-3-7-7-14z" fill={WATER} />
    </g>
  ),
  // A parasol mushroom: a tall snakeskin stem with a ring and a wide scaly cap.
  toadstool: () => (
    <g>
      <ellipse cx="40" cy="75" rx="8" ry="3.5" fill="#E5D8C0" />
      <path d="M37 75 L38 40 H42 L43 75 Z" fill="#EFE6D6" />
      <path d="M38 56 l3 -1 M38 62 l3 -1 M38 68 l4 -1 M39 50 l2 -1" stroke="#A88A68" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M32 45 Q40 49 48 45 L47 50 Q40 53 33 50 Z" fill="#F7F1E6" />
      <path d="M8 40 Q40 6 72 40 Q40 47 8 40 Z" fill="#E7D6B8" />
      <path d="M10 40 Q40 46 70 40" stroke="#CDBA98" strokeWidth="1.5" fill="none" />
      <ellipse cx="40" cy="20" rx="8" ry="4.5" fill="#7A5332" />
      <g fill="#8A6440"><ellipse cx="28" cy="26" rx="3" ry="1.6" /><ellipse cx="52" cy="26" rx="3" ry="1.6" /><ellipse cx="20" cy="33" rx="2.6" ry="1.4" /><ellipse cx="36" cy="30" rx="2.4" ry="1.3" /><ellipse cx="46" cy="31" rx="2.4" ry="1.3" /><ellipse cx="60" cy="33" rx="2.6" ry="1.4" /><ellipse cx="30" cy="36" rx="2" ry="1.1" /><ellipse cx="52" cy="37" rx="2" ry="1.1" /></g>
    </g>
  ),
  'snail-stairs': () => (
    <g fill={STONE} stroke="#8A9AA8" strokeWidth="2">
      <rect x="6" y="64" width="68" height="14" rx="3" />
      <rect x="20" y="50" width="54" height="14" rx="3" />
      <rect x="36" y="36" width="38" height="14" rx="3" />
      <rect x="52" y="22" width="22" height="14" rx="3" />
    </g>
  ),
  // A painted box beehive: stacked boxes with hand grips, a sloped lid, an entrance slot and a landing board.
  hive: () => (
    <g>
      <rect x="18" y="74" width="4" height="6" fill="#6E4529" /><rect x="58" y="74" width="4" height="6" fill="#6E4529" />
      <rect x="15" y="70" width="50" height="4" fill="#8A5A3B" />
      <path d="M14 22 H66 L61 13 H19 Z" fill="#8D99A6" />
      <rect x="14" y="22" width="52" height="4" fill="#6B7785" />
      <rect x="18" y="26" width="44" height="18" fill="#F2C75C" />
      <rect x="34" y="32" width="12" height="4" rx="2" fill="#C99A2E" />
      <rect x="18" y="44" width="44" height="22" fill="#8FBBE0" />
      <path d="M18 44 H62" stroke="#5F8DB8" strokeWidth="1.2" />
      <rect x="34" y="50" width="12" height="4" rx="2" fill="#5F8DB8" />
      <rect x="28" y="62" width="24" height="3" fill="#2A2420" />
      <path d="M22 66 H58 L62 70 H18 Z" fill="#C98B50" />
      <ellipse cx="70" cy="40" rx="3.2" ry="2.2" fill="#D9A441" /><path d="M69 38 v4" stroke="#3B2A1C" strokeWidth="1.2" />
      <ellipse cx="70.5" cy="37.5" rx="2.2" ry="1.4" fill="#DDEBF5" />
      <ellipse cx="9" cy="56" rx="3.2" ry="2.2" fill="#D9A441" /><path d="M10 54 v4" stroke="#3B2A1C" strokeWidth="1.2" />
      <ellipse cx="8.5" cy="53.5" rx="2.2" ry="1.4" fill="#DDEBF5" />
    </g>
  ),
  'honey-pot': () => (
    <g>
      <path d="M18 34h44v32a10 10 0 0 1-10 10H28a10 10 0 0 1-10-10z" fill="#F2B33D" stroke="#C98443" strokeWidth="2.5" />
      <path d="M14 28h52v8H14z" fill="#E8C9A0" stroke="#C98443" strokeWidth="2.5" />
      <path d="M30 36c0 8-4 10-4 14s4 4 4 0" stroke="#C98443" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="28" y="46" width="24" height="14" rx="3" fill="#FFFFFF" />
      <path d="M33 53h14" stroke="#C98443" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  ),
  'flower-box': () => (
    <g>
      <rect x="8" y="56" width="64" height="22" rx="3" fill={WOOD} stroke={WOOD_DARK} strokeWidth="2.5" />
      {[20, 40, 60].map((x, k) => (
        <g key={x}>
          <path d={`M${x} 56V36`} stroke={LEAF} strokeWidth="3" />
          <circle cx={x} cy="32" r="8" fill={['#F4A3C4', '#FFC93C', '#8A5CC2'][k]} />
          <circle cx={x} cy="32" r="3" fill="#FFFFFF" />
        </g>
      ))}
    </g>
  ),
  'bee-bath': () => (
    <g>
      <ellipse cx="40" cy="68" rx="30" ry="9" fill={STONE} />
      <ellipse cx="40" cy="66" rx="24" ry="6" fill={WATER} />
      <g fill="#A9B4BD">
        <circle cx="30" cy="64" r="4" />
        <circle cx="46" cy="66" r="4" />
      </g>
      <path d="M50 30 Q60 20 66 30" stroke="#10233A" strokeWidth="2" fill="none" />
      <ellipse cx="58" cy="38" rx="7" ry="5" fill="#F7C948" />
      <path d="M56 33v10M60 33v10" stroke="#10233A" strokeWidth="2" />
    </g>
  ),
  'sunflower-row': () => (
    <g>
      {[16, 40, 64].map((x, k) => (
        <g key={x}>
          <path d={`M${x} 78V${28 + (k % 2) * 8}`} stroke={LEAF} strokeWidth="3.5" />
          <g fill="#FFC93C">
            {Array.from({ length: 8 }, (_, j) => (
              <ellipse key={j} cx={x} cy={18 + (k % 2) * 8} rx="3.5" ry="6" transform={`rotate(${j * 45} ${x} ${28 + (k % 2) * 8})`} />
            ))}
          </g>
          <circle cx={x} cy={28 + (k % 2) * 8} r="6" fill="#8A5A3B" />
        </g>
      ))}
    </g>
  ),
  clover: () => (
    <g>
      <path d="M40 78V44" stroke={LEAF} strokeWidth="4" />
      <g fill="#5FA84A">
        <circle cx="40" cy="26" r="13" />
        <circle cx="26" cy="42" r="13" />
        <circle cx="54" cy="42" r="13" />
      </g>
      <circle cx="40" cy="38" r="4" fill="#2F7D32" />
    </g>
  ),
  burrow: () => (
    <g>
      <path d="M4 78 Q40 26 76 78z" fill="#8A5A3B" />
      <ellipse cx="40" cy="70" rx="16" ry="12" fill="#3D2A1A" />
      <path d="M10 76h60" stroke="#5FA84A" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  'flower-basket': () => (
    <g>
      <circle cx="26" cy="44" r="9" fill="#F4A3C4" />
      <circle cx="42" cy="38" r="9" fill="#FFC93C" />
      <circle cx="56" cy="46" r="9" fill="#8A5CC2" />
      <path d="M10 50h60l-8 28H18z" fill="#E8C9A0" stroke="#C98443" strokeWidth="2.5" />
      <path d="M16 60h48M20 68h40" stroke="#C98443" strokeWidth="2" />
    </g>
  ),
  'carrot-cart': () => (
    <g>
      <path d="M8 38h56v22H8z" fill={WOOD} stroke={WOOD_DARK} strokeWidth="2.5" />
      <path d="M64 44h12" stroke={WOOD_DARK} strokeWidth="4" strokeLinecap="round" />
      <circle cx="20" cy="66" r="10" fill="#FFFFFF" stroke={WOOD_DARK} strokeWidth="3" />
      <circle cx="52" cy="66" r="10" fill="#FFFFFF" stroke={WOOD_DARK} strokeWidth="3" />
      <g fill="#EF6C3A">
        <path d="M16 38l4-14 4 14z" />
        <path d="M30 38l4-16 4 16z" />
        <path d="M44 38l4-14 4 14z" />
      </g>
      <path d="M20 24l-3-8M34 22v-9M48 24l3-8" stroke={LEAF} strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  'straw-hat': () => (
    <g>
      <ellipse cx="40" cy="62" rx="36" ry="10" fill="#F2D27A" stroke="#C99A12" strokeWidth="2" />
      <path d="M20 60c0-18 8-28 20-28s20 10 20 28z" fill="#F2D27A" stroke="#C99A12" strokeWidth="2" />
      <path d="M20 54h40" stroke="#E0533A" strokeWidth="5" />
    </g>
  ),
  molehill: () => (
    <g>
      <path d="M6 78 Q40 22 74 78z" fill="#8A5A3B" />
      <g fill="#6B4A2B">
        <circle cx="30" cy="58" r="3" />
        <circle cx="46" cy="50" r="3" />
        <circle cx="52" cy="66" r="3" />
      </g>
    </g>
  ),
  spade: () => (
    <g>
      <path d="M40 10v40" stroke={WOOD} strokeWidth="6" strokeLinecap="round" />
      <path d="M30 10h20" stroke={WOOD_DARK} strokeWidth="6" strokeLinecap="round" />
      <path d="M28 48h24v14a12 12 0 0 1-24 0z" fill="#A9B4BD" stroke="#7D8A95" strokeWidth="2" />
    </g>
  ),
  'worm-house': () => (
    <g>
      <rect x="10" y="40" width="60" height="38" rx="4" fill="#8A5A3B" />
      <path d="M10 40h60" stroke="#5FA84A" strokeWidth="6" />
      <path d="M22 62 q6 -8 12 0 t12 0 t12 0" stroke="#F4A3C4" strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>
  ),
  'miner-hat': () => (
    <g>
      <path d="M12 64c0-22 12-36 28-36s28 14 28 36z" fill="#F2C230" stroke="#C99A12" strokeWidth="2.5" />
      <rect x="6" y="62" width="68" height="8" rx="4" fill="#E0A800" />
      <circle cx="40" cy="44" r="8" fill="#FFF6C4" stroke="#C99A12" strokeWidth="2" />
    </g>
  ),
  tunnel: () => (
    <g>
      <path d="M6 78V52a34 30 0 0 1 68 0v26z" fill={STONE} stroke="#8A9AA8" strokeWidth="2" />
      <path d="M22 78V58a18 16 0 0 1 36 0v20z" fill="#3D2A1A" />
    </g>
  ),
  'sun-stone': () => (
    <g>
      <ellipse cx="40" cy="66" rx="34" ry="12" fill={STONE} stroke="#8A9AA8" strokeWidth="2" />
      <circle cx="60" cy="22" r="10" fill="#FFC93C" />
      <path d="M60 4v6M60 34v6M42 22h6M72 22h6M47 9l4 4M69 31l4 4M47 35l4-4M69 13l4-4" stroke="#FFC93C" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  'stone-wall': () => (
    <g fill={STONE} stroke="#8A9AA8" strokeWidth="2">
      <rect x="6" y="62" width="22" height="16" rx="3" />
      <rect x="29" y="62" width="22" height="16" rx="3" />
      <rect x="52" y="62" width="22" height="16" rx="3" />
      <rect x="16" y="46" width="22" height="16" rx="3" />
      <rect x="40" y="46" width="22" height="16" rx="3" />
      <rect x="28" y="30" width="22" height="16" rx="3" />
    </g>
  ),
  fern: () => (
    <g stroke={LEAF} strokeWidth="3" fill="none" strokeLinecap="round">
      <path d="M40 78 Q38 46 22 18" />
      <path d="M40 78 Q44 46 62 20" />
      <path d="M36 60l-10-4M34 48l-10-6M30 36l-8-6M42 60l10-4M46 48l10-6M50 36l8-6" stroke={LEAF_LIGHT} />
    </g>
  ),
  sandbox: () => (
    <g>
      <rect x="6" y="54" width="68" height="24" rx="3" fill={WOOD} stroke={WOOD_DARK} strokeWidth="2.5" />
      <path d="M10 58 Q40 46 70 58v14H10z" fill="#F2D27A" />
      <path d="M50 52l10-16" stroke="#E0533A" strokeWidth="4" strokeLinecap="round" />
      <path d="M56 32h10l-3 8h-6z" fill="#E0533A" />
    </g>
  ),
  cactus: () => (
    <g>
      <path d="M22 62h36l-4 16H26z" fill="#C8642A" />
      <rect x="32" y="18" width="16" height="46" rx="8" fill="#3AA17E" />
      <path d="M32 40h-8a6 6 0 0 1-6-6v-6" stroke="#3AA17E" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M48 46h8a6 6 0 0 0 6-6v-8" stroke="#3AA17E" strokeWidth="8" fill="none" strokeLinecap="round" />
      <circle cx="40" cy="16" r="5" fill="#F4A3C4" />
    </g>
  ),
  // A tree hollow: a living trunk with bark, roots and a branch, and an oval hole with a pale rim.
  hollow: () => (
    <g>
      <path d="M24 0 H56 C55 30 56 56 62 70 C66 75 70 78 76 80 H4 C10 78 14 75 18 70 C24 56 25 30 24 0 Z" fill="#8A6A4A" />
      <path d="M56 18 L72 10 L74 15 L56 26 Z" fill="#8A6A4A" />
      <path d="M30 4 C29 14 31 20 30 30 M50 6 C51 14 49 22 50 30 M31 50 C30 58 28 64 24 72 M49 50 C50 58 52 64 56 72 M40 54 V78" stroke="#6E5238" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <ellipse cx="40" cy="34" rx="9" ry="12" fill="#C9A274" />
      <ellipse cx="40" cy="35" rx="6.5" ry="9.5" fill="#2E2018" />
      <path d="M8 80 C12 74 22 74 26 78 Z M52 79 C58 74 66 75 70 80 Z" fill="#5BAA4A" />
    </g>
  ),
  'moon-lamp': () => (
    <g>
      <path d="M40 78V40" stroke={WOOD_DARK} strokeWidth="4" />
      <circle cx="40" cy="28" r="16" fill="#FFF6C4" stroke="#E0A800" strokeWidth="2" />
      <circle cx="46" cy="24" r="12" fill="#FFFFFF" />
    </g>
  ),
  feather: () => (
    <g>
      <path d="M22 72 Q30 30 62 10 Q60 44 22 72z" fill="#C49A6C" stroke="#8A5A3B" strokeWidth="2" />
      <path d="M22 72 L56 18" stroke="#8A5A3B" strokeWidth="2" />
    </g>
  ),
  'branch-swing': () => (
    <g>
      <path d="M4 12 Q40 4 76 14" stroke={WOOD_DARK} strokeWidth="6" fill="none" strokeLinecap="round" />
      <ellipse cx="20" cy="8" rx="8" ry="4" fill={LEAF_LIGHT} />
      <path d="M28 12v44M52 12v44" stroke="#C9A36A" strokeWidth="2.5" />
      <rect x="22" y="54" width="36" height="7" rx="3" fill={WOOD} />
    </g>
  ),
  'star-spinner': () => (
    <g>
      <path d="M40 78V36" stroke={WOOD_DARK} strokeWidth="4" />
      <path d="M40 10l6 14 15 1-12 9 4 15-13-8-13 8 4-15-12-9 15-1z" fill="#FFC93C" stroke="#E0A800" strokeWidth="2" strokeLinejoin="round" />
    </g>
  )
};

/** A decoration a visitor left in the Kiskert, drawn in an 80 × 80 box. */
export function DecorArt({ id, size = 80, className = '' }: { id: DecorId; size?: number; className?: string }) {
  const Art = DECOR[id];
  return (
    <svg aria-hidden="true" className={`decor-art ${className}`} width={size} height={size} viewBox="0 0 80 80">
      <Art />
    </svg>
  );
}
