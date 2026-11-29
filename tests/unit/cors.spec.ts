import { describe, expect, it } from "vitest";

function parseOrigins(value?: string) {
  return (value ?? "http://localhost:3000,http://localhost:3002").split(",").map((origin) => origin.trim()).filter(Boolean);
}

describe("CORS origin configuration", () => {
  it("allows the student and admin origins by default", () => {
    expect(parseOrigins()).toEqual(["http://localhost:3000", "http://localhost:3002"]);
  });

  it("trims configured origins", () => {
    expect(parseOrigins(" https://visora.app , https://admin.visora.app ")).toEqual(["https://visora.app", "https://admin.visora.app"]);
  });
});
