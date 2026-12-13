// Domain types shared across modules.

export interface Vacation {
  id: string;
  name: string;
  start: string;
  end: string;
}

export interface Config {
  schoolStart: string;
  schoolEnd: string;
  vacations: Vacation[];
}

export interface LogItem {
  date: string;
  hours: number;
}

export type TabId = "summary" | "log" | "vacations";

export interface AppState {
  activeTab: TabId;
  summaryHours: number;
  logs: LogItem[];
  schoolStart: string;
  schoolEnd: string;
  vacations: Vacation[];
}

export interface ActiveDay {
  utc: number;
  iso: string;
  weight: number;
}

export interface Calendar {
  sUTC: number;
  eUTC: number;
  totalActive: number;
  activeDays: ActiveDay[];
  activeSet: Set<string>;
  weekStarts: number[];
  months: Array<{ name: string; startAct: number; endAct: number }>;
  collapsed: Array<{ name: string; pos: number }>;
  tISO: string;
  tUTC: number;
  elapsed: number;
}

export interface Prediction {
  hasData: boolean;
  totalLogged: number;
  obsDays?: number;
  remDays?: number;
  dailyRate?: number;
  expected?: number;
  linear?: number;
  upper85?: number;
  lower85?: number;
  hitDate?: string | null;
  /** Estimated end-of-year date used for chart visualization. */
  estimateDate?: string | null;
}
