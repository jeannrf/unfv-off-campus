import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { cleanEvidence } from "./evidence";

const MB = 1024 * 1024;
const picture = (width = 40, height = 20) => sharp({ create: { width, height, channels: 3, background: "#c4401a" } });

describe("cleanEvidence", () => {
  it("accepts JPG, PNG and WEBP and always returns a new JPEG", async () => {
    for (const bytes of [await picture().jpeg().toBuffer(), await picture().png().toBuffer(), await picture().webp().toBuffer()]) {
      const r = await cleanEvidence(bytes, 4 * MB);
      if (!r.ok) throw new Error(r.reason);
      expect((await sharp(r.bytes).metadata()).format).toBe("jpeg");
      expect(r.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it("removes location, camera and any other metadata", async () => {
    const input = await picture().withExif({
      IFD0: { Make: "TelefonoSecreto", Artist: "Nombre Sintetico" },
      IFD3: { GPSLatitudeRef: "S", GPSLatitude: "12/1 3/1 0/1" },
    }).jpeg().toBuffer();
    expect(input.includes("TelefonoSecreto")).toBe(true);
    const r = await cleanEvidence(input, 4 * MB);
    if (!r.ok) throw new Error(r.reason);
    const meta = await sharp(r.bytes).metadata();
    expect([meta.exif, meta.xmp, meta.iptc]).toEqual([undefined, undefined, undefined]);
    expect(r.bytes.includes("TelefonoSecreto")).toBe(false);
  });

  it("drops anything appended to the picture", async () => {
    const input = Buffer.concat([await picture().jpeg().toBuffer(), Buffer.from("<script>alert(1)</script>MZ-payload")]);
    const r = await cleanEvidence(input, 4 * MB);
    if (!r.ok) throw new Error(r.reason);
    expect(r.bytes.includes("payload")).toBe(false);
  });

  it("keeps the picture upright", async () => {
    const r = await cleanEvidence(await picture(40, 20).withMetadata({ orientation: 6 }).jpeg().toBuffer(), 4 * MB);
    if (!r.ok) throw new Error(r.reason);
    expect(await sharp(r.bytes).metadata()).toMatchObject({ width: 20, height: 40 });
  });

  it("shrinks by area, also when rotated, so long screenshots keep their shape", async () => {
    for (const orientation of [1, 6]) {
      const r = await cleanEvidence(await picture(2000, 12000).withMetadata({ orientation }).jpeg().toBuffer(), 4 * MB);
      if (!r.ok) throw new Error(r.reason);
      const { width, height } = await sharp(r.bytes).metadata();
      expect(width * height).toBeLessThanOrEqual(16_100_000);
      expect(orientation === 1 ? height / width : width / height).toBeCloseTo(6, 1);
    }
  }, 20_000); // two 24 MP pictures: over the default 5 s on a busy machine

  it("rejects PDF, HTML, scripts and executables", async () => {
    for (const bytes of ["%PDF-1.4\n%%EOF", "<html><script>alert(1)</script></html>", "#!/bin/sh\nrm -rf /", "<svg xmlns='http://www.w3.org/2000/svg'/>", `MZ${"\0".repeat(200)}`]) {
      expect((await cleanEvidence(Buffer.from(bytes), 4 * MB)).ok).toBe(false);
    }
  });

  it("rejects broken, oversized and empty files, and pictures with too many pixels", async () => {
    const jpg = await picture().jpeg().toBuffer();
    expect((await cleanEvidence(jpg.subarray(0, 120), 4 * MB)).ok).toBe(false);
    expect((await cleanEvidence(jpg, 10)).ok).toBe(false);
    expect((await cleanEvidence(Buffer.alloc(0), 4 * MB)).ok).toBe(false);
    expect((await cleanEvidence(await picture(9000, 9000).png().toBuffer(), 4 * MB)).ok).toBe(false);
  }, 20000);
});

describe("audio", () => {
  const frame = () => Buffer.concat([Buffer.from([0xff, 0xf3, 0x48, 0xc4]), Buffer.alloc(140, 7)]);

  it("accepts the exact MP3 the form produces", async () => {
    const input = Buffer.concat([frame(), frame(), frame()]);
    expect(await cleanEvidence(input, 4 * MB)).toMatchObject({ ok: true, kind: "audio", mime: "audio/mpeg", ext: "mp3" });
  });

  it("rejects tags, appended data and other formats", async () => {
    const good = Buffer.concat([frame(), frame()]);
    const other = Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0x64]), Buffer.alloc(413)]);
    const smuggled = Buffer.concat([good, Buffer.from("<script>").subarray(0, 8), Buffer.alloc(136)]);
    for (const input of [Buffer.concat([Buffer.from("ID3\x04\0\0\0\0\0\0"), good]), Buffer.concat([good, Buffer.from("MZ")]), smuggled, other]) {
      expect((await cleanEvidence(input, 4 * MB)).ok).toBe(false);
    }
  });
});
