// Standalone banner printer for `npm run admin:creds`.
// Prints the admin login to the terminal WITHOUT reseeding the database.
// Shares the same env overrides and formatting as the seed.

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@fys.dev";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "Nu!!A$tr0!!#001";

const line = "=".repeat(54);
console.log("");
console.log(line);
console.log("  🔑  ADMIN LOGIN (keep these private)");
console.log(line);
console.log(`     Email:     ${ADMIN_EMAIL}`);
console.log(`     Password:  ${ADMIN_PASSWORD}`);
console.log(line);
console.log("  Sign in at:   http://localhost:3000/login");
console.log(line);
console.log("");
