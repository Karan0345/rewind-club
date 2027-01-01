import Svg, { Path } from "react-native-svg"

const PATHS = {
  home: "M3.5 10.5 12 3.5l8.500 7V20.500h-5.500v-6h-6v6h-5.500Z",
  shop: "M8 6a4 4 0 1 1 4 4v2M12 12 3 18.500h18Z",
  bag: "M4.500 8h15l1 12.500h-17zM8.500 8V6.500a3.500 3.500 0 0 1 7 0V8",
  more: "M4 7h16M4 12h16M4 17h16",
  search: "M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13ZM15.500 15.500l5 5",
  share: "M12 15V4M8 7.500 12 3.500l4 4M5 12v8.500h14V12",
  next: "m9 5 7 7-7 7",
}
export type IconName = keyof typeof PATHS
export const Icon = ({ name, color, size = 25 }: { name: IconName; color: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={PATHS[name]} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /></Svg>
)
