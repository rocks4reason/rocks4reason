
import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";

type Props = {
  mode: "login" | "register";
};

const gradeOptions = ["9", "10", "11", "12"];

const AuthForm: React.FC<Props> = ({ mode }) => {
  const { signIn, signUp, resendVerification } = useAuth();
  const [form, setForm] = useState({
    full_name: "",
    grade: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [canResendVerification, setCanResendVerification] = useState(false);

  const validDomain = (email: string) => email.trim().toLowerCase().endsWith("@wws.k12.in.us");

  const getErrorMessage = (error: unknown) =>
    error instanceof Error ? error.message : "Something went wrong. Please try again.";

  const isUnverifiedError = (error: unknown) =>
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "email_not_confirmed";

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setCanResendVerification(false);
    const email = form.email.trim().toLowerCase();
    if (!validDomain(email)) {
      setMessage({ type: "error", text: "You must use your @wws.k12.in.us school email address." });
      return;
    }
    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await signIn(email, form.password);
        if (error) throw error;
        setMessage({ type: "success", text: "Logged in! Redirecting..." });
        // Navigation handled by parent after session update
      } else {
        const { error } = await signUp({
          email,
          password: form.password,
          full_name: form.full_name,
          grade: form.grade,
        });
        if (error) throw error;
        setMessage({
          type: "success",
          text: "Account created! Please check your email inbox to verify.",
        });
        setCanResendVerification(true);
      }
    } catch (err: unknown) {
      setMessage({ type: "error", text: getErrorMessage(err) });
      if (mode === "login" && isUnverifiedError(err)) {
        setCanResendVerification(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const email = form.email.trim().toLowerCase();
    if (!validDomain(email)) {
      setMessage({ type: "error", text: "Enter your @wws.k12.in.us email address first." });
      return;
    }

    setLoading(true);
    setMessage(null);
    try {
      const { error } = await resendVerification(email);
      if (error) throw error;
      setMessage({
        type: "success",
        text: "Verification email requested. Check your inbox and spam folder.",
      });
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {mode === "register" && (
        <div>
          <label className="block text-card-foreground font-semibold mb-2">Full Name</label>
          <input
            type="text"
            name="full_name"
            value={form.full_name}
            onChange={handleChange}
            required
            className="w-full bg-input border border-border rounded-lg px-4 py-3 text-card-foreground focus:ring-2 focus:ring-accent focus:border-transparent"
          />
        </div>
      )}
      {mode === "register" && (
        <div>
          <label className="block text-card-foreground font-semibold mb-2">Grade</label>
          <select
            name="grade"
            value={form.grade}
            onChange={handleChange}
            required
            className="w-full bg-input border border-border rounded-lg px-4 py-3 text-card-foreground focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="">Select Grade</option>
            {gradeOptions.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      )}
      <div>
        <label className="block text-card-foreground font-semibold mb-2">School Email</label>
        <input
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          required
          className="w-full bg-input border border-border rounded-lg px-4 py-3 text-card-foreground focus:ring-2 focus:ring-accent focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-card-foreground font-semibold mb-2">Password</label>
        <input
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          required
          className="w-full bg-input border border-border rounded-lg px-4 py-3 text-card-foreground focus:ring-2 focus:ring-accent focus:border-transparent"
        />
      </div>
      <button
        type="submit"
        className="w-full bg-accent text-accent-foreground font-bold rounded-lg py-3 hover:bg-accent/90 transition-all transform hover:scale-105 uppercase tracking-wide"
        disabled={loading}
      >
        {loading ? "Loading..." : mode === "login" ? "Login" : "Register"}
      </button>
      {message && (
        <div className={`text-center mt-4 font-semibold ${message.type === "error" ? "text-red-400" : "text-accent"}`}>
          {message.text}
        </div>
      )}
      {canResendVerification && (
        <button
          type="button"
          onClick={handleResendVerification}
          disabled={loading}
          className="w-full text-center text-sm font-semibold text-accent underline disabled:opacity-50"
        >
          {loading ? "Sending..." : "Resend verification email"}
        </button>
      )}
    </form>
  );
};

export default AuthForm;
