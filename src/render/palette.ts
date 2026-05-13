export type CharacterKey =
  | "honey"      // 꿀약과 — primary, signature character
  | "sesame"     // 흑임자
  | "jujube"     // 대추
  | "pine"       // 잣
  | "cinnamon"   // 계피
  | "yuja"       // 유자
  | "plain";     // 약과 plain

export interface BlockColor {
  fill: string;
  lattice: string;
  border: string;
  glow: string;
}

export const CHAR_PALETTE: Readonly<Record<CharacterKey, BlockColor>> = {
  honey: {
    fill: "#E8B86D",
    lattice: "#A0763A",
    border: "#7A5424",
    glow: "#FFE6A8",
  },
  sesame: {
    fill: "#2C1810",
    lattice: "#1A0E08",
    border: "#0D0704",
    glow: "#5A3920",
  },
  jujube: {
    fill: "#8B2C1F",
    lattice: "#5C1D14",
    border: "#3D130D",
    glow: "#C04638",
  },
  pine: {
    fill: "#FFF8DC",
    lattice: "#D4CFB0",
    border: "#A8A08B",
    glow: "#FFFAE8",
  },
  cinnamon: {
    fill: "#A0522D",
    lattice: "#6B361E",
    border: "#472413",
    glow: "#C77849",
  },
  yuja: {
    fill: "#F2C94C",
    lattice: "#B89132",
    border: "#7C601F",
    glow: "#FFE08A",
  },
  plain: {
    fill: "#D4A574",
    lattice: "#9C7A52",
    border: "#6B5239",
    glow: "#E8C39E",
  },
} as const;

export const UI_PALETTE: {
  readonly background: string;
  readonly empty: string;
  readonly grid: string;
  readonly ghost: string;
  readonly text: string;
} = {
  background: "#2B2118",
  empty: "#3A2D22",
  grid: "#4A3A2B",
  ghost: "#F5E6D3",
  text: "#F5E6D3",
} as const;
