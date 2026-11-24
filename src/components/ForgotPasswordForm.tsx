import React, { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface ForgotPasswordFormProps {
  onBack: () => void;
}

const ForgotPasswordForm = ({ onBack }: ForgotPasswordFormProps) => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      toast.error("Please enter your email address");
      return;
    }

    setLoading(true);
    
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        toast.error(error.message);
      } else {
        toast.success("If there is an account that corresponds with that email, you will receive an email with a link to reset your password.");
        onBack();
      }
    } catch (error) {
      toast.error("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-card-foreground mb-2">Reset Password</h2>
        <p className="text-muted-foreground">Enter your email to receive a password reset link</p>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          required
        />
      </div>

      <div className="space-y-3">
        <Button 
          type="submit" 
          className="w-full" 
          disabled={loading}
        >
          {loading ? "Sending..." : "Send Reset Link"}
        </Button>
        
        <Button 
          type="button" 
          variant="ghost" 
          className="w-full" 
          onClick={onBack}
        >
          Back to Login
        </Button>
      </div>

      <div className="mt-4 p-3 bg-muted/50 border rounded-md">
        <p className="text-sm text-muted-foreground text-center">
          If there is an account that corresponds with your email, you will receive an email with a link to reset your password.
        </p>
      </div>
    </form>
  );
};

export default ForgotPasswordForm;