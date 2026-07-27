import { hashDemoStudentPassword } from "../src/lib/demo-password-core";

const password = process.argv[2];
if (!password || password.length < 12) {
  throw new Error(
    "Usage: npm run demo:hash-password -- \"at-least-12-character-password\"",
  );
}

async function main() {
  console.log(await hashDemoStudentPassword(password));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
