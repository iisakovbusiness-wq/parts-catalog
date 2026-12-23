"use client";

import { useActionState } from "react";

import { signIn } from "@/app/sign-in/actions";

export function SignInForm() {
  const [{ email, message }, submit, pending] = useActionState(signIn, { email: "" });
  return (
    <form action={submit} className="grid gap-4">
      <div>
        <label htmlFor="email" className="mb-1.5 block font-medium">
          E-Mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          defaultValue={email}
          autoComplete="username"
          required
          className="field"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block font-medium">
          Passwort
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="field"
        />
      </div>
      <p role="alert" className="font-medium text-alarm empty:hidden">
        {message}
      </p>
      <button type="submit" className="button button-primary" disabled={pending}>
        Anmelden
      </button>
    </form>
  );
}
