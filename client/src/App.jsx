import { useEffect, useMemo, useState } from "react";
import AddTaskSheet from "./components/AddTaskSheet";
import CompanyCard from "./components/CompanyCard";
import ScoreRing from "./components/ScoreRing";
import StreakBar from "./components/StreakBar";
import TaskCard from "./components/TaskCard";
import { useAppData } from "./hooks/useAppData";
import { api, setToken, streamChat, uploadResume } from "./lib/api";
import { subscribeToPush } from "./utils/pushNotif";

const tabs = ["Home", "Tasks", "Companies", "Chat", "Profile"];
const questionChips = [
  "Explain BFS vs DFS",
  "What is REST API?",
  "How to intro in HR round?",
  "What is RAG?",
  "Two sum solution",
  "Best projects for CSE resume"
];

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      try {
        const payload = await api("/auth/status");
        if (!active) return;
        setMode(payload?.isSetupComplete ? "login" : "setup");
      } catch (_error) {
        if (!active) return;
        setMode("login");
      } finally {
        if (active) {
          setCheckingStatus(false);
        }
      }
    }

    loadStatus();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setError("");
  }, [mode, name, pin]);

  async function submit() {
    if (submitting || checkingStatus) return;
    if (!/^\d{4}$/.test(pin)) {
      setError("Please enter a valid 4-digit PIN.");
      return;
    }
    if (mode === "setup" && !name.trim()) {
      setError("Please enter your name.");
      return;
    }

    setSubmitting(true);
    try {
      const payload =
        mode === "setup"
          ? await api("/auth/setup", { method: "POST", body: JSON.stringify({ name: name.trim(), pin }) })
          : await api("/auth/login", { method: "POST", body: JSON.stringify({ pin }) });
      setToken(payload.token);
      onAuthenticated(payload.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-6">
      <div className="glass rounded-panel border border-white/10 p-6 shadow-glow">
        <div className="text-sm uppercase tracking-[0.35em] text-slate-400">ResumeRun</div>
        <h1 className="mt-3 text-4xl font-black leading-tight">Daily placement prep, built for momentum.</h1>
        <p className="mt-3 text-sm text-slate-300">Track prep, grow your score, and turn weak areas into a weekly action plan.</p>
        <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-white/5 p-1">
          <button onClick={() => setMode("login")} className={`rounded-2xl px-4 py-3 ${mode === "login" ? "bg-brand" : ""}`}>Login</button>
          <button onClick={() => setMode("setup")} className={`rounded-2xl px-4 py-3 ${mode === "setup" ? "bg-brand" : ""}`}>First Launch</button>
        </div>
        {mode === "setup" && (
          <input className="mt-4 w-full rounded-2xl bg-white/5 p-4 outline-none" placeholder="Your name" value={name} onChange={(event) => setName(event.target.value)} />
        )}
        <input
          className="mt-4 w-full rounded-2xl bg-white/5 p-4 text-center text-2xl tracking-[0.6em] outline-none"
          placeholder="0000"
          maxLength={4}
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              submit();
            }
          }}
        />
        {error && <div className="mt-3 text-sm text-red-300">{error}</div>}
        <button
          onClick={submit}
          disabled={submitting || checkingStatus}
          className="mt-5 w-full rounded-2xl bg-streak px-4 py-4 font-semibold disabled:cursor-not-allowed disabled:opacity-60"
        >
          {checkingStatus ? "Checking account..." : submitting ? "Please wait..." : "Continue"}
        </button>
      </div>
    </div>
  );
}

