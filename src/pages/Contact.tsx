import { useState, type ChangeEvent, type FormEvent } from "react";
import { Loader2, Mail, MessageSquareText, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const Contact = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState("");
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setResult("Sending your message...");

    const formData = new FormData();
    formData.append("access_key", "4bc926ba-3eb5-473f-a270-d197b88a5c90");
    formData.append("subject", "New Contact Form Submission");
    formData.append("name", form.name);
    formData.append("email", form.email);
    formData.append("message", form.message);

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(Object.fromEntries(formData)),
      });

      const json = await response.json();
      if (response.status === 200) {
        setResult("Message sent successfully!");
        setForm({ name: "", email: "", message: "" });
      } else {
        setResult(json.message || "We couldn't send your message. Please try again.");
      }
    } catch (error) {
      console.error("Error submitting contact form:", error);
      setResult("We couldn't send your message. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setResult(""), 5000);
    }
  };

  const isSuccess = result.includes("successfully");

  return (
    <main className="min-h-screen bg-[#FAF9F5] py-8 sm:py-12">
      <div className="container mx-auto max-w-6xl px-4">
        <header className="rounded-3xl bg-[#18452B] px-6 py-8 text-white shadow-md sm:px-9 sm:py-10">
          <div className="flex items-start gap-4">
            <div className="hidden rounded-2xl border border-white/20 bg-white/10 p-3 sm:block">
              <Mail className="h-7 w-7 text-[#E8D58E]" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#E8D58E]">We’re here to help</p>
              <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Contact us</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/85 sm:text-base">
                Have a question about your account, service hours, or an opportunity? Send us a message.
              </p>
            </div>
          </div>
        </header>

        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <aside className="space-y-5">
            <section className="rounded-2xl border border-[#DCE7DE] bg-white p-6 shadow-sm sm:p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF4EE] text-[#18452B]">
                <MessageSquareText className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900">How can we help?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Tell us what you’re trying to do and include enough detail for us to follow up.
              </p>

              <ul className="mt-5 space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#66836C]" />
                  Account access or verification questions
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#66836C]" />
                  Help with service-hour submissions or club reviews
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#66836C]" />
                  Questions about a volunteer opportunity
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#66836C]" />
                  Suggesting an opportunity to post when you need more volunteers
                </li>
              </ul>
            </section>

            <section className="flex items-start gap-3 rounded-2xl border border-[#E6E2D8] bg-[#F4F2E9] p-5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#42684D]" aria-hidden="true" />
              <p className="text-sm leading-6 text-slate-700">
                For your security, never include your password or other sensitive account information.
              </p>
            </section>
          </aside>

          <section className="overflow-hidden rounded-2xl border border-[#E2E0D7] bg-white shadow-sm">
            <div className="border-b border-[#E8E7E1] bg-[#FAFBF8] px-6 py-5 sm:px-8">
              <h2 className="text-xl font-bold text-slate-900">Send a message</h2>
              <p className="mt-1 text-sm text-slate-600">
                A school email isn’t required. Use any email address where we can reach you.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">
              <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} autoComplete="off" />

              <div className="space-y-2">
                <label htmlFor="contact-name" className="text-sm font-semibold text-slate-700">Name</label>
                <Input
                  id="contact-name"
                  name="name"
                  autoComplete="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Your name"
                  required
                  className="h-11 bg-white"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="contact-email" className="text-sm font-semibold text-slate-700">Email address</label>
                <Input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                  className="h-11 bg-white"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="contact-message" className="text-sm font-semibold text-slate-700">How can we help?</label>
                <Textarea
                  id="contact-message"
                  name="message"
                  rows={6}
                  value={form.message}
                  onChange={handleChange}
                  placeholder="Tell us what you need help with..."
                  required
                  className="min-h-36 resize-y bg-white leading-6"
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="min-h-11 w-full bg-[#18452B] font-bold text-white hover:bg-[#1E5636] disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                {isSubmitting ? "Sending message..." : "Send message"}
              </Button>

              {result && (
                <p
                  aria-live="polite"
                  className={`rounded-lg px-4 py-3 text-sm font-medium ${
                    isSuccess
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                      : result.startsWith("Sending")
                        ? "border border-[#DCE7DE] bg-[#F5F8F5] text-slate-700"
                        : "border border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  {result}
                </p>
              )}
            </form>
          </section>
        </div>
      </div>
    </main>
  );
};

export default Contact;
