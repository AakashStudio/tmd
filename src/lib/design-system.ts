/**
 * ============================================================================
 * TMD - REDWOOD DARK DESIGN SYSTEM
 * Clean Architectural Curves (6px - 12px), Oracle Sans Hierarchy, Warm Charcoal
 * ============================================================================
 */

export const REDWOOD_TOKENS = {
  name: "TMD Redwood Dark Design System",
  version: "2.0.0",

  colors: {
    primary: {
      bumble: "#FFC629",
      amber: "#F59E0B",
      metallic: "#D4AF37",
      light: "#FFE382",
      glow: "rgba(255, 198, 41, 0.20)",
    },

    gradients: {
      goldPrimary: "bg-[#FFC629]",
      goldMetallic: "bg-gradient-to-tr from-[#D49B27] to-[#FFC629]",
      goldSubtle: "bg-[#FFC629]/12",
      goldBorder: "border border-[#FFC629]/40",
    },

    background: {
      canvas: "#121110",
      surface: "#191816",
      surfaceElevated: "#22201d",
      surfaceActive: "#2b2824",
      surfaceInput: "#141311",
    },

    border: {
      subtle: "#262420",
      card: "#2e2c28",
      active: "#FFC629",
      goldGlow: "border-[#FFC629]/45",
    },

    text: {
      primary: "#F5F4F2",
      secondary: "#C9C6C1",
      muted: "#959088",
      gold: "#FFC629",
      goldDark: "#121110",
      error: "#EF4444",
      success: "#10B981",
    },
  },

  components: {
    buttonPrimary:
      "bg-[#FFC629] hover:bg-[#F5BA18] active:scale-[0.99] text-[#121110] font-bold shadow-sm transition rounded-lg select-none",
    buttonSecondary:
      "bg-[#22201d] hover:bg-[#2b2824] border border-[#35322d] text-[#F5F4F2] font-semibold active:scale-[0.99] transition rounded-lg select-none",
    card:
      "bg-[#191816] border border-[#2e2c28] rounded-xl shadow-sm",
    chipSelected:
      "bg-[#FFC629] text-[#121110] font-bold border border-[#FFC629] rounded-md",
    chipUnselected:
      "bg-[#191816] text-[#C9C6C1] border border-[#2e2c28] hover:border-[#44403a] rounded-md",
    input:
      "bg-[#141311] border border-[#322f2b] text-[#F5F4F2] rounded-lg focus:outline-none focus:border-[#FFC629] focus:ring-1 focus:ring-[#FFC629]/30 placeholder:text-[#7a756d] transition",
  },
} as const;

export const AURA_TOKENS = REDWOOD_TOKENS;
export type AuraTokens = typeof REDWOOD_TOKENS;
