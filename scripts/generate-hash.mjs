// Crée l'empreinte du mot de passe admin, à coller dans la variable ADMIN_PASSWORD_HASH (Vercel).
// Le mot de passe est demandé à l'écran : il ne reste pas dans l'historique du terminal.
import { createInterface } from "node:readline";
import bcrypt from "bcryptjs";

const MIN = 14;
const rl = createInterface({ input: process.stdin, output: process.stdout });
const lines = rl[Symbol.asyncIterator]();
const ask = async (question) => {
  process.stdout.write(question);
  return (await lines.next()).value ?? "";
};

const password = await ask(`Nouveau mot de passe (${MIN} caractères au moins) : `);
const again = await ask("Encore une fois : ");
rl.close();

if (password !== again) {
  console.error("\nLes deux mots de passe sont différents.");
  process.exit(1);
}
if (password.length < MIN) {
  console.error(`\nTrop court : ${MIN} caractères au moins.`);
  process.exit(1);
}
if (Buffer.byteLength(password) > 72) {
  console.error("\nTrop long : 72 octets au plus.");
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);
console.log("\nValeur à coller dans ADMIN_PASSWORD_HASH :\n");
console.log(Buffer.from(hash).toString("base64"));
