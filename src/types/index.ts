export interface User {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "EMPLOYEE";
  createdAt: string;
}

export type EntryType = "WORK" | "VACATION" | "SICK";

export interface TimeEntry {
  id: string;
  userId: string;
  date: string;
  type: EntryType;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  notes?: string | null;
  createdAt: string;
  user?: Pick<User, "name" | "email">;
}

export interface MonthFilter {
  month: number;
  year: number;
}
