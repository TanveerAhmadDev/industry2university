"use client";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CheckCircle2, GraduationCap, School } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Role, University } from "@/lib/types";
import { AuthLayout } from "@/components/auth-layout";
import { TagInput } from "@/components/tag-input";
import { Button, Callout, Field, Input, Select } from "@/components/ui";

const ROLES: {
  id: Role;
  label: string;
  hint: string;
  icon: typeof Building2;
}[] = [
  {
    id: "student",
    label: "Student",
    hint: "Join real projects",
    icon: GraduationCap,
  },
  {
    id: "uni_admin",
    label: "University",
    hint: "Manage students",
    icon: School,
  },
  { id: "industry", label: "Company", hint: "Post problems", icon: Building2 },
];

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<Role>("student");
  const [f, setF] = useState({
    name: "",
    email: "",
    password: "",
    company_name: "",
    university_name: "",
    city: "",
    university_id: "",
    department: "",
  });
  const [skills, setSkills] = useState<string[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);
  useEffect(() => {
    api
      .get<University[]>("/universities")
      .then(setUniversities)
      .catch(() => {});
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const base = { name: f.name, email: f.email, password: f.password };
    const payload =
      role === "industry"
        ? { ...base, company_name: f.company_name }
        : role === "uni_admin"
          ? { ...base, university_name: f.university_name, city: f.city }
          : {
              ...base,
              university_id: Number(f.university_id),
              department: f.department,
              skills,
            };
    try {
      await register(role, payload);
      router.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create the account",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Choose how you’ll use ITU."
    >
      <p className="mb-2 text-[13px] font-medium">I am a…</p>
      <div role="radiogroup" className="mb-7 grid grid-cols-3 gap-2">
        {ROLES.map((r) => (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={role === r.id}
            onClick={() => setRole(r.id)}
            className={cn(
              "relative rounded-xl border px-3 py-3 text-left transition-all",
              role === r.id
                ? "border-accent bg-accent-soft/60 shadow-glow"
                : "border-line bg-surface shadow-card hover:border-faint",
            )}
          >
            {role === r.id && (
              <CheckCircle2 className="absolute right-2 top-2 h-4 w-4 text-accent" />
            )}
            <r.icon
              className={cn(
                "mb-2 h-5 w-5",
                role === r.id ? "text-accent" : "text-faint",
              )}
            />
            <span className="block text-sm font-medium">{r.label}</span>
            <span className="block text-xs text-muted">{r.hint}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4">
        {error && <Callout tone="danger">{error}</Callout>}
        <Field label="Full name">
          <Input
            required
            value={f.name}
            onChange={set("name")}
            autoComplete="name"
          />
        </Field>

        {role === "industry" && (
          <Field label="Company name">
            <Input
              required
              value={f.company_name}
              onChange={set("company_name")}
            />
          </Field>
        )}
        {role === "uni_admin" && (
          <>
            <Field
              label="University name"
              hint="You become this university’s one dedicated admin."
            >
              <Input
                required
                value={f.university_name}
                onChange={set("university_name")}
              />
            </Field>
            <Field label="City">
              <Input value={f.city} onChange={set("city")} />
            </Field>
          </>
        )}
        {role === "student" && (
          <>
            <Field label="University">
              <Select
                required
                value={f.university_id}
                onChange={set("university_id")}
              >
                <option value="">Select your university</option>
                {universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                    {u.city ? ` · ${u.city}` : ""}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Department">
              <Input
                value={f.department}
                onChange={set("department")}
                placeholder="e.g. Computer Science"
              />
            </Field>
            <Field label="Skills" hint="Press Enter or comma after each skill.">
              <TagInput
                value={skills}
                onChange={setSkills}
                placeholder="React, Python, CAD…"
              />
            </Field>
          </>
        )}

        <Field label="Email">
          <Input
            type="email"
            required
            autoComplete="email"
            value={f.email}
            onChange={set("email")}
          />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <Input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={f.password}
            onChange={set("password")}
          />
        </Field>

        {role === "student" && (
          <Callout>
            Your university admin verifies new students before they can show
            interest in a problem.
          </Callout>
        )}
        <Button type="submit" size="lg" loading={busy} className="w-full">
          Create account
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted">
        Already registered?{" "}
        <Link
          href="/login"
          className="font-medium text-ink underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
