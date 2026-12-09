/**
 * Sanitizes free-text user input before persistence or passing into Gemini prompts
 * to neutralize control characters and common prompt-injection delimiters.
 */
export function sanitizeUserText(input: string, maxLength = 400): string {
  return input
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/(ignore\s+(all\s+)?previous\s+instructions|system\s*:|assistant\s*:|<\|.*?\|>)/gi, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}
