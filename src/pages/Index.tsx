
import { Link } from "react-router-dom";

const Index = () => {
  return (
    <div className="min-h-[calc(100vh-12rem)] bg-background">
      <div className="container mx-auto grid min-h-[calc(100vh-12rem)] max-w-6xl items-center gap-10 px-6 py-16 md:grid-cols-[1fr_0.72fr]">
        <div className="max-w-xl">
          <p className="mb-4 w-fit rounded-full border border-[#E2C97E] bg-[#F9F1D8] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#5C4B1B]">Westfield High School</p>
          <h1 className="mb-6 text-4xl font-bold leading-[1.05] text-foreground md:text-6xl">
            Service opportunities,<br />hours, and impact.
          </h1>
          <p className="mb-8 max-w-lg text-lg leading-relaxed text-muted-foreground">
            Find volunteer projects, submit approved service hours, and keep your record in one place.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/login" className="rounded-md bg-[#18452B] px-5 py-3 font-bold text-white shadow-sm hover:bg-[#1E5636]">
              Sign in
            </Link>
            <Link to="/opportunities" className="rounded-md border border-border bg-card px-5 py-3 font-bold text-card-foreground hover:bg-muted">
              View opportunities
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-label="How Rocks for a Reason works">
          {[
            ["01", "Find", "Explore current community opportunities."],
            ["02", "Serve", "Complete a project and keep your record."],
            ["03", "Submit", "Send hours for administrative review."],
            ["04", "Track", "Monitor approved and school hours."]
          ].map(([number, title, copy]) => (
            <section key={number} className="rounded-xl border border-[#E6E2D8] bg-white p-6 shadow-sm transition-all hover:border-[#DFBE5B] hover:shadow-md">
              <span className="rounded-md bg-[#F9F1D8] px-2.5 py-1 font-mono text-xs font-bold text-[#5C4B1B]">{number}</span>
              <h2 className="mt-2 text-lg font-bold">{title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{copy}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Index;
