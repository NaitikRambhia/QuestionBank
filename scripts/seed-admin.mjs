// Seeds the first admin user. Run: ADMIN_EMAIL=you@x.com ADMIN_PASSWORD=secret npm run seed:admin
import postgres from "postgres";
import bcrypt from "bcryptjs";

const url = process.env.DATABASE_URL;
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!url || !email || !password) {
  console.error("Set DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD.");
  process.exit(1);
}

const sql = postgres(url, { prepare: false });
const hash = await bcrypt.hash(password, 12);
const rows = await sql`
  insert into users (email, name, role, password_hash)
  values (${email}, ${process.env.ADMIN_NAME ?? "Admin"}, 'admin', ${hash})
  on conflict (email) do update set role = 'admin', password_hash = ${hash}
  returning id, email
`;
console.log("Admin ready:", rows[0].email);
await sql.end();
