const MAX_REDACTED_MESSAGE = 160;

export function redactErrorMessage(message: string) {
  return message
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "<email>")
    .replace(/\b[a-z][\w+.-]*:\/\/\S+/gi, "<url>")
    .replace(/(["'`])[^"'`]*\1/g, "<text>")
    .replace(/\d{3,}/g, "<number>")
    .slice(0, MAX_REDACTED_MESSAGE);
}
