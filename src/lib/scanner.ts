import "server-only";
import { Socket } from "node:net";

export type ScanResult = "clean" | "infected" | "error" | "unavailable";

/**
 * Streams a buffer to a clamd daemon using the INSTREAM command.
 * Returns "unavailable" when no scanner is configured: the file then stays in
 * quarantine (scan_status = pending) and cannot be downloaded.
 */
export function scanWithClamd(bytes: Buffer, cfg: { host: string; port: number } | null, timeoutMs = 15000): Promise<ScanResult> {
  if (!cfg) return Promise.resolve("unavailable");
  return new Promise((resolve) => {
    const socket = new Socket();
    let reply = "";
    const done = (r: ScanResult) => {
      socket.destroy();
      resolve(r);
    };
    socket.setTimeout(timeoutMs, () => done("error"));
    socket.on("error", () => done("error"));
    socket.on("data", (d) => (reply += d.toString()));
    socket.on("end", () => {
      if (/: OK\0?\s*$/.test(reply)) done("clean");
      else if (/FOUND\0?\s*$/.test(reply)) done("infected");
      else done("error");
    });
    socket.connect(cfg.port, cfg.host, () => {
      socket.write("zINSTREAM\0");
      const CHUNK = 64 * 1024;
      for (let i = 0; i < bytes.length; i += CHUNK) {
        const part = bytes.subarray(i, i + CHUNK);
        const len = Buffer.alloc(4);
        len.writeUInt32BE(part.length);
        socket.write(len);
        socket.write(part);
      }
      socket.write(Buffer.alloc(4)); // zero-length chunk terminates the stream
    });
  });
}
