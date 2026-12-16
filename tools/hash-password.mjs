// Make the values for Vercel env vars. Usage: node tools/hash-password.mjs ["your password"] ["username"]
import { scryptSync, randomBytes } from "node:crypto";

const password = process.argv[2] || randomBytes(9).toString("base64url");
const username = process.argv[3] || "admin";
const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, Buffer.from(salt, "hex"), 32).toString("hex");
const secret = randomBytes(32).toString("hex");

console.log("Add these in Vercel -> Project -> Settings -> Environment Variables:");
console.log("For each one: type = Secret, and choose the Production environment.");
console.log("");
console.log("ADMIN_USERNAME=" + username);
console.log("ADMIN_PASSWORD_HASH=scrypt$" + salt + "$" + hash);
console.log("ADMIN_SESSION_SECRET=" + secret);
console.log("GITHUB_TOKEN=<fine-grained token with Contents: Read and write on the navadurga repo>");
console.log("");
console.log("Give the client only this:");
console.log("  URL:      https://www.navadurgaelectricals.com/admin/");
console.log("  Username: " + username);
console.log("  Password: " + password);
console.log("");
console.log("Keep this password safe. It is not stored anywhere. Only the hash goes in Vercel.");