function HomeTab({ state, refresh }) {
  const score = state.score?.totalScore || 0;
  const focusTasks = useMemo(() => {
    const pending = (state.tasks || []).filter((task) => !task.completedToday);
    const sourcePriority = {
      manual: 0,
      ai: 1,
      resume_action: 2,
      default: 3
    };
    return pending
      .slice()
      .sort((a, b) => {
        const sourceRank = (sourcePriority[a.source] ?? 4) - (sourcePriority[b.source] ?? 4);
        if (sourceRank !== 0) return sourceRank;
        return (b.id || 0) - (a.id || 0);
      })
      .slice(0, 3);
  }, [state.tasks]);

  const level = useMemo(() => {
    if (score > 800) return "Placement Ready";
    if (score > 600) return "Strong";
    if (score > 400) return "Competitive";
    if (score > 200) return "Developing";
    return "Beginner";
  }, [score]);

  return (
    <div className="space-y-4">
      <section className="glass rounded-panel p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm uppercase tracking-[0.25em] text-slate-400">Today</div>
            <h2 className="mt-2 text-2xl font-bold">{level}</h2>
            <p className="mt-2 max-w-[16rem] text-sm text-slate-300">Keep the streak alive and stack points on the areas recruiters care about.</p>
          </div>
          <ScoreRing score={score} label="Score" />
        </div>
      </section>
      <StreakBar streak={state.streak?.currentStreak || 0} />
      <section className="glass rounded-panel p-5">
        <div className="flex items-center justify-between">
          <div className="text-lg font-semibold">Today's Focus</div>
          <button onClick={refresh} className="text-sm text-violet-200">Refresh</button>
        </div>
        <div className="mt-4 space-y-3">
          {(focusTasks || []).map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onComplete={task.completedToday ? null : async () => {
                await api("/tasks/complete", { method: "POST", body: JSON.stringify({ task_id: task.id }) });
                refresh();
              }}
              actionLabel={task.completedToday ? "Completed" : "Mark done"}
            />
          ))}
          {focusTasks.length === 0 && <div className="text-sm text-slate-300">All focus tasks are done for today.</div>}
        </div>
      </section>
      <section className="glass rounded-panel border border-warning/40 p-5">
        <div className="text-xs uppercase tracking-[0.2em] text-warning">6 PM Nudge</div>
        <p className="mt-2 text-base">{state.motivation}</p>
      </section>
    </div>
  );
}

