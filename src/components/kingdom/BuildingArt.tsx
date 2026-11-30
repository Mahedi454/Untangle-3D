import { memo, type ReactElement } from 'react';
import { Circle, Ellipse, G, Line, Polygon, Rect } from 'react-native-svg';
import { BuildersHutArt } from './art/BuildersHutArt';
import { CoinMineArt } from './art/CoinMineArt';
import { FountainArt } from './art/FountainArt';
import { LibraryArt } from './art/LibraryArt';
import { MarketArt } from './art/MarketArt';
import { PuzzleTowerArt } from './art/PuzzleTowerArt';
import { RoyalCastleArt } from './art/RoyalCastleArt';
import { RoyalGardenArt } from './art/RoyalGardenArt';
import { WindmillArt } from './art/WindmillArt';
import { ModernHouseArt } from './art/ModernHouseArt';
import { RoyalMansionArt } from './art/RoyalMansionArt';
import { SmallHouseArt } from './art/SmallHouseArt';
import { CoinStorageArt } from './art/CoinStorageArt';
import { GemMineArt } from './art/GemMineArt';
import { TownHallArt } from './art/TownHallArt';
import { FaceRect, Flag, Prism, Pyramid, faces, P, type Faces, type Pt } from './artKit';
import { Brand } from '../../constants/colors';
import type { BuildingType } from '../../constants/buildings';
import { NODE_COLORS } from '../../constants/gameConfig';

/** One wall section from the middle of the tile to the middle of its side. */
function WallSegment({
  cx,
  y,
  dx,
  dy,
  h,
  tw,
  stone,
}: {
  cx: number;
  y: number;
  dx: number;
  dy: number;
  h: number;
  tw: number;
  stone: Faces;
}) {
  const t = tw * 0.05;
  return (
    <G>
      <Polygon
        points={P([
          [cx, y],
          [cx + dx, y + dy],
          [cx + dx, y + dy - h],
          [cx, y - h],
        ])}
        fill={dx > 0 ? stone.right : stone.left}
      />
      <Polygon
        points={P([
          [cx, y - h],
          [cx + dx, y + dy - h],
          [cx + dx, y + dy - h - t],
          [cx, y - h - t],
        ])}
        fill={stone.top}
      />
    </G>
  );
}

interface Props {
  type: BuildingType;
  level: number;
  flip: boolean;
  /** Ground centre of the footprint. */
  cx: number;
  cy: number;
  /** Diamond width of the footprint (tile width x tiles). */
  tw: number;
  /** Wall pieces: which sides touch another wall (1 N, 2 E, 4 S, 8 W). */
  links?: number;
}

