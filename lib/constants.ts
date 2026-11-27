export const LEAGUE_PRESETS = [
  { name: 'UEFA Champions League', phases: ['Group Stage', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'] },
  { name: 'UEFA Europa League', phases: ['Group Stage', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'] },
  { name: 'UEFA Conference League', phases: ['Group Stage', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'] },
  { name: 'Paulistao', phases: ['Group Stage', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'] },
  { name: 'Premier League', phases: null },
  { name: 'La Liga', phases: null },
  { name: 'Serie A', phases: null },
  { name: 'Bundesliga', phases: null },
  { name: 'Ligue 1', phases: null },
  { name: 'Copa Libertadores', phases: ['Group Stage', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'] },
  { name: 'Copa Sudamericana', phases: ['Group Stage', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'] },
] as const;

export const DEFAULT_REGIONS = ['BRAZIL', 'MEXICO', 'UK'] as const;
export const EXTRA_REGIONS = ['LATAM', 'IBERIA', 'SPAIN', 'ARGENTINA'] as const;

export const INFLOW_BASE_URL = 'https://inflow.eurosport.com/program/';
