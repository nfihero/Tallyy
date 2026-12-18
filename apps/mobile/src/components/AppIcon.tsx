import { SymbolView, type SFSymbol } from "expo-symbols";
import React from "react";
import { Platform } from "react-native";
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect } from "react-native-svg";

export type AppIconName =
  | "camera"
  | "mic"
  | "receipt"
  | "layers"
  | "plus"
  | "minus"
  | "check"
  | "lock"
  | "mail"
  | "chat"
  | "photo"
  | "clock"
  | "send"
  | "trash"
  | "edit"
  | "dollar"
  | "spark";

const SF_MAP: Record<AppIconName, SFSymbol> = {
  camera: "camera",
  mic: "mic",
  receipt: "doc.text",
  layers: "square.stack.3d.up",
  plus: "plus",
  minus: "minus",
  check: "checkmark",
  lock: "lock",
  mail: "envelope",
  chat: "bubble.left",
  photo: "photo",
  clock: "clock",
  send: "paperplane",
  trash: "trash",
  edit: "pencil",
  dollar: "dollarsign.circle",
  spark: "sparkles"
};

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color: string;
}

/**
 * Cross-platform icon component:
 * - iOS: Native SF Symbols (expo-symbols)
 * - Android / Web: Crisp 1.75px-stroke SVG vectors (react-native-svg)
 */
export function AppIcon({ name, size = 16, color }: AppIconProps) {
  if (Platform.OS === "ios") {
    return (
      <SymbolView
        name={SF_MAP[name]}
        tintColor={color}
        size={size}
        weight="semibold"
        resizeMode="scaleAspectFit"
      />
    );
  }

  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none" as const
  };

  switch (name) {
    case "camera":
      return (
        <Svg {...common}>
          <Path
            d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
            stroke={color}
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx="12" cy="13" r="4" stroke={color} strokeWidth={1.75} />
        </Svg>
      );
    case "mic":
      return (
        <Svg {...common}>
          <Path
            d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"
            stroke={color}
            strokeWidth={1.75}
          />
          <Path d="M19 10v2a7 7 0 0 1-14 0v-2" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="12" y1="19" x2="12" y2="23" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case "receipt":
      return (
        <Svg {...common}>
          <Path
            d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"
            stroke={color}
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
          <Line x1="8" y1="8" x2="16" y2="8" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="8" y1="12" x2="16" y2="12" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="8" y1="16" x2="13" y2="16" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case "layers":
      return (
        <Svg {...common}>
          <Rect x="3" y="7" width="13" height="13" rx="2" stroke={color} strokeWidth={1.75} />
          <Path d="M8 7V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" stroke={color} strokeWidth={1.75} />
        </Svg>
      );
    case "plus":
      return (
        <Svg {...common}>
          <Line x1="12" y1="5" x2="12" y2="19" stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Line x1="5" y1="12" x2="19" y2="12" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "minus":
      return (
        <Svg {...common}>
          <Line x1="5" y1="12" x2="19" y2="12" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "check":
      return (
        <Svg {...common}>
          <Polyline points="20 6 9 17 4 12" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "lock":
      return (
        <Svg {...common}>
          <Rect x="3" y="11" width="18" height="11" rx="2" stroke={color} strokeWidth={1.75} />
          <Path d="M7 11V7a5 5 0 0 1 10 0v4" stroke={color} strokeWidth={1.75} />
        </Svg>
      );
    case "mail":
      return (
        <Svg {...common}>
          <Rect x="2" y="4" width="20" height="16" rx="2" stroke={color} strokeWidth={1.75} />
          <Path d="m22 7-10 6L2 7" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "chat":
      return (
        <Svg {...common}>
          <Path
            d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
            stroke={color}
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
        </Svg>
      );
    case "photo":
      return (
        <Svg {...common}>
          <Rect x="3" y="3" width="18" height="18" rx="2" stroke={color} strokeWidth={1.75} />
          <Circle cx="8.5" cy="8.5" r="1.5" stroke={color} strokeWidth={1.75} />
          <Path d="m21 15-5-5L5 21" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "clock":
      return (
        <Svg {...common}>
          <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={1.75} />
          <Polyline points="12 7 12 12 15 14" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case "send":
      return (
        <Svg {...common}>
          <Line x1="22" y1="2" x2="11" y2="13" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
          <Polygon points="22 2 15 22 11 13 2 9 22 2" stroke={color} strokeWidth={1.75} strokeLinejoin="round" />
        </Svg>
      );
    case "trash":
      return (
        <Svg {...common}>
          <Polyline points="3 6 5 6 21 6" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
          <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke={color} strokeWidth={1.75} />
        </Svg>
      );
    case "edit":
      return (
        <Svg {...common}>
          <Path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" stroke={color} strokeWidth={1.75} strokeLinejoin="round" />
        </Svg>
      );
    case "dollar":
      return (
        <Svg {...common}>
          <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={1.75} />
          <Path d="M14.5 9.5a2.5 2.5 0 0 0-5 0c0 2 5 2 5 4a2.5 2.5 0 0 1-5 0" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="12" y1="6.5" x2="12" y2="17.5" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case "spark":
      return (
        <Svg {...common}>
          <Path
            d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6L12 3z"
            stroke={color}
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
        </Svg>
      );
  }
}
