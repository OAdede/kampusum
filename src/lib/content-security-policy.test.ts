import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy } from "@/lib/content-security-policy";

describe("content security policy", () => {
  it("enforces a nonce-based production policy without development-only eval", () => {
    const policy = buildContentSecurityPolicy("test-nonce", { development: false });

    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("script-src 'self' 'nonce-test-nonce' 'strict-dynamic'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("base-uri 'self'");
    expect(policy).toContain("form-action 'self'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("upgrade-insecure-requests");
    expect(policy).not.toContain("'unsafe-eval'");
  });

  it("allows eval only for the Next.js development runtime", () => {
    const policy = buildContentSecurityPolicy("development-nonce", {
      development: true,
    });

    expect(policy).toContain("'nonce-development-nonce'");
    expect(policy).toContain("'unsafe-eval'");
    expect(policy).not.toContain("upgrade-insecure-requests");
  });
});
