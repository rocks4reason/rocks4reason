
import React, { useState } from "react";
import { Textarea } from "@/components/ui/textarea";

const Contact = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<string>("");
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setResult("Please wait...");

    const formData = new FormData();
    formData.append("access_key", "4bc926ba-3eb5-473f-a270-d197b88a5c90");
    formData.append("subject", "New Contact Form Submission");
    formData.append("name", form.name);
    formData.append("email", form.email);
    formData.append("message", form.message);

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(Object.fromEntries(formData))
      });

      const json = await response.json();
      
      if (response.status === 200) {
        setResult("Message sent successfully!");
        setForm({ name: "", email: "", message: "" });
      } else {
        setResult(json.message || "Something went wrong!");
      }
    } catch (error) {
      console.error(error);
      setResult("Something went wrong!");
    } finally {
      setIsSubmitting(false);
      setTimeout(() => {
        setResult("");
      }, 3000);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background py-12">
      <div className="w-full max-w-md mx-4">
        <h1 className="mb-8 text-center text-3xl font-bold text-foreground">Contact</h1>
        <form onSubmit={handleSubmit} className="space-y-6 border border-border bg-card p-6 shadow-sm md:p-8">
          {/* Hidden fields for Web3Forms */}
          <input type="hidden" name="botcheck" style={{ display: 'none' }} />
          
          <div>
            <label className="block font-semibold mb-2 text-card-foreground">Name</label>
            <input
              className="w-full bg-input border border-border rounded-lg px-4 py-3 text-card-foreground focus:ring-2 focus:ring-accent focus:border-transparent"
              name="name" value={form.name} required onChange={handleChange}
            />
          </div>
          <div>
            <label className="block font-semibold mb-2 text-card-foreground">Email</label>
            <input
              className="w-full bg-input border border-border rounded-lg px-4 py-3 text-card-foreground focus:ring-2 focus:ring-accent focus:border-transparent"
              name="email" type="email" value={form.email} required onChange={handleChange}
            />
          </div>
          <div>
            <label className="block font-semibold mb-2 text-card-foreground">Message</label>
            <Textarea
              className="w-full bg-input border border-border rounded-lg px-4 py-3 text-card-foreground focus:ring-2 focus:ring-accent focus:border-transparent resize-none"
              name="message" rows={6} value={form.message} required onChange={handleChange}
            />
          </div>
          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full rounded-md bg-primary py-3 font-bold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "SENDING..." : "SEND MESSAGE"}
          </button>
          {result && (
            <p className={`text-center mt-4 font-semibold ${result.includes("successfully") ? "text-green-600" : "text-red-600"}`}>
              {result}
            </p>
          )}
        </form>
      </div>
    </div>
  );
};

export default Contact;
