
import { useState } from "react";
import { Calendar, MapPin, Users } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type Opportunity = {
  id: string;
  title: string;
  org?: string;
  tags: string[];
  signup_link: string;
  location?: string;
  category?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  people_needed?: number;
  volunteer_type?: string;
};

const OpportunityCard = ({ op }: { op: Opportunity }) => {
  const [open, setOpen] = useState(false);
  return (
  <article className="flex min-h-full flex-col justify-between rounded-xl border border-[#E6E2D8] bg-white p-6 shadow-sm transition-all hover:shadow-md">
    <div>
      <h3 className="mb-3 line-clamp-2 text-lg font-semibold tracking-tight text-slate-900">{op.title}</h3>
      {op.org && <p className="mb-2 text-sm font-semibold text-slate-700">{op.org}</p>}
      <div className="mb-3 flex flex-wrap gap-2">
        {op.tags.map(tag => (
          <span className="rounded-full border border-[#E2C97E]/60 bg-[#F9F1D8] px-2.5 py-0.5 text-xs font-medium text-[#5C4B1B]" key={tag}>{tag}</span>
        ))}
      </div>
      <div className="my-3 space-y-1.5 text-xs text-slate-500">
        {op.location && <div className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 shrink-0" /><span>{op.location}</span></div>}
        {(op.start_date || op.end_date) && (
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span>{op.start_date ? new Date(op.start_date).toLocaleDateString() : "Start date flexible"}{op.end_date ? ` – ${new Date(op.end_date).toLocaleDateString()}` : ""}</span>
          </div>
        )}
        {op.people_needed && <div className="flex items-center gap-2"><Users className="h-3.5 w-3.5 shrink-0" /><span>{op.people_needed} volunteers needed</span></div>}
      </div>
      {op.description && (
        <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-slate-600">{op.description}</p>
      )}
    </div>
    <div className="mt-auto grid grid-cols-2 gap-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="border-[#E6E2D8] text-slate-800">View Details</Button>
        </DialogTrigger>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-slate-900">{op.title}</DialogTitle>
            {op.description && <DialogDescription className="text-slate-600">{op.description}</DialogDescription>}
          </DialogHeader>
          <div className="space-y-3 border-t border-[#E6E2D8] pt-4 text-sm text-slate-700">
            {op.location && <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-slate-500" />{op.location}</div>}
            {(op.start_date || op.end_date) && <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-slate-500" />{op.start_date ? new Date(op.start_date).toLocaleDateString() : "Start date flexible"}{op.end_date ? ` – ${new Date(op.end_date).toLocaleDateString()}` : ""}</div>}
            {op.people_needed && <div className="flex items-center gap-2"><Users className="h-4 w-4 text-slate-500" />{op.people_needed} volunteers needed</div>}
          </div>
          {op.signup_link && <a href={op.signup_link} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex w-full items-center justify-center rounded-md bg-[#18452B] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1E5636]">Sign Up</a>}
        </DialogContent>
      </Dialog>
      {op.signup_link && <a href={op.signup_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center rounded-md bg-[#18452B] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1E5636]">Sign Up</a>}
    </div>
  </article>
  );
};

export default OpportunityCard;
