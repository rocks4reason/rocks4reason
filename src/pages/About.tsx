import { ArrowRight, BookOpenCheck, Compass, HandHeart, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Compass,
    title: "Find ways to serve",
    description: "Explore volunteer opportunities and follow their signup links to get involved.",
  },
  {
    icon: HandHeart,
    title: "Log your service",
    description: "Record the date, hours, activity details, and clubs you want to send your submission to.",
  },
  {
    icon: BookOpenCheck,
    title: "Track each review",
    description: "See each club’s decision separately as its admins review your hours.",
  },
];

const About = () => (
  <main className="min-h-screen bg-[#FAF9F5] py-8 sm:py-12">
    <div className="container mx-auto max-w-6xl px-4">
      <header className="rounded-3xl bg-[#18452B] px-6 py-8 text-white shadow-md sm:px-9 sm:py-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#E8D58E]">Westfield High School</p>
        <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          About Rocks for a Reason
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-white/85 sm:text-base">
          Rocks for a Reason helps Westfield High School students find service opportunities, log volunteer hours, and follow each club’s review in one place.
        </p>
      </header>

      <section className="mt-7 grid gap-4 md:grid-cols-3" aria-label="What you can do">
        {features.map(({ icon: Icon, title, description }, index) => (
          <article key={title} className="rounded-2xl border border-[#E2E0D7] bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF4EE] text-[#18452B]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-bold tabular-nums text-[#78907B]">0{index + 1}</span>
            </div>
            <h2 className="mt-5 text-lg font-bold text-slate-900">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
          </article>
        ))}
      </section>

      <section className="mt-7 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-[#DCE7DE] bg-white p-6 shadow-sm sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF4EE] text-[#18452B]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-xl font-bold text-slate-900">Service, organized around your clubs</h2>
          </div>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            Students can join clubs and choose which clubs should receive each new service-hour submission. Each club’s admins review that submission independently, so students and admins can track decisions by club.
          </p>
          <ol className="mt-5 space-y-4">
            {[
              ["Join clubs", "Find clubs you belong to and join them through the app."],
              ["Send in your hours", "Choose one or more clubs for each service submission."],
              ["Follow the outcome", "Check your dashboard for each club’s review status and feedback."],
            ].map(([title, description], index) => (
              <li key={title} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#18452B] text-xs font-bold text-white">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <aside className="flex flex-col justify-between rounded-2xl border border-[#E6E2D8] bg-[#F4F2E9] p-6 sm:p-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#66836C]">Get started</p>
            <h2 className="mt-2 text-2xl font-bold leading-tight text-slate-900">Your next service opportunity is out there.</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Browse opportunities, find one that fits, and keep your service record up to date.
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-3">
            <Button asChild className="min-h-11 bg-[#18452B] font-bold text-white hover:bg-[#1E5636]">
              <Link to="/opportunities">
                Browse opportunities
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="min-h-11 border-[#C9CEC5] bg-white">
              <Link to="/contact">Contact us</Link>
            </Button>
          </div>
        </aside>
      </section>
    </div>
  </main>
);

export default About;
