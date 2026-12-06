import { useState } from "react";
import { ChevronDown, CircleHelp } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const faqs = [
  {
    q: "Who can participate in Rocks for a Reason?",
    a: "Westfield High School students in grades 9–12 with a school email may join.",
  },
  {
    q: "How do I log my volunteer hours?",
    a: "Register and log in, then visit your Dashboard to submit service hours. Select the clubs that should review each submission.",
  },
  {
    q: "Are only specific opportunities eligible?",
    a: "Follow your school or club’s service-hour guidelines. Browse the Opportunities page to find volunteer activities shared with students.",
  },
  {
    q: "How are hours reviewed?",
    a: "Admins review submissions routed to the clubs they manage. Each club makes its own independent decision, which you can track from your Dashboard.",
  },
  {
    q: "How do I become an admin?",
    a: "Contact a school coordinator or approved organizer to request admin access for a club.",
  },
];

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <main className="min-h-screen bg-[#FAF9F5] py-8 sm:py-12">
      <div className="container mx-auto max-w-4xl px-4">
        <header className="rounded-3xl bg-[#18452B] px-6 py-8 text-white shadow-md sm:px-9 sm:py-10">
          <div className="flex items-start gap-4">
            <div className="hidden rounded-2xl border border-white/20 bg-white/10 p-3 sm:block">
              <CircleHelp className="h-7 w-7 text-[#E8D58E]" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#E8D58E]">Help center</p>
              <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                Frequently asked questions
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/85 sm:text-base">
                Quick answers about joining clubs, logging service, and tracking reviews.
              </p>
            </div>
          </div>
        </header>

        <section className="mt-7 space-y-3" aria-label="Frequently asked questions">
          {faqs.map((faq, index) => {
            const isOpen = open === index;
            const answerId = `faq-answer-${index}`;

            return (
              <article
                key={faq.q}
                className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-colors ${
                  isOpen ? "border-[#B9CDBD]" : "border-[#E2E0D7]"
                }`}
              >
                <h2>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() => setOpen(isOpen ? null : index)}
                    className="flex min-h-[72px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAFBF8] sm:px-6"
                  >
                    <span className="flex items-center gap-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EDF4EE] text-sm font-bold text-[#18452B]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="text-base font-semibold leading-6 text-slate-900 sm:text-lg">{faq.q}</span>
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#31563C] transition-transform ${isOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </h2>
                {isOpen && (
                  <div id={answerId} className="border-t border-[#E8E7E1] bg-[#FCFCFA] px-5 py-4 sm:px-6 sm:py-5">
                    <p className="pl-0 text-sm leading-7 text-slate-700 sm:pl-[3.25rem]">{faq.a}</p>
                  </div>
                )}
              </article>
            );
          })}
        </section>

        <section className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-[#DCE7DE] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
          <div>
            <h2 className="font-bold text-slate-900">Still need help?</h2>
            <p className="mt-1 text-sm text-slate-600">Send us a message or browse available service opportunities.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild className="bg-[#18452B] text-white hover:bg-[#1E5636]">
              <Link to="/contact">Contact us</Link>
            </Button>
            <Button asChild variant="outline" className="border-[#C9CEC5]">
              <Link to="/opportunities">Browse opportunities</Link>
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}
