import { describe, it, expect } from "vitest";
import { detectImageType } from "../src/utils/detectImageType.js";

const pad = (bytes) => Buffer.concat([Buffer.from(bytes), Buffer.alloc(16)]);

describe("detectImageType", () => {
  it("detects JPEG", () => {
    expect(detectImageType(pad([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
  });
  it("detects PNG", () => {
    expect(detectImageType(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
  });
  it("detects WebP", () => {
    const b = Buffer.alloc(16);
    b.write("RIFF", 0, "ascii");
    b.write("WEBP", 8, "ascii");
    expect(detectImageType(b)).toBe("image/webp");
  });
  it("detects HEIC", () => {
    const b = Buffer.alloc(16);
    b.write("ftyp", 4, "ascii");
    b.write("heic", 8, "ascii");
    expect(detectImageType(b)).toBe("image/heic");
  });
  it("rejects a Windows executable", () => {
    expect(detectImageType(pad([0x4d, 0x5a, 0x90, 0x00]))).toBeNull();
  });
  it("rejects text pretending to be an image", () => {
    expect(detectImageType(Buffer.from("<script>alert(1)</script>"))).toBeNull();
  });
  it("rejects an empty or tiny buffer", () => {
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
    expect(detectImageType(Buffer.from([0xff, 0xd8]))).toBeNull();
  });
});