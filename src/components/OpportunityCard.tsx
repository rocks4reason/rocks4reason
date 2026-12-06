import { useState } from "react";
import { CalendarDays, ExternalLink, MapPin, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type Opportunity = {
  id: string;
  title: string;
  org?: string;
  tags: string[];
  signup_link: string;
  location?: string | null;
  category?: string | null;
  description?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  people_needed?: number | null;
  volunteer_type?: string | null;
};

const formatDate = (date: string) =>
  new Date(`${date.split("T")[0]}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const formatLabel = (label: string) =>
  label.replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const OpportunityCard = ({ op }: { op: Opportunity }) => {
  const [open, setOpen] = useState(false);

  const dateDetails = op.start_date && op.end_date
    ? `${formatDate(op.start_date)} – ${formatDate(op.end_date)}`
    : op.start_date
      ? `Starts ${formatDate(op.start_date)}`
      : op.end_date
        ? `Ends ${formatDate(op.end_date)}`
        : null;
  const tags = [...new Set(op.tags.filter(Boolean))];

  const details = [
    dateDetails && { label: "Dates", value: dateDetails, icon: CalendarDays },
    op.location && { label: "Location", value: op.location, icon: MapPin },
    op.people_needed != null && op.people_needed > 0 && {
      label: "Volunteers needed",
      value: String(op.people_needed),
      icon: Users,
    },
  ].filter((detail): detail is NonNullable<typeof detail> => Boolean(detail));

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#E2E0D7] bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {op.category && (
            <span className="rounded-full bg-[#18452B] px-3 py-1 text-xs font-bold text-white">
              {formatLabel(op.category)}
            </span>
          )}
          {op.volunteer_type && (
            <span className="rounded-full border border-[#DCE7DE] bg-[#F5F8F5] px-3 py-1 text-xs font-semibold text-[#31563C]">
              {formatLabel(op.volunteer_type)}
            </span>
          )}
        </div>

        <h2 className="text-xl font-bold leading-snug tracking-tight text-slate-900">{op.title}</h2>
        {op.org && <p className="mt-1 text-sm font-medium text-slate-600">{op.org}</p>}
        <p className="mt-3 line-clamp-4 text-sm leading-6 text-slate-700">
          {op.description || "No description provided."}
        </p>

        {details.length > 0 && (
          <dl className="mt-5 space-y-3 border-y border-[#E8E7E1] py-4">
            {details.map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex items-start gap-3">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#31563C]" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
                  <dd className="mt-0.5 break-words text-sm font-medium text-slate-800">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        )}

        {tags.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Tags</p>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span key={tag} className="rounded-full border border-[#E2C97E]/70 bg-[#F9F1D8] px-2.5 py-1 text-xs font-medium text-[#5C4B1B]">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className={`mt-auto grid gap-3 pt-6 ${op.signup_link ? "grid-cols-2" : "grid-cols-1"}`}>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="min-h-11 w-full border-[#C9CEC5] bg-white text-slate-800 hover:bg-[#F5F8F5]">
                View details
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[92vh] w-[calc(100%-1rem)] max-w-2xl gap-0 overflow-y-auto rounded-2xl border-[#DCE7DE] bg-white p-0 shadow-2xl">
              <DialogHeader className="border-b border-[#E6E2D8] px-6 py-5 pr-14 text-left">
                <div className="flex flex-wrap gap-2">
                  {op.category && (
                    <span className="rounded-full bg-[#18452B] px-3 py-1 text-xs font-bold text-white">
                      {formatLabel(op.category)}
                    </span>
                  )}
                  {op.volunteer_type && (
                    <span className="rounded-full border border-[#DCE7DE] bg-[#F5F8F5] px-3 py-1 text-xs font-semibold text-[#31563C]">
                      {formatLabel(op.volunteer_type)}
                    </span>
                  )}
                </div>
                <DialogTitle className="text-2xl font-bold leading-tight text-slate-900">{op.title}</DialogTitle>
                {op.org && <p className="text-sm font-medium text-slate-600">{op.org}</p>}
                <DialogDescription className="pt-1 text-sm leading-6 text-slate-700">
                  {op.description || "No description provided."}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 p-6">
                {details.length > 0 && (
                  <section aria-label="Opportunity details">
                    <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-700">Opportunity details</h3>
                    <dl className="grid gap-3 sm:grid-cols-2">
                      {details.map(({ label, value, icon: Icon }) => (
                        <div key={label} className="flex items-start gap-3 rounded-xl border border-[#E6E2D8] bg-[#FAFBF8] p-4">
                          <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#31563C]" aria-hidden="true" />
                          <div>
                            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
                            <dd className="mt-1 text-sm font-semibold leading-5 text-slate-800">{value}</dd>
                          </div>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}

                {tags.length > 0 && (
                  <section>
                    <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-700">Tags</h3>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <span key={tag} className="rounded-full border border-[#E2C97E]/70 bg-[#F9F1D8] px-2.5 py-1 text-xs font-medium text-[#5C4B1B]">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              {op.signup_link && (
                <div className="border-t border-[#E6E2D8] bg-[#FAFBF8] p-5 sm:px-6">
                  <div className="space-y-3">
                    <a
                      href={op.signup_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#18452B] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1E5636]"
                    >
                      Sign up for this opportunity
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <a
                      href={op.signup_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block break-all text-center text-xs text-slate-600 underline underline-offset-2"
                    >
                      {op.signup_link}
                    </a>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {op.signup_link ? (
            <a
              href={op.signup_link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#18452B] px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-[#1E5636]"
            >
              Sign up
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
};

export default OpportunityCard;
