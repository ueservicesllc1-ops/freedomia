"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", { method: "POST" });

      if (!response.ok) {
        throw new Error("Unable to create session.");
      }

      router.push("/dashboard");
      router.refresh();
    } catch (loginError) {
      const message =
        loginError instanceof Error ? loginError.message : "Unexpected error.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-6">
      <h1 className="text-2xl font-semibold text-white">Sign in to Freedom AI</h1>
      <p className="mt-2 text-sm text-gray-400">
        Mock authentication scaffold for the next integrations.
      </p>
      <Button className="mt-6 w-full" onClick={handleLogin} disabled={isLoading}>
        {isLoading ? "Signing in..." : "Continue with mock account"}
      </Button>
      {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}
    </div>
  );
}
