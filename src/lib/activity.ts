import { prisma } from "./db";

export type ActivityAction =
  | "LOGIN"
  | "ENTRY_CREATED"
  | "ENTRY_UPDATED"
  | "PASSWORD_CHANGED"
  | "PASSWORD_RESET";

export async function logActivity(
  userId: string,
  action: ActivityAction,
  details?: Record<string, unknown>
) {
  try {
    await prisma.activityLog.create({
      data: {
        userId,
        action,
        details: details ? JSON.stringify(details) : null,
      },
    });
  } catch {
    // Logging darf den Hauptfluss nie unterbrechen
  }
}
