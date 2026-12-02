jest.mock('../src/components/kingdom/SkiaTerrain', () => ({ SkiaTerrain: () => null }));
jest.mock('../src/components/kingdom/model3d/SkiaBuildings', () => ({ SkiaBuildings: () => null }));

import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { BUILDINGS } from '../src/constants/buildings';
import { KingdomWorld } from '../src/components/kingdom/KingdomWorld';
import { BuildingArt } from '../src/components/kingdom/BuildingArt';
import { emptyKingdom, validAnchors } from '../src/engine/kingdomEngine';
import type { KingdomState } from '../src/types/user.types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function render(node: React.ReactElement): ReactTestRenderer {
  let r!: ReactTestRenderer;
  act(() => {
    r = create(node);
  });
  return r;
}

describe('kingdom rendering', () => {
  it('renders every building at every level, flipped and not', () => {
    for (const def of BUILDINGS) {
      for (const level of [1, 2, 3]) {
        for (const flip of [false, true]) {
          expect(() =>
            render(
              <BuildingArt
                type={def.id}
                level={level}
                flip={flip}
                cx={100}
                cy={100}
                tw={64 * def.w}
              />,
            ),
          ).not.toThrow();
        }
      }
    }
  });

  it('renders a full island with selection, highlights and pending coins', () => {
    const kingdom: KingdomState = {
      ...emptyKingdom(),
      buildings: BUILDINGS.slice(0, 4).map((b, i) => ({
        uid: `u${i}`,
        type: b.id,
        col: 6 + i,
        row: 6,
        level: 1 + (i % 3),
        flip: i % 2 === 0,
        collectedAt: 0,
      })),
    };
    const tree = render(
      <KingdomWorld
        gpu={false}
        models3d={false}
        kingdom={{ ...kingdom, theme: 'candy' }}
        kingdomLevel={7}
        selectedUid="u1"
        highlight={validAnchors(kingdom, 'castle')}
        ghostType="castle"
        pending={{ u0: 12, u1: 150 }}
        onTilePress={() => undefined}
        onBuildingPress={() => undefined}
      />,
    );
    expect(tree.toJSON()).not.toBeNull();
  });
});
