import fs from "node:fs/promises";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { google } from "googleapis";

const ROOT = process.cwd();
const CREDENTIALS_PATH = path.join(ROOT, "secrets", "gmail-oauth-credentials.json");
const TOKEN_PATH = path.join(ROOT, "secrets", "gmail-token.json");
const SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"];
const FORBIDDEN_SCOPES = ["https://www.googleapis.com/auth/gmail.send", "https://www.googleapis.com/auth/gmail.modify", "https://mail.google.com/"];

async function readOAuthClient() {
  const raw = JSON.parse(await fs.readFile(CREDENTIALS_PATH, "utf8"));
  const client = raw.installed ?? raw.web;
  if (!client) throw new Error("OAuth credentials must contain an installed or web client.");
  return client;
}

function assertReadonlyScopes() {
  const unsafe = SCOPES.filter((scope) => FORBIDDEN_SCOPES.includes(scope));
  if (unsafe.length > 0) throw new Error(`Forbidden Gmail scope configured: ${unsafe.join(", ")}`);
}

async function main() {
  assertReadonlyScopes();
  const client = await readOAuthClient();
  const redirectUri = client.redirect_uris?.[0] ?? "http://localhost";
  const oauth2Client = new google.auth.OAuth2(client.client_id, client.client_secret, redirectUri);
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES
  });

  console.log("Gmail read-only OAuth URL:");
  console.log(authUrl);
  console.log("");
  console.log("Allowed scope only:");
  console.log(SCOPES[0]);
  console.log("");
  console.log("After authorizing, paste the code from the browser redirect here.");

  const rl = readline.createInterface({ input, output });
  const code = await rl.question("OAuth code: ");
  rl.close();

  const { tokens } = await oauth2Client.getToken(code.trim());
  await fs.mkdir(path.dirname(TOKEN_PATH), { recursive: true });
  await fs.writeFile(TOKEN_PATH, `${JSON.stringify(tokens, null, 2)}\n`, "utf8");
  console.log(`Saved Gmail read-only token to ${TOKEN_PATH}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
