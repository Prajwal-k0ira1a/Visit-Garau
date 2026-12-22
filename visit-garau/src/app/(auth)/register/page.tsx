"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, type FieldErrors } from "@/client/api";
import { useAuthStore } from "@/client/auth-store";
import { AuthCard } from "@/components/auth/auth-card";
import { FormAlert } from "@/components/auth/form-alert";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";

export default function RegisterPage() {
  const router = useRouter();
  const register = useAuthStore((s) => s.register);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setPending(true);
    setError(null);
    setFields({});
    try {
      await register({ email, password, displayName: String(form.get("displayName")) });
      router.replace("/coming-soon");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.code === "validation_error" ? "Please check the highlighted fields." : err.message);
        setFields(err.fields ?? {});
      } else {
        setError("Something went wrong");
      }
      setPending(false);
    }
  }

  return (
    <AuthCard
      pose="love"
      title="Create your account"
      subtitle="Start showing your spaces in 360° and 3D."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormAlert message={error} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="displayName">Full name</Label>
          <Input
            id="displayName"
            name="displayName"
            autoComplete="name"
            placeholder="Sita Gurung"
            required
            aria-invalid={!!fields.displayName}
          />
          <FieldError messages={fields.displayName} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            aria-invalid={!!fields.email}
          />
          <FieldError messages={fields.email} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            minLength={8}
            required
            aria-invalid={!!fields.password}
          />
          <FieldError messages={fields.password} />
        </div>
        <Button type="submit" size="lg" className="mt-2 w-full" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          {pending ? "Creating account…" : "Create account"}
          {!pending && <ArrowRight />}
        </Button>
      </form>
    </AuthCard>
  );
}
