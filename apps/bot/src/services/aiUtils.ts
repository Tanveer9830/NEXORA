export type ConversationMessage = { role: "user" | "assistant"; content: string };

export function normalizeHistory(value: unknown): ConversationMessage[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): ConversationMessage[] => {
    if (!entry || typeof entry !== "object") return [];
    const row = entry as Record<string, unknown>;
    if ((row.role !== "user" && row.role !== "assistant") || typeof row.content !== "string") return [];
    return [{ role: row.role, content: row.content.slice(0, 3000) }];
  }).slice(-10);
}

export function utcDayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function safeDiscordText(text: string): string {
  return text.replace(/\u0000/g, "").trim().slice(0, 1900);
}