function TasksTab({ state, refresh }) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  return (
    <div className="space-y-5 pb-24">
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">✦ AI Suggested This Week</h2>
          <button onClick={async () => {
            await api("/tasks/ai-suggestions/refresh", { method: "POST" });
            refresh();
          }} className="rounded-full bg-white/10 px-3 py-2 text-sm">Refresh suggestions</button>
        </div>
        <div className="space-y-3">
          {(state.aiSuggestions || []).map((task) => (
            <div key={task.id} className="glass rounded-panel border border-brand/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold">{task.task_name}</div>
                  <div className="mt-2 text-sm text-slate-300">{task.why}</div>
                </div>
                <span className="rounded-full bg-brand/20 px-3 py-1 text-sm">{task.points} pts</span>
              </div>
              <div className="mt-3 text-sm text-slate-300">{task.estimated_time}</div>
              <div className="mt-4 flex gap-2">
                <button onClick={async () => {
                  await api("/tasks/ai-suggestions/accept", { method: "POST", body: JSON.stringify({ suggestion_id: task.id }) });
                  refresh();
                }} className="flex-1 rounded-2xl bg-streak px-4 py-3 font-semibold">Add to My Tasks</button>
                <button onClick={async () => {
                  await api(`/tasks/ai-suggestions/${task.id}/dismiss`, { method: "POST" });
                  refresh();
                }} className="rounded-2xl border border-white/10 px-4 py-3">Not relevant</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">My Custom Tasks</h2>
        <div className="space-y-3">
          {(state.tasks || []).filter((task) => task.source === "manual" || task.source === "resume_action" || task.source === "ai").map((task) => (            <TaskCard
              key={task.id}
              task={task}
              onClick={task.source === "manual" ? () => {
                setEditingTask({
                  task_id: task.id,
                  name: task.taskName,
                  desc: task.description,
                  category: task.category,
                  points: task.points,
                  repeat: task.repeatType,
                  due_date: task.dueDate || ""
                });
                setSheetOpen(true);
              } : undefined}
              onComplete={task.completedToday ? null : async () => {
                await api("/tasks/complete", { method: "POST", body: JSON.stringify({ task_id: task.id }) });
                refresh();
              }}
              onDelete={async () => {
                await api(`/tasks/${task.id}`, { method: "DELETE" });
                refresh();
              }}
            />
          ))}
        </div>
      </section>

      <button onClick={() => {
        setEditingTask(null);
        setSheetOpen(true);
      }} className="fixed bottom-24 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-3xl shadow-glow">+</button>
      <AddTaskSheet
        open={sheetOpen}
        initialTask={editingTask}
        onClose={() => {
          setSheetOpen(false);
          setEditingTask(null);
        }}
        onSave={async (form) => {
          await api("/tasks/manual", { method: "POST", body: JSON.stringify(form) });
          setSheetOpen(false);
          setEditingTask(null);
          refresh();
        }}
      />
    </div>
  );
}

function CompaniesTab({ state, refresh }) {
  const emptyForm = { name: "", role: "", email: "", phone: "", ctc: "", eligibility: "", visit_date: "", status: "not_started", targeting: true };
  const [form, setForm] = useState(emptyForm);
  const [editingCompanyId, setEditingCompanyId] = useState(null);

  return (
    <div className="space-y-4 pb-24">
      <div className="glass rounded-panel p-4">
        <div className="text-lg font-semibold">{editingCompanyId ? "Update Company" : "Track a Company"}</div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <input className="rounded-2xl bg-white/5 p-3 outline-none" placeholder="Company" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="rounded-2xl bg-white/5 p-3 outline-none" placeholder="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
          <input className="rounded-2xl bg-white/5 p-3 outline-none" placeholder="Mail ID" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="rounded-2xl bg-white/5 p-3 outline-none" placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input className="rounded-2xl bg-white/5 p-3 outline-none" placeholder="CTC" value={form.ctc} onChange={(e) => setForm({ ...form, ctc: e.target.value })} />
          <input className="rounded-2xl bg-white/5 p-3 outline-none" placeholder="Eligibility %" value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} />
          <input type="date" className="rounded-2xl bg-white/5 p-3 outline-none" value={form.visit_date} onChange={(e) => setForm({ ...form, visit_date: e.target.value })} />
          <select className="rounded-2xl bg-white/5 p-3 outline-none" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="not_started">Not started</option>
            <option value="prepping">Prepping</option>
            <option value="ready">Ready</option>
          </select>
        </div>
        <div className="mt-4 flex gap-2">
          <button onClick={async () => {
            if (editingCompanyId) {
              await api(`/companies/${editingCompanyId}`, { method: "PATCH", body: JSON.stringify(form) });
            } else {
              await api("/companies", { method: "POST", body: JSON.stringify(form) });
            }
            setForm(emptyForm);
            setEditingCompanyId(null);
            refresh();
          }} className="w-full rounded-2xl bg-brand px-4 py-3 font-semibold">
            {editingCompanyId ? "Update Company" : "Save Company"}
          </button>
          {editingCompanyId && (
            <button onClick={() => {
              setEditingCompanyId(null);
              setForm(emptyForm);
            }} className="rounded-2xl border border-white/10 px-4 py-3">
              Cancel
            </button>
          )}
        </div>
      </div>
      {(state.companies || []).map((company) => (
        <CompanyCard
          key={company.id}
          company={company}
          onEdit={() => {
            setEditingCompanyId(company.id);
            setForm({
              name: company.name || "",
              role: company.role || "",
              email: company.email || "",
              phone: company.phone || "",
              ctc: company.ctc || "",
              eligibility: company.eligibility || "",
              visit_date: company.visitDate || "",
              status: company.status || "not_started",
              targeting: Boolean(company.targeting)
            });
          }}
        />
      ))}
    </div>
  );
}

function ChatTab() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);

  async function ask(question) {
    const next = [...messages, { role: "user", content: question }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setTyping(true);
    const answer = await streamChat(next, (chunk) => {
      setMessages([...next, { role: "assistant", content: chunk }]);
    });
    setMessages([...next, { role: "assistant", content: answer }]);
    setTyping(false);
  }

  return (
    <div className="flex h-[calc(100vh-9rem)] flex-col">
      <div className="scroll-hidden flex gap-2 overflow-x-auto pb-3">
        {questionChips.map((item) => (
          <button key={item} onClick={() => ask(item)} className="whitespace-nowrap rounded-full bg-white/10 px-4 py-2 text-sm">{item}</button>
        ))}
      </div>
      <div className="mt-3 flex-1 space-y-3 overflow-y-auto pb-6">
        {messages.map((message, index) => (
          <div key={index} className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm ${message.role === "user" ? "ml-auto bg-brand" : "glass"}`}>
            {message.content || (typing ? "..." : "")}
          </div>
        ))}
      </div>
      <div className="glass sticky bottom-20 mt-auto flex gap-2 rounded-3xl p-2">
        <input className="flex-1 bg-transparent px-3 outline-none" placeholder="Ask your doubt..." value={input} onChange={(event) => setInput(event.target.value)} />
        <button onClick={() => {
          if (input.trim()) {
            ask(input.trim());
            setInput("");
          }
        }} className="rounded-2xl bg-streak px-4 py-3 font-semibold">Send</button>
      </div>
    </div>
  );
}

function ProfileTab({ state, refresh }) {
  const [uploading, setUploading] = useState(false);
  const analysis = state.analysis;
  const sections = analysis?.sections || {};

  return (
    <div className="space-y-4 pb-24">
      <section className="glass rounded-panel p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm uppercase tracking-[0.25em] text-slate-400">Resume Analysis</div>
            <div className="mt-2 text-2xl font-bold">{analysis?.level || "No resume yet"}</div>
          </div>
          <ScoreRing score={analysis?.overall_score || 0} label="/100" max={100} />
        </div>
        <label className="mt-4 flex cursor-pointer items-center justify-center rounded-2xl border border-dashed border-white/20 px-4 py-4 text-sm text-slate-300">
          <input
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={async (event) => {
              if (!event.target.files?.[0]) return;
              setUploading(true);
              try {
                await uploadResume(event.target.files[0]);
                await refresh();
              } finally {
                setUploading(false);
              }
            }}
          />
          {uploading ? "Analysing your resume..." : "Upload your current resume to get a personalised action plan"}
        </label>
      </section>

      {analysis && (
        <>
          <section className="glass rounded-panel p-5">
            <div className="text-lg font-semibold">Section Scores</div>
            <div className="mt-4 space-y-3">
              {Object.entries(sections).map(([key, value]) => (
                <div key={key}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="capitalize">{key.replace("_", " ")}</span>
                    <span>{value.score}</span>
                  </div>
                  <div className="h-3 rounded-full bg-white/5">
                    <div className="h-3 rounded-full bg-gradient-to-r from-brand to-streak transition-all duration-700" style={{ width: `${value.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section className="glass rounded-panel p-5">
            <div className="text-lg font-semibold">What's Missing</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(analysis.missing || []).map((item) => (
                <span key={item} className="rounded-full border border-red-400/50 bg-red-500/10 px-3 py-1 text-sm text-red-100">{item}</span>
              ))}
            </div>
            <div className="mt-5 text-lg font-semibold">Strengths</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(analysis.strengths || []).map((item) => (
                <span key={item} className="rounded-full border border-emerald-400/50 bg-emerald-500/10 px-3 py-1 text-sm text-emerald-100">{item}</span>
              ))}
            </div>
          </section>
            <section className="space-y-3">
              {(analysis.top_action_items || []).map((item) => {
                const border =
                  item.priority === "high"
                    ? "border-red-400/60"
                    : item.priority === "medium"
                    ? "border-warning/60"
                    : "border-streak/60";

                return (
                  <div key={item.task} className={`glass rounded-panel border ${border} p-4`}>
                    <div className="font-semibold">{item.task}</div>
                    <div className="mt-2 text-sm capitalize text-slate-300">
                      {item.category} • {item.priority} priority
                    </div>
                    <button
                      onClick={async () => {
                        await api("/resume/analysis/action-item", {
                          method: "POST",
                          body: JSON.stringify(item),
                        });
                        refresh();
                      }}
                      className="mt-4 rounded-2xl bg-brand px-4 py-3 text-sm font-semibold"
                    >
                      + Add as Task
                    </button>
                  </div>
                );
              })}
            </section>
        </>
      )}
    </div>
  );
}

export default function App() {
  const [user] = useState({ authenticated: true });
  const [tab, setTab] = useState("Home");
  const [theme, setTheme] = useState(() => localStorage.getItem("resumerun-theme") || "dark");
  const { state, refresh } = useAppData(Boolean(user));

  useEffect(() => {
    const isLight = theme === "light";
    localStorage.setItem("resumerun-theme", theme);
    document.body.classList.toggle("theme-light", isLight);
    document.body.classList.toggle("theme-dark", !isLight);
  }, [theme]);

  const content = {
    Home: <HomeTab state={state} refresh={refresh} />,
    Tasks: <TasksTab state={state} refresh={refresh} />,
    Companies: <CompaniesTab state={state} refresh={refresh} />,
    Chat: <ChatTab />,
    Profile: <ProfileTab state={state} refresh={refresh} />
  }[tab];

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 pb-28 pt-5">
      <header className="mb-5 flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.35em] text-slate-400">ResumeRun</div>
          <div className="mt-1 text-2xl font-bold">Placement mode</div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))} className="rounded-full bg-white/10 px-4 py-2 text-sm">
            {theme === "dark" ? "Light" : "Dark"}
          </button>
          <button onClick={() => subscribeToPush(import.meta.env.VITE_VAPID_PUBLIC_KEY)} className="rounded-full bg-white/10 px-4 py-2 text-sm">Enable alerts</button>
        </div>
      </header>
      {state.error && <div className="mb-4 rounded-2xl bg-red-500/10 p-3 text-sm text-red-100">{state.error}</div>}
      {state.loading ? <div className="glass rounded-panel p-5 text-sm text-slate-300">Loading your dashboard...</div> : content}
      <nav className="glass fixed bottom-4 left-1/2 z-20 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between rounded-[2rem] border border-white/10 px-2 py-2">
        {tabs.map((item) => (
          <button key={item} onClick={() => setTab(item)} className={`rounded-[1.25rem] px-3 py-3 text-xs font-semibold ${tab === item ? "bg-brand text-white" : "text-slate-300"}`}>
            {item}
          </button>
        ))}
      </nav>
    </div>
  );
}
