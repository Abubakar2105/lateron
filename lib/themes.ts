export interface ThemeType {
    id: string;
    name: string;
    style: string;
}

export const FONT_VARIABLES = `
--font-sans: "Plus Jakarta Sans";
--font-heading: "Space Grotesk";
--font-serif: "Playfair Display";
--font-mono: "JetBrains Mono";
`;

export const BASE_VARIABLES = `
${FONT_VARIABLES}
--shadow-2xs: 0 0 #0000;
--shadow-xs: 0 1px 2px 0 rgb(0 0 0 / 0.05);
--shadow-sm: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
--shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
--shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);

--tracking-tighter: -0.05em;
--tracking-tight: -0.025em;
--tracking-normal: 0em;
--tracking-wide: 0.025em;
--tracking-wider: 0.05em;
--tracking-widest: 0.1em;
`;

export const OCEAN_BREEZE_THEME = `
--background: #fff;
--foreground: #111827;
--card: #ffffff;
--card-foreground: #111827;
--popover: #ffffff;
--popover-foreground: #111827;
--primary: #3b82f6;
--primary-rgb: 59, 130, 246;
--primary-foreground: #ffffff;
--secondary: #e5e7eb;
--secondary-foreground: #1f2937;
--accent: #dbeafe;
--accent-foreground: #1e293b;
--muted: #f3f4f6;
--muted-foreground: #6b7280;
--destructive: #ef4444;
--border: #e5e7eb;
--input: #e5e7eb;
--ring: #3b82f6;
--radius: 0.75rem;
--chart-1: #3b82f6; 
--chart-2: #10b981; 
--chart-3: #f59e0b; 
--chart-4: #8b5cf6; 
--chart-5: #ec4899; 
`;

export const NETFLIX_COLOR_THEME = `
--background: #141414;
--foreground: #ffffff;
--card: #1f1f1f;
--card-foreground: #ffffff;
--popover: #1f1f1f;
--popover-foreground: #ffffff;
--primary: #e50914;
--primary-rgb: 229, 9, 20;
--primary-foreground: #ffffff;
--secondary: #2d2d2d;
--secondary-foreground: #ffffff;
--accent: #e50914;
--accent-foreground: #ffffff;
--muted: #2d2d2d;
--muted-foreground: #a3a3a3;
--destructive: #dc2626;
--border: #3d3d3d;
--input: #3d3d3d;
--ring: #e50914;
--radius: 0.25rem;
--chart-1: #e50914; 
--chart-2: #b81d24; 
--chart-3: #ff6b6b; 
--chart-4: #ffffff; 
--chart-5: #a3a3a3; 
`;

export const ACID_LIME_THEME = `
--background: #09090b;
--foreground: #fafafa;
--card: #18181b;
--card-foreground: #fafafa;
--popover: #18181b;
--popover-foreground: #fafafa;
--primary: #d9f99d;
--primary-rgb: 217, 249, 157;
--primary-foreground: #1a2e05;
--secondary: #27272a;
--secondary-foreground: #fafafa;
--muted: #27272a;
--muted-foreground: #a1a1aa;
--accent: #27272a;
--accent-foreground: #fafafa;
--destructive: #ef4444;
--border: #27272a;
--input: #27272a;
--ring: #d9f99d;
--radius: 1.0rem;
--chart-1: #d9f99d; 
--chart-2: #22d3ee; 
--chart-3: #f472b6; 
--chart-4: #a78bfa; 
--chart-5: #fb923c; 
`;

// ─── NEW THEMES ─────────────────────────────────────────────

