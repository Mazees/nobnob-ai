"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { onboardingSchema } from "@/lib/auth/businessProfile";
import { Button, TextInput } from "@/components/Controls";
import LogoutButton from "@/components/LogoutButton";

export default function OnboardingForm({ email }) {
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(onboardingSchema),
    defaultValues: { name: "", description: "", preference: "" },
  });
  async function save(values) {
    setError("");
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (response.status === 401) {
        window.location.replace("/login");
        return;
      }
      if (!response.ok) {
        for (const [key, message] of Object.entries(result.error?.fields || {}))
          if (["name", "description", "preference"].includes(key))
            setFieldError(key, { message });
        throw new Error(
          result.error?.message || "Profil usaha belum dapat disimpan.",
        );
      }
      window.location.replace("/dashboard");
    } catch (problem) {
      setError(problem.message || "Periksa koneksi lalu coba lagi.");
    }
  }
  return (
    <div className="w-full max-w-xl rounded-card border border-border bg-surface p-6 sm:p-9">
      <p className="font-primary text-2xl font-bold">
        Nob<span className="text-primary">Nob</span>
      </p>
      <h1 className="mt-7 font-primary text-2xl font-semibold">
        Kenalkan usahamu
      </h1>
      <p className="mt-3 text-sm leading-7 text-muted">
        Lengkapi profil usaha untuk mulai mengelola konten. Satu akun NobNob
        mengelola satu usaha.
      </p>
      <p className="mt-3 break-all text-xs text-muted">Masuk sebagai {email}</p>
      <form noValidate onSubmit={handleSubmit(save)} className="mt-7 space-y-5">
        <div>
          <TextInput
            label="Nama usaha"
            required
            maxLength={160}
            autoComplete="organization"
            disabled={isSubmitting}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "name-error" : undefined}
            {...register("name")}
          />
          {errors.name && (
            <p
              id="name-error"
              role="alert"
              className="mt-2 text-sm text-danger"
            >
              {errors.name.message}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="business-description"
            className="mb-2 block text-sm font-medium"
          >
            Deskripsi usaha{" "}
            <span className="font-normal text-muted">(opsional)</span>
          </label>
          <textarea
            id="business-description"
            rows={5}
            maxLength={5000}
            disabled={isSubmitting}
            aria-invalid={!!errors.description}
            aria-describedby={
              errors.description ? "description-error" : undefined
            }
            className="w-full rounded-control border border-border px-3 py-3 text-sm"
            placeholder="Ceritakan produk, pelanggan, lokasi, dan hal yang ingin ditonjolkan."
            {...register("description")}
          />
          {errors.description && (
            <p
              id="description-error"
              role="alert"
              className="mt-2 text-sm text-danger"
            >
              {errors.description.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="business-preference" className="mb-2 block text-sm font-medium">
            Preferensi konten <span className="font-normal text-muted">(opsional)</span>
          </label>
          <textarea
            id="business-preference" rows={3} maxLength={5000} disabled={isSubmitting}
            aria-invalid={!!errors.preference}
            aria-describedby={errors.preference ? "preference-error" : undefined}
            className="w-full rounded-control border border-border px-3 py-3 text-sm"
            placeholder="Misalnya, gunakan bahasa santai dan sertakan ajakan datang ke kedai."
            {...register("preference")}
          />
          {errors.preference && <p id="preference-error" role="alert" className="mt-2 text-sm text-danger">{errors.preference.message}</p>}
        </div>
        {error && (
          <p
            role="alert"
            className="rounded-control bg-danger/10 p-3 text-sm text-danger"
          >
            {error}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan…" : "Simpan dan mulai"}
        </Button>
      </form>
      <div className="mt-6 border-t border-border pt-4">
        <LogoutButton />
      </div>
    </div>
  );
}
