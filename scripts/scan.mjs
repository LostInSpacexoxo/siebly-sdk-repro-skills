// Treat matching text as sensitive. Never print the matching substring or its context.
const blocked = [
  /(?:^|[^\w./-])\/(?:home|Users|root|tmp|private|var|workspace|workspaces|mnt|opt|Volumes|srv|builds|data)(?:\/|\b)/i,
  /(?:file:\/\/|[a-z]:[\\/](?!\/)|\\\\[\w.-]+\\)/i,
  /-----BEGIN [\w ]*PRIVATE KEY-----/,
  /\b(?:gh[pousr]_|github_pat_|npm_|sk-|AKIA|ASIA|xox[baprs]-)[\w-]{12,}/,
  /\bBearer\s+[\w.+=/-]+/i,
  /https?:\/\/[^/\s]+:[^/\s]+@/i,
  /(?:api[_-]?key|secret|pass(?:word|phrase)|token|authorization|signature|private[_-]?key)["']?\s*[:=]\s*["']?[^\s"',}]+/i,
];

export function sensitive(text) {
  return blocked.some((pattern) => pattern.test(text));
}
