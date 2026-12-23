import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Mark } from "@/components/icons";
import { SignInForm } from "@/components/sign-in-form";
import { demoAccounts } from "@/lib/demo-accounts";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Anmelden" };

const rights = {
  reader: "Sieht veröffentlichte Teile.",
  editor: "Sieht auch Entwürfe, legt Teile an, ändert und veröffentlicht sie.",
};

export default async function SignInPage() {
  if (await getViewer()) redirect("/");
  return (
    <main className="mx-auto max-w-md px-4 py-10 sm:py-20">
      <p className="flex items-center gap-2.5 text-lg font-semibold">
        <Mark />
        Teilekatalog
      </p>
      <h1 className="mt-8 mb-5">Anmelden</h1>
      <SignInForm />

      <h2 className="mt-10 text-lg font-semibold">Zwei Konten zum Ausprobieren</h2>
      <ul className="mt-2 border-t border-ink">
        {demoAccounts.map(({ role, name, email, password }) => (
          <li key={role} className="border-b border-line py-3">
            <p className="font-medium">{name}</p>
            <p className="text-muted">{rights[role]}</p>
            <p className="mt-1">
              {email}, <span className="whitespace-nowrap">Passwort {password}</span>
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
