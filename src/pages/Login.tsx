import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthForm from "@/components/AuthForm";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";
import { useAuth } from "@/context/AuthContext";

const Login = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  useEffect(() => {
    if (user) navigate("/dashboard");
  }, [user]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative">
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="border border-border bg-card p-6 shadow-sm md:p-8">
          {showForgotPassword ? (
            <ForgotPasswordForm onBack={() => setShowForgotPassword(false)} />
          ) : (
            <>
              <h1 className="text-3xl font-sunborn font-bold text-center text-card-foreground mb-8">LOGIN</h1>
              <AuthForm mode="login" />
              <div className="mt-6 text-center space-y-2">
                <button
                  onClick={() => setShowForgotPassword(true)}
                  className="text-accent hover:text-accent/80 font-semibold underline text-sm block w-full"
                >
                  Forgot your password?
                </button>
                <div>
                  <span className="text-muted-foreground">Don't have an account? </span>
                  <a href="/register" className="text-accent hover:text-accent/80 font-semibold underline">Register</a>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;