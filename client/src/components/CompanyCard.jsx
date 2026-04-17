export default function CompanyCard({ company, onEdit }) {
  return (
    <div className="glass rounded-panel p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-lg font-semibold">{company.name}</div>
          <div className="text-sm text-slate-300">{company.role || "Role TBD"}</div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs uppercase">{company.status}</span>
          {onEdit && (
            <button onClick={onEdit} className="rounded-full bg-white/10 px-3 py-1 text-xs">
              Edit
            </button>
          )}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-slate-300">
        <div>CTC: {company.ctc || "TBD"}</div>
        <div>Eligibility: {company.eligibility || "TBD"}</div>
        <div>Visit: {company.visitDate || "TBD"}</div>
        <div>{company.targeting ? "Targeting" : "Watching"}</div>
        <div className="col-span-2">Email: {company.email || "TBD"}</div>
        <div className="col-span-2">Phone: {company.phone || "TBD"}</div>
      </div>
      <div className="mt-3 rounded-2xl bg-brand/10 p-3 text-sm text-violet-100">{company.prepType}</div>
    </div>
  );
}
