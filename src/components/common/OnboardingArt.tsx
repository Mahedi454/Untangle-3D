import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { Brand } from '../../constants/colors';

/** Floating island with a little castle, tree and coins. Purely decorative. */
export function IslandArt({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Defs>
        <LinearGradient id="isl-grass" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#6CF0B8" />
          <Stop offset="1" stopColor={Brand.success} />
        </LinearGradient>
        <LinearGradient id="isl-rock" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#8B7BFF" />
          <Stop offset="1" stopColor="#4F33D6" />
        </LinearGradient>
        <LinearGradient id="isl-wall" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#C9D2F5" />
        </LinearGradient>
      </Defs>
      <Ellipse cx="100" cy="176" rx="52" ry="8" fill="rgba(0,0,0,0.25)" />
      <Path d="M36 112 Q100 100 164 112 L140 168 Q100 186 60 168 Z" fill="url(#isl-rock)" />
      <Ellipse cx="100" cy="112" rx="64" ry="20" fill="url(#isl-grass)" />
      <G>
        <Rect x="80" y="70" width="40" height="40" rx="4" fill="url(#isl-wall)" />
        <Rect x="76" y="62" width="10" height="16" rx="2" fill="url(#isl-wall)" />
        <Rect x="114" y="62" width="10" height="16" rx="2" fill="url(#isl-wall)" />
        <Rect x="93" y="62" width="14" height="14" rx="2" fill="url(#isl-wall)" />
        <Polygon points="76,62 81,50 86,62" fill={Brand.secondary} />
        <Polygon points="114,62 119,50 124,62" fill={Brand.secondary} />
        <Polygon points="93,62 100,46 107,62" fill={Brand.primaryLight} />
        <Path d="M94 110 L94 96 Q100 88 106 96 L106 110 Z" fill={Brand.primaryDark} />
        <Rect x="86" y="80" width="6" height="8" rx="3" fill={Brand.blue} />
        <Rect x="108" y="80" width="6" height="8" rx="3" fill={Brand.blue} />
      </G>
      <Rect x="140" y="98" width="4" height="14" fill="#8A5A3B" />
      <Circle cx="142" cy="92" r="11" fill="#2FCB8A" />
      <Circle cx="136" cy="96" r="7" fill="#45E6D2" />
      <Circle cx="48" cy="52" r="9" fill={Brand.accent} />
      <Circle cx="48" cy="52" r="4" fill="rgba(255,255,255,0.6)" />
      <Circle cx="166" cy="44" r="7" fill={Brand.accent} />
      <Circle cx="30" cy="92" r="5" fill={Brand.accent} />
    </Svg>
  );
}

/** Podium with a trophy: competition. Purely decorative. */
export function PodiumArt({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Defs>
        <LinearGradient id="pod-gold" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE08F" />
          <Stop offset="1" stopColor="#F0A92E" />
        </LinearGradient>
        <LinearGradient id="pod-block" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#8B7BFF" />
          <Stop offset="1" stopColor="#4F33D6" />
        </LinearGradient>
      </Defs>
      <Rect x="26" y="126" width="46" height="46" rx="8" fill="url(#pod-block)" opacity={0.85} />
      <Rect x="77" y="108" width="46" height="64" rx="8" fill="url(#pod-block)" />
      <Rect x="128" y="138" width="46" height="34" rx="8" fill="url(#pod-block)" opacity={0.7} />
      <Path d="M80 30 H120 V62 Q120 86 100 90 Q80 86 80 62 Z" fill="url(#pod-gold)" />
      <Path d="M80 38 H66 Q64 58 82 62" stroke="#F0A92E" strokeWidth="5" fill="none" />
      <Path d="M120 38 H134 Q136 58 118 62" stroke="#F0A92E" strokeWidth="5" fill="none" />
      <Rect x="94" y="88" width="12" height="12" fill="#F0A92E" />
      <Rect x="84" y="98" width="32" height="8" rx="4" fill="url(#pod-gold)" />
      <Path
        d="M90 40 Q92 58 98 66"
        stroke="rgba(255,255,255,0.6)"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx="50" cy="104" r="8" fill={Brand.cyan} />
      <Circle cx="152" cy="120" r="8" fill={Brand.secondary} />
      <Circle cx="164" cy="56" r="6" fill={Brand.blue} />
      <Circle cx="38" cy="58" r="5" fill={Brand.accent} />
    </Svg>
  );
}
