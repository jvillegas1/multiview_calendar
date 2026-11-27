export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

export interface Competition {
  id: string;
  name: string;
  phase: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Box {
  id: string;
  boxNumber: number;
  source: string | null;
  game: string | null;
  inflowId: string | null;
  mobiiId: string | null;
  windowId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Window {
  id: string;
  region: string;
  startTime: string | null;
  endTime: string | null;
  multiviewOutput: string | null;
  noMultiview: boolean;
  dayId: string;
  boxes: Box[];
  createdAt: string;
  updatedAt: string;
}

export interface Day {
  id: string;
  dayNumber: number;
  title: string | null;
  date: string;
  matchdayId: string;
  windows: Window[];
  createdAt: string;
  updatedAt: string;
}

export interface Matchday {
  id: string;
  number: number;
  competitionId: string;
  competition: Competition;
  days: Day[];
  createdAt: string;
  updatedAt: string;
}
