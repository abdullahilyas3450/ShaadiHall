"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";


export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    full_name: "",
  });
  const { register, isLoading, error } = useAuth();
  const router = useRouter();
  const selected = useSearchParams().get("hall") || "";
  const hall = /^[a-f0-9-]{36}$/i.test(selected) ? selected : "";
  const suffix = hall ? `?hall=${hall}` : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register(formData);
      router.replace(hall ? `/venue?id=${hall}` : "/halls");
    } catch {
      // Error handled by hook
    }
  };

  return (
    <div className="max-w-md w-full">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-normal text-gray-900 mb-2">Create your account</h1>
          <p className="text-gray-500">{hall ? "Continue to your selected venue." : "Manage reservations and chat with a venue assistant."}</p>
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              label="Full Name"
              type="text"
              required
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              placeholder="Ayesha Khan"
            />
            <Input
              label="Email Address"
              type="email" autoComplete="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="name@example.com"
            />
            <Input
              label="Password"
              type="password" minLength={8} autoComplete="new-password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="••••••••"
              helperText="Minimum 8 characters"
            />

            {error && (
              <div role="alert" className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 font-medium">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full py-3" isLoading={isLoading}>
              Create Account
            </Button>
          </form>

          <div className="mt-8 text-center text-sm">
            <span className="text-gray-500">Already a member? </span>
            <Link href={"/login" + suffix} className="text-blue-600 font-bold hover:underline underline-offset-4">
              Login here
            </Link>
          </div>
        </div>

    </div>
  );
}
