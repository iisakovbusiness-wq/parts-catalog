/** For trying the app out. The passwords are public, the sign-in page shows them. */
export const demoAccounts = [
  { role: "reader", name: "Leser", email: "leser@example.com", password: "demo-lesen" },
  { role: "editor", name: "Redaktion", email: "redaktion@example.com", password: "demo-redaktion" },
] as const;
