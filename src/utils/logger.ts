type LogLevel = "quiet" | "normal" | "verbose";

let logLevel: LogLevel = "normal";

export function setLogLevel(level: LogLevel): void {
  logLevel = level;
}

export function log(message: string): void {
  if (logLevel !== "quiet") {
    console.log(message);
  }
}

export function verbose(message: string): void {
  if (logLevel === "verbose") {
    console.log(`[verbose] ${message}`);
  }
}

export function error(message: string): void {
  console.error(`Error: ${message}`);
}

export function warn(message: string): void {
  if (logLevel !== "quiet") {
    console.warn(`Warning: ${message}`);
  }
}

export function success(message: string): void {
  if (logLevel !== "quiet") {
    console.log(`✓ ${message}`);
  }
}