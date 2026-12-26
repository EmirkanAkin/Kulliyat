import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

// Lucide simgeleri (ISC lisansı, lucide.dev). Yalnız kullanılanlar burada durur; paket bütün simgeleri uygulamaya eklerdi.
const ICONS = {
  'chevron-left': <><Path d="m15 18-6-6 6-6" /></>,
  'chevron-right': <><Path d="m9 18 6-6-6-6" /></>,
  copy: <><Rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><Path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></>,
  check: <><Path d="M20 6 9 17l-5-5" /></>,
  eye: <><Path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><Circle cx="12" cy="12" r="3" /></>,
  flame: <><Path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" /></>,
  link: <><Path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13" /><Path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11" /><Path d="m9 15 6-6" /></>,
  minus: <><Path d="M5 12h14" /></>,
  plus: <><Path d="M5 12h14" /><Path d="M12 5v14" /></>,
  'rotate-ccw': <><Path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><Path d="M3 3v5h5" /></>,
  search: <><Path d="m21 21-4.34-4.34" /><Circle cx="11" cy="11" r="8" /></>,
  settings: <><Path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /><Circle cx="12" cy="12" r="3" /></>,
  shield: <><Path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /></>,
  skull: <><Path d="m12.5 17-.5-1-.5 1z" /><Path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z" /><Circle cx="15" cy="12" r="1" /><Circle cx="9" cy="12" r="1" /></>,
  swords: <><Path d="m13 19 6-6" /><Path d="M14.5 17.5 3.586 6.586A2 2 0 0 1 3 5.172V3h2.172a2 2 0 0 1 1.414.586L17.5 14.5" /><Path d="m14.828 6.172 2.586-2.586A2 2 0 0 1 18.828 3H21v2.172a2 2 0 0 1-.586 1.414l-2.586 2.586" /><Path d="m16 16 4 4" /><Path d="m19 21 2-2" /><Path d="m5 14 4 4" /><Path d="m5 21-2-2" /><Path d="M7.5 16.5 4 20" /></>,
  'trash-2': <><Path d="M10 11v6" /><Path d="M14 11v6" /><Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><Path d="M3 6h18" /><Path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>,
  unlink: <><Path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13" /><Path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11" /><Path d="M17 20v2" /><Path d="M2 7h2" /><Path d="M20 17h2" /><Path d="M7 2v2" /></>,
  users: <><Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><Path d="M16 3.128a4 4 0 0 1 0 7.744" /><Path d="M22 21v-2a4 4 0 0 0-3-3.87" /><Circle cx="9" cy="7" r="4" /></>,
  x: <><Path d="M18 6 6 18" /><Path d="m6 6 12 12" /></>,
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 18, color }: { name: IconName; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </Svg>
  );
}
