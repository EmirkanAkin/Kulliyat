import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Lucide simgeleri (ISC lisansı, lucide.dev). Yalnız kullanılanlar burada durur; paket bütün simgeleri uygulamaya eklerdi.
const ICONS = {
  'bar-chart': <><Path d="M5 21v-6" /><Path d="M12 21V3" /><Path d="M19 21V9" /></>,
  'chevron-down': <><Path d="m6 9 6 6 6-6" /></>,
  'chevron-right': <><Path d="m9 18 6-6-6-6" /></>,
  copy: <><Rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><Path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></>,
  check: <><Path d="M20 6 9 17l-5-5" /></>,
  download: <><Path d="M12 15V3" /><Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><Path d="m7 10 5 5 5-5" /></>,
  eye: <><Path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><Circle cx="12" cy="12" r="3" /></>,
  link: <><Path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13" /><Path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11" /><Path d="m9 15 6-6" /></>,
  list: <><Path d="M3 5h.01" /><Path d="M3 12h.01" /><Path d="M3 19h.01" /><Path d="M8 5h13" /><Path d="M8 12h13" /><Path d="M8 19h13" /></>,
  pencil: <><Path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><Path d="m15 5 4 4" /></>,
  plus: <><Path d="M5 12h14" /><Path d="M12 5v14" /></>,
  undo: <><Path d="M9 14 4 9l5-5" /><Path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>,
  search: <><Path d="m21 21-4.34-4.34" /><Circle cx="11" cy="11" r="8" /></>,
  refresh: <><Path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><Path d="M21 3v5h-5" /><Path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><Path d="M8 16H3v5" /></>,
  settings: <><Path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /><Circle cx="12" cy="12" r="3" /></>,
  share: <><Circle cx="18" cy="5" r="3" /><Circle cx="6" cy="12" r="3" /><Circle cx="18" cy="19" r="3" /><Path d="m8.59 13.51 6.83 3.98" /><Path d="m15.41 6.51-6.82 3.98" /></>,
  skull: <><Path d="m12.5 17-.5-1-.5 1z" /><Path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z" /><Circle cx="15" cy="12" r="1" /><Circle cx="9" cy="12" r="1" /></>,
  sword: <><Path d="m11 19-6-6" /><Path d="m5 21-2-2" /><Path d="m8 16-4 4" /><Path d="M9.5 17.5 21 6V3h-3L6.5 14.5" /></>,
  'trash-2': <><Path d="M10 11v6" /><Path d="M14 11v6" /><Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><Path d="M3 6h18" /><Path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>,
  unlink: <><Path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13" /><Path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11" /><Path d="M17 20v2" /><Path d="M2 7h2" /><Path d="M20 17h2" /><Path d="M7 2v2" /></>,
  users: <><Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><Path d="M16 3.128a4 4 0 0 1 0 7.744" /><Path d="M22 21v-2a4 4 0 0 0-3-3.87" /><Circle cx="9" cy="7" r="4" /></>,
  x: <><Path d="M18 6 6 18" /><Path d="m6 6 12 12" /></>,
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 18, color, weight = 1.9 }: { name: IconName; size?: number; color: string; weight?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </Svg>
  );
}