function BuildingArtBase({ type, level, flip, cx, cy, tw, links = 0 }: Props) {
  const y = cy;
  const up = level >= 2;
  const max = level >= 3;
  let art: ReactElement;

  switch (type) {
    case 'garden': {
      const flowers = [
        NODE_COLORS[1],
        NODE_COLORS[2],
        NODE_COLORS[4],
        NODE_COLORS[0],
        NODE_COLORS[5],
      ];
      const spots: Pt[] = [
        [-0.18, 0.0],
        [0.14, -0.05],
        [0.0, 0.1],
        [-0.05, -0.09],
        [0.22, 0.07],
      ];
      art = (
        <G>
          <Prism cx={cx} y={y} bw={tw * 0.84} bh={tw * 0.05} c={faces('#2FBF7A')} />
          {spots.slice(0, 3 + level).map((s, i) => (
            <G key={i}>
              <Circle
                cx={cx + s[0] * tw}
                cy={y - tw * 0.1 + s[1] * tw * 0.5}
                r={tw * 0.075}
                fill="#1E9A60"
              />
              <Circle
                cx={cx + s[0] * tw}
                cy={y - tw * 0.17 + s[1] * tw * 0.5}
                r={tw * 0.045}
                fill={flowers[i % flowers.length]}
              />
            </G>
          ))}
          {max ? <Circle cx={cx} cy={y - tw * 0.24} r={tw * 0.05} fill={Brand.accent} /> : null}
        </G>
      );
      break;
    }
    case 'small_house': {
      art = <SmallHouseArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'modern_house': {
      art = <ModernHouseArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'royal_mansion': {
      art = <RoyalMansionArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'coin_factory': {
      const bw = tw * 0.66;
      const bh = tw * (up ? 0.34 : 0.28);
      art = (
        <G>
          <Prism cx={cx} y={y} bw={bw} bh={bh} c={faces('#8FA3C4')} />
          <FaceRect
            cx={cx}
            y={y}
            bw={bw}
            bh={bh}
            face="l"
            u0={0.2}
            u1={0.8}
            v0={0.35}
            v1={0.8}
            fill="#556A92"
          />
          <Prism
            cx={cx + bw * 0.22}
            y={y - bh * 0.9}
            bw={tw * 0.16}
            bh={tw * 0.3}
            c={faces('#B35A47')}
          />
          <Circle
            cx={cx + bw * 0.22}
            cy={y - bh - tw * 0.36}
            r={tw * 0.05}
            fill="rgba(255,255,255,0.7)"
          />
          <Circle
            cx={cx + bw * 0.3}
            cy={y - bh - tw * 0.46}
            r={tw * 0.04}
            fill="rgba(255,255,255,0.5)"
          />
          <Circle
            cx={cx - bw * 0.1}
            cy={y - bh - tw * 0.09}
            r={tw * 0.09}
            fill={Brand.accent}
            stroke={Brand.accentDark}
            strokeWidth={tw * 0.02}
          />
          {max ? (
            <Circle
              cx={cx - bw * 0.1}
              cy={y - bh - tw * 0.09}
              r={tw * 0.04}
              fill="rgba(255,255,255,0.7)"
            />
          ) : null}
        </G>
      );
      break;
    }
    case 'puzzle_tower': {
      art = <PuzzleTowerArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'market': {
      art = <MarketArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'library': {
      art = <LibraryArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'royal_castle': {
      art = <RoyalCastleArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'crystal_tower': {
      const h = tw * (0.62 + level * 0.08);
      const w = tw * 0.2;
      const top: Pt = [cx, y - h];
      art = (
        <G>
          <Prism cx={cx} y={y} bw={tw * 0.5} bh={tw * 0.08} c={faces('#4B4F7A')} />
          <Circle cx={cx} cy={y - tw * 0.34} r={tw * 0.3} fill="rgba(69,230,210,0.18)" />
          <Polygon
            points={P([
              [cx - w, y - tw * 0.2],
              [cx, y - tw * 0.06],
              [cx, top[1]],
            ])}
            fill="#45E6D2"
          />
          <Polygon
            points={P([
              [cx + w, y - tw * 0.2],
              [cx, y - tw * 0.06],
              [cx, top[1]],
            ])}
            fill="#1FB5C9"
          />
          <Polygon
            points={P([
              [cx - w, y - tw * 0.2],
              [cx, top[1]],
              [cx + w, y - tw * 0.2],
              [cx, y - tw * 0.3],
            ])}
            fill="#8DF5E8"
            opacity={0.85}
          />
          <Polygon
            points={P([
              [cx - w * 0.5, y - tw * 0.26],
              [cx - w * 0.1, y - tw * 0.4],
              [cx, y - tw * 0.3],
            ])}
            fill="rgba(255,255,255,0.6)"
          />
          {max ? <Circle cx={cx} cy={top[1] - tw * 0.04} r={tw * 0.04} fill="#fff" /> : null}
        </G>
      );
      break;
    }
    case 'fountain': {
      art = <FountainArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'royal_garden': {
      art = <RoyalGardenArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'windmill': {
      art = <WindmillArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'bridge': {
      art = (
        <G>
          <Ellipse cx={cx} cy={y} rx={tw * 0.46} ry={tw * 0.23} fill="#3A8FD8" opacity={0.9} />
          <Prism
            cx={cx}
            y={y - tw * 0.02}
            bw={tw * 0.74}
            bh={tw * 0.05}
            c={faces(max ? '#D8A25A' : '#B98544')}
          />
          <Line
            x1={cx - tw * 0.34}
            y1={y - tw * 0.12}
            x2={cx + tw * 0.04}
            y2={y + tw * 0.07}
            stroke="#8A5F2E"
            strokeWidth={tw * 0.03}
          />
          <Line
            x1={cx - tw * 0.04}
            y1={y - tw * 0.12}
            x2={cx + tw * 0.34}
            y2={y + tw * 0.07}
            stroke="#8A5F2E"
            strokeWidth={tw * 0.03}
          />
        </G>
      );
      break;
    }
    case 'castle': {
      const half = tw * 0.62;
      const bh = tw * (up ? 0.28 : 0.22);
      const tower = (dx: number, dy: number, i: number) => (
        <G key={i}>
          <Prism cx={cx + dx} y={y + dy} bw={tw * 0.2} bh={tw * 0.36} c={faces('#C7CEDF')} />
          <Pyramid
            cx={cx + dx}
            y={y + dy}
            bw={tw * 0.23}
            bh={tw * 0.36}
            rh={tw * 0.16}
            c={faces(Brand.secondary)}
          />
        </G>
      );
      art = (
        <G>
          {tower(-tw * 0.3, tw * 0.02, 0)}
          {tower(tw * 0.3, tw * 0.02, 1)}
          <Prism cx={cx} y={y + tw * 0.12} bw={half} bh={bh} c={faces('#D5DAE8')} />
          <Prism
            cx={cx}
            y={y - tw * 0.06}
            bw={tw * 0.34}
            bh={tw * (up ? 0.5 : 0.4)}
            c={faces('#E2E6F2')}
          />
          <FaceRect
            cx={cx}
            y={y - tw * 0.06}
            bw={tw * 0.34}
            bh={tw * (up ? 0.5 : 0.4)}
            face="l"
            u0={0.3}
            u1={0.7}
            v0={0.55}
            v1={0.9}
            fill={Brand.primaryDark}
          />
          <Pyramid
            cx={cx}
            y={y - tw * 0.06}
            bw={tw * 0.38}
            bh={tw * (up ? 0.5 : 0.4)}
            rh={tw * 0.2}
            c={faces(Brand.primary)}
          />
          {tower(0, -tw * 0.14, 2)}
          <Flag x={cx} y={y - tw * (up ? 0.76 : 0.66)} size={tw * 0.22} />
          {max ? <Circle cx={cx} cy={y - tw * 0.98} r={tw * 0.03} fill={Brand.accent} /> : null}
        </G>
      );
      break;
    }
    case 'town_hall': {
      art = <TownHallArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'coin_mine': {
      art = <CoinMineArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'coin_storage': {
      art = <CoinStorageArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'gem_mine': {
      art = <GemMineArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'builders_hut': {
      art = <BuildersHutArt level={level} cx={cx} cy={cy} tw={tw} />;
      break;
    }
    case 'lamp_post': {
      art = (
        <G>
          <Prism cx={cx} y={y} bw={tw * 0.3} bh={tw * 0.04} c={faces('#8E98B0')} />
          <Rect
            x={cx - tw * 0.02}
            y={y - tw * (0.4 + level * 0.04)}
            width={tw * 0.04}
            height={tw * (0.38 + level * 0.04)}
            fill="#4B5470"
          />
          <Circle
            cx={cx}
            cy={y - tw * (0.42 + level * 0.04)}
            r={tw * 0.1}
            fill="rgba(255,214,102,0.35)"
          />
          <Circle cx={cx} cy={y - tw * (0.42 + level * 0.04)} r={tw * 0.055} fill="#FFD666" />
        </G>
      );
      break;
    }
    case 'statue': {
      const metal = max ? '#F2C14E' : up ? '#C9D2E6' : '#A5B0C8';
      art = (
        <G>
          <Prism cx={cx} y={y} bw={tw * 0.5} bh={tw * 0.12} c={faces('#9AA5BD')} />
          <Prism cx={cx} y={y - tw * 0.12} bw={tw * 0.3} bh={tw * 0.1} c={faces('#B7C1DC')} />
          <Rect
            x={cx - tw * 0.06}
            y={y - tw * 0.42}
            width={tw * 0.12}
            height={tw * 0.2}
            rx={tw * 0.04}
            fill={metal}
          />
          <Circle cx={cx} cy={y - tw * 0.47} r={tw * 0.06} fill={metal} />
          <Rect
            x={cx + tw * 0.06}
            y={y - tw * 0.62}
            width={tw * 0.025}
            height={tw * 0.4}
            fill={metal}
          />
          <Polygon
            points={P([
              [cx + tw * 0.085, y - tw * 0.62],
              [cx + tw * 0.2, y - tw * 0.57],
              [cx + tw * 0.085, y - tw * 0.52],
            ])}
            fill={Brand.accent}
          />
        </G>
      );
      break;
    }
    case 'wall':
    case 'gate': {
      const h = tw * (0.2 + level * 0.04);
      const stone = faces(level >= 3 ? '#D9DEEA' : level === 2 ? '#C3CAD9' : '#AEB6C8');
      // directions towards the middle of each side of the tile (screen offsets)
      const dirs: [number, number, number][] = [
        [1, tw / 4, -tw / 8], // north (row - 1)
        [2, tw / 4, tw / 8], // east (col + 1)
        [4, -tw / 4, tw / 8], // south (row + 1)
        [8, -tw / 4, -tw / 8], // west (col - 1)
      ];
      art = (
        <G>
          {dirs
            .filter(([bit, , dy]) => links & bit && dy < 0)
            .map(([bit, dx, dy]) => (
              <WallSegment key={bit} cx={cx} y={y} dx={dx} dy={dy} h={h} tw={tw} stone={stone} />
            ))}
          {type === 'gate' ? (
            <G>
              <Prism cx={cx - tw * 0.14} y={y + tw * 0.04} bw={tw * 0.2} bh={h * 1.5} c={stone} />
              <Prism cx={cx + tw * 0.14} y={y + tw * 0.04} bw={tw * 0.2} bh={h * 1.5} c={stone} />
              <Polygon
                points={P([
                  [cx - tw * 0.1, y - h * 0.1],
                  [cx + tw * 0.1, y - h * 0.1],
                  [cx + tw * 0.1, y - h * 1.1],
                  [cx - tw * 0.1, y - h * 1.1],
                ])}
                fill="#8A5F2E"
              />
              <Line
                x1={cx}
                y1={y - h * 0.1}
                x2={cx}
                y2={y - h * 1.1}
                stroke="#5B3F1C"
                strokeWidth={2}
              />
              {max ? <Circle cx={cx} cy={y - h * 1.7} r={tw * 0.04} fill={Brand.accent} /> : null}
            </G>
          ) : (
            <Prism cx={cx} y={y} bw={tw * 0.22} bh={h * 1.2} c={stone} />
          )}
          {dirs
            .filter(([bit, , dy]) => links & bit && dy > 0)
            .map(([bit, dx, dy]) => (
              <WallSegment key={bit} cx={cx} y={y} dx={dx} dy={dy} h={h} tw={tw} stone={stone} />
            ))}
        </G>
      );
      break;
    }
    case 'guard_tower': {
      const bh = tw * (0.5 + level * 0.1);
      art = (
        <G>
          <Prism cx={cx} y={y + tw * 0.05} bw={tw * 0.4} bh={bh} c={faces('#C7CEDF')} />
          <FaceRect
            cx={cx}
            y={y + tw * 0.05}
            bw={tw * 0.4}
            bh={bh}
            face="l"
            u0={0.3}
            u1={0.7}
            v0={0.2}
            v1={0.35}
            fill="#2B3350"
          />
          <Prism cx={cx} y={y + tw * 0.05 - bh} bw={tw * 0.5} bh={tw * 0.08} c={faces('#9AA5BD')} />
          <Pyramid
            cx={cx}
            y={y + tw * 0.05 - bh - tw * 0.08}
            bw={tw * 0.42}
            bh={0}
            rh={tw * 0.2}
            c={faces('#B5523B')}
          />
          <Flag x={cx} y={y + tw * 0.05 - bh - tw * 0.28} size={tw * 0.2} />
          {max ? (
            <Circle cx={cx} cy={y + tw * 0.05 - bh - tw * 0.52} r={tw * 0.03} fill={Brand.accent} />
          ) : null}
        </G>
      );
      break;
    }
    case 'royal_palace':
    default: {
      art = (
        <G>
          <Prism cx={cx} y={y + tw * 0.1} bw={tw * 0.84} bh={tw * 0.2} c={faces('#F3EEE2')} />
          <Prism
            cx={cx}
            y={y - tw * 0.02}
            bw={tw * 0.52}
            bh={tw * (0.28 + level * 0.03)}
            c={faces('#FFF8EA')}
          />
          <FaceRect
            cx={cx}
            y={y - tw * 0.02}
            bw={tw * 0.52}
            bh={tw * (0.28 + level * 0.03)}
            face="l"
            u0={0.25}
            u1={0.75}
            v0={0.45}
            v1={0.9}
            fill="#7A5BE0"
          />
          {[-0.36, 0.36].map((dx, i) => (
            <G key={i}>
              <Prism
                cx={cx + tw * dx}
                y={y + tw * 0.06}
                bw={tw * 0.18}
                bh={tw * 0.34}
                c={faces('#F3EEE2')}
              />
              <Pyramid
                cx={cx + tw * dx}
                y={y + tw * 0.06}
                bw={tw * 0.2}
                bh={tw * 0.34}
                rh={tw * 0.14}
                c={faces(Brand.accent)}
              />
            </G>
          ))}
          <Ellipse
            cx={cx}
            cy={y - tw * (0.34 + level * 0.03)}
            rx={tw * 0.2}
            ry={tw * 0.16}
            fill={Brand.accent}
          />
          <Ellipse
            cx={cx - tw * 0.06}
            cy={y - tw * (0.4 + level * 0.03)}
            rx={tw * 0.06}
            ry={tw * 0.04}
            fill="rgba(255,255,255,0.55)"
          />
          <Flag x={cx} y={y - tw * (0.48 + level * 0.03)} size={tw * 0.2} />
        </G>
      );
    }
  }

  if (flip) {
    return <G transform={`translate(${cx * 2},0) scale(-1,1)`}>{art}</G>;
  }
  return art;
}

export const BuildingArt = memo(BuildingArtBase);
