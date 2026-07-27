import { describe, expect, it } from "vitest";
import { hashDemoStudentPassword, verifyDemoStudentPassword } from "@/lib/demo-password-core";

describe("demo student password hashing", () => {
  it("accepts the original password and rejects a different password", async () => {
    const hash = await hashDemoStudentPassword("Güçlü-Tanıtım-Parolası!42");
    await expect(verifyDemoStudentPassword("Güçlü-Tanıtım-Parolası!42", hash)).resolves.toBe(true);
    await expect(verifyDemoStudentPassword("Yanlış-Parola!42", hash)).resolves.toBe(false);
  });

  it("rejects malformed hashes without throwing", async () => {
    await expect(verifyDemoStudentPassword("Bir-Parola!42", "not-a-valid-hash")).resolves.toBe(false);
  });
});