export const MIDNIGHT_PURPLE_THEME = `
--background: #0f0c15;
--foreground: #f8fafc;
--card: #1a1625;
--card-foreground: #f8fafc;
--popover: #1a1625;
--popover-foreground: #f8fafc;
--primary: #a855f7;
--primary-rgb: 168, 85, 247;
--primary-foreground: #ffffff;
--secondary: #231e2e;
--secondary-foreground: #f8fafc;
--accent: #7c3aed;
--accent-foreground: #ffffff;
--muted: #231e2e;
--muted-foreground: #94a3b8;
--destructive: #ef4444;
--border: #2d2640;
--input: #2d2640;
--ring: #a855f7;
--radius: 0.625rem;
--chart-1: #a855f7;
--chart-2: #ec4899;
--chart-3: #8b5cf6;
--chart-4: #06b6d4;
--chart-5: #f59e0b;
`;

export const FOREST_MOSS_THEME = `
--background: #fafaf9;
--foreground: #1c1917;
--card: #ffffff;
--card-foreground: #1c1917;
--popover: #ffffff;
--popover-foreground: #1c1917;
--primary: #15803d;
--primary-rgb: 21, 128, 61;
--primary-foreground: #ffffff;
--secondary: #f5f5f4;
--secondary-foreground: #44403c;
--accent: #dcfce7;
--accent-foreground: #14532d;
--muted: #f5f5f4;
--muted-foreground: #78716c;
--destructive: #dc2626;
--border: #e7e5e4;
--input: #e7e5e4;
--ring: #15803d;
--radius: 0.5rem;
--chart-1: #15803d;
--chart-2: #ca8a04;
--chart-3: #0369a1;
--chart-4: #be123c;
--chart-5: #7c3aed;
`;

export const SUNSET_WARM_THEME = `
--background: #fff7ed;
--foreground: #431407;
--card: #ffffff;
--card-foreground: #431407;
--popover: #ffffff;
--popover-foreground: #431407;
--primary: #ea580c;
--primary-rgb: 234, 88, 12;
--primary-foreground: #ffffff;
--secondary: #ffedd5;
--secondary-foreground: #7c2d12;
--accent: #fed7aa;
--accent-foreground: #7c2d12;
--muted: #ffedd5;
--muted-foreground: #9a3412;
--destructive: #dc2626;
--border: #fed7aa;
--input: #fed7aa;
--ring: #ea580c;
--radius: 0.875rem;
--chart-1: #ea580c;
--chart-2: #db2777;
--chart-3: #7c3aed;
--chart-4: #059669;
--chart-5: #d97706;
`;

export const ARCTIC_FROST_THEME = `
--background: #f8fafc;
--foreground: #0f172a;
--card: #ffffff;
--card-foreground: #0f172a;
--popover: #ffffff;
--popover-foreground: #0f172a;
--primary: #0ea5e9;
--primary-rgb: 14, 165, 233;
--primary-foreground: #ffffff;
--secondary: #e2e8f0;
--secondary-foreground: #334155;
--accent: #e0f2fe;
--accent-foreground: #0c4a6e;
--muted: #f1f5f9;
--muted-foreground: #64748b;
--destructive: #ef4444;
--border: #cbd5e1;
--input: #cbd5e1;
--ring: #0ea5e9;
--radius: 0.5rem;
--chart-1: #0ea5e9;
--chart-2: #6366f1;
--chart-3: #10b981;
--chart-4: #f59e0b;
--chart-5: #ec4899;
`;

export const ROSE_GOLD_THEME = `
--background: #fff1f2;
--foreground: #881337;
--card: #ffffff;
--card-foreground: #881337;
--popover: #ffffff;
--popover-foreground: #881337;
--primary: #e11d48;
--primary-rgb: 225, 29, 72;
--primary-foreground: #ffffff;
--secondary: #ffe4e6;
--secondary-foreground: #9f1239;
--accent: #fecdd3;
--accent-foreground: #9f1239;
--muted: #ffe4e6;
--muted-foreground: #be123c;
--destructive: #991b1b;
--border: #fecdd3;
--input: #fecdd3;
--ring: #e11d48;
--radius: 1.0rem;
--chart-1: #e11d48;
--chart-2: #f59e0b;
--chart-3: #8b5cf6;
--chart-4: #06b6d4;
--chart-5: #10b981;
`;

