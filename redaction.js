// Reject the whole record. Partial masking can leave related secrets behind.
const credentials = [
  /-----BEGIN [^\n]*PRIVATE KEY-----/i,
  /(?:password|api[ _-]?key|secret|token|authorization)["']?\s*[:=]\s*\S/i,
  /(?:passwd|pwd|api key|credential|private.key|cookie)["']?\s*[:=]/i,
  /(?:password|api[ _-]?key|token|secret)\s+(?:is\s+)?["']?\S{8,}/i,
  /(?:bearer|basic)\s+[\w.+/=-]{8,}/i,
  /:\/\/[^/\s:]+:[^/\s]+@/,
  /(?:AKIA|ASIA)[A-Z0-9]{16}/i,
  /\b(?:sk-|gh[pousr]_|github_pat_|xox[baprs]-|glpat-)\S+/i,
  /\bAIza[\w-]{35}/i,
  /\beyJ[\w-]{8,}\.[\w-]+\.[\w-]+/i
];

export function sensitiveName(name) {
  return /password|credential|secret|api[ _-]?key|private[ _-]?key|token|^auth(?:[._-]|$)|id_rsa|id_ed25519|\.env|\.pem|\.key|\.pfx/i.test(name);
}

export function containsCredential(value) {
  return credentials.some(pattern => pattern.test(value));
}

// Local imports retain control characters for review. Never send them as context.
export function blockedContext(value) {
  return /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\ufffd]/.test(value) ||
    containsCredential(value);
}
