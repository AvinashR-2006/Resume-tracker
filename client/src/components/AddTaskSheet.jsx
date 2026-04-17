import { useEffect, useState } from "react";

const categories = ["DSA", "Project", "AI/Tech", "Company Research", "Soft Skills", "Other"];

function presentCategory(category) {
  const map = {
    dsa: "DSA",
    project: "Project",
    ai: "AI/Tech",
    company: "Company Research",
    softskill: "Soft Skills",
    other: "Other"
  };
  return map[category] || category || "DSA";
}

export default function AddTaskSheet({ open, onClose, onSave, initialTask }) {
  const [form, setForm] = useState({
    name: "",
    desc: "",
    category: "DSA",
    points: 15,
    repeat: "once",
    due_date: ""
  });

  useEffect(() => {
    if (open) {
      setForm(
        initialTask
          ? { ...initialTask, category: presentCategory(initialTask.category) }
          : {
              name: "",
              desc: "",
              category: "DSA",
              points: 15,
              repeat: "once",
              due_date: ""
            }
      );
    }
  }, [initialTask, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/70">
      <div className="absolute bottom-0 left-0 right-0 rounded-t-[2rem] bg-ink p-5">
        <div className="mx-auto mb-4 h-1.5 w-14 rounded-full bg-white/20" />
        <div className="text-lg font-semibold">Add Task</div>
        <div className="mt-4 space-y-3">
          <input className="w-full rounded-2xl bg-white/5 p-3 outline-none" placeholder="Task name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <textarea className="h-24 w-full rounded-2xl bg-white/5 p-3 outline-none" placeholder="Description" value={form.desc} onChange={(event) => setForm({ ...form, desc: event.target.value })} />
          <select className="w-full rounded-2xl bg-white/5 p-3 outline-none" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <label className="block text-sm text-slate-300">
            Points: {form.points}
            <input type="range" min="5" max="50" value={form.points} onChange={(event) => setForm({ ...form, points: Number(event.target.value) })} className="mt-2 w-full" />
          </label>
          <div className="grid grid-cols-3 gap-2">
            {["once", "daily", "weekly"].map((repeat) => (
              <button key={repeat} onClick={() => setForm({ ...form, repeat })} className={`rounded-2xl px-3 py-2 text-sm ${form.repeat === repeat ? "bg-brand text-white" : "bg-white/5 text-slate-300"}`}>
                {repeat}
              </button>
            ))}
          </div>
          <input type="date" className="w-full rounded-2xl bg-white/5 p-3 outline-none" value={form.due_date} onChange={(event) => setForm({ ...form, due_date: event.target.value })} />
        </div>
        <div className="mt-5 flex gap-3">
          <button onClick={onClose} className="flex-1 rounded-2xl border border-white/10 px-4 py-3">Cancel</button>
          <button onClick={() => onSave(form)} className="flex-1 rounded-2xl bg-brand px-4 py-3 font-semibold">Save</button>
        </div>
      </div>
    </div>
  );
}
