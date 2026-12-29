import bcrypt from "bcryptjs";

const senha = process.argv[2];
if (!senha) {
  console.error('Uso: node scripts/hash-password.mjs "senha"');
  process.exit(1);
}
const hash = await bcrypt.hash(senha, 12);
console.log("\nHash cru (Vercel):\n" + hash);
console.log("\nPara .env.local (com $ escapado):\nADMIN_PASSWORD_HASH=" + hash.replace(/\$/g, "\\$") + "\n");