export const CYBER_NEON_THEME = `
--background: #050505;
--foreground: #e0e0e0;
--card: #0a0a0a;
--card-foreground: #e0e0e0;
--popover: #0a0a0a;
--popover-foreground: #e0e0e0;
--primary: #00f0ff;
--primary-rgb: 0, 240, 255;
--primary-foreground: #000000;
--secondary: #1a1a1a;
--secondary-foreground: #e0e0e0;
--accent: #ff00ff;
--accent-foreground: #ffffff;
--muted: #1a1a1a;
--muted-foreground: #888888;
--destructive: #ff0040;
--border: #222222;
--input: #222222;
--ring: #00f0ff;
--radius: 0.125rem;
--chart-1: #00f0ff;
--chart-2: #ff00ff;
--chart-3: #39ff14;
--chart-4: #ffea00;
--chart-5: #ff0040;
`;

export const CREAM_MINIMAL_THEME = `
--background: #faf9f6;
--foreground: #2d2a26;
--card: #ffffff;
--card-foreground: #2d2a26;
--popover: #ffffff;
--popover-foreground: #2d2a26;
--primary: #2d2a26;
--primary-rgb: 45, 42, 38;
--primary-foreground: #faf9f6;
--secondary: #f0efea;
--secondary-foreground: #5c5855;
--accent: #e8e6e1;
--accent-foreground: #2d2a26;
--muted: #f0efea;
--muted-foreground: #8c8680;
--destructive: #b91c1c;
--border: #e8e6e1;
--input: #e8e6e1;
--ring: #2d2a26;
--radius: 0.25rem;
--chart-1: #2d2a26;
--chart-2: #78716c;
--chart-3: #a8a29e;
--chart-4: #d6d3d1;
--chart-5: #44403c;
`;

export const SAHARA_DUNE_THEME = `
--background: #fefce8;
--foreground: #422006;
--card: #ffffff;
--card-foreground: #422006;
--popover: #ffffff;
--popover-foreground: #422006;
--primary: #b45309;
--primary-rgb: 180, 83, 9;
--primary-foreground: #ffffff;
--secondary: #fef3c7;
--secondary-foreground: #78350f;
--accent: #fde68a;
--accent-foreground: #78350f;
--muted: #fef3c7;
--muted-foreground: #a16207;
--destructive: #dc2626;
--border: #fde68a;
--input: #fde68a;
--ring: #b45309;
--radius: 0.75rem;
--chart-1: #b45309;
--chart-2: #15803d;
--chart-3: #be123c;
--chart-4: #4338ca;
--chart-5: #0e7490;
`;

export const THEME_LIST: ThemeType[] = [
    { id: "ocean-breeze", name: "Ocean Breeze", style: OCEAN_BREEZE_THEME },
    { id: "netflix", name: "Netflix", style: NETFLIX_COLOR_THEME },
    { id: "acid-lime", name: "Acid Lime", style: ACID_LIME_THEME },
    { id: "midnight-purple", name: "Midnight Purple", style: MIDNIGHT_PURPLE_THEME },
    { id: "forest-moss", name: "Forest Moss", style: FOREST_MOSS_THEME },
    { id: "sunset-warm", name: "Sunset Warm", style: SUNSET_WARM_THEME },
    { id: "arctic-frost", name: "Arctic Frost", style: ARCTIC_FROST_THEME },
    { id: "rose-gold", name: "Rose Gold", style: ROSE_GOLD_THEME },
    { id: "cyber-neon", name: "Cyber Neon", style: CYBER_NEON_THEME },
    { id: "cream-minimal", name: "Cream Minimal", style: CREAM_MINIMAL_THEME },
    { id: "sahara-dune", name: "Sahara Dune", style: SAHARA_DUNE_THEME },
];

export function parseThemeColors(style: string) {
    const colors: Record<string, string> = {};
    const matches = style.matchAll(/--([a-z-]+):\s*([^;]+)/g);
    for (const match of matches) colors[match[1]] = match[2].trim();
    return colors;
}