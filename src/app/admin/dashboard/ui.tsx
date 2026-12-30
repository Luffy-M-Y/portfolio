"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Check, CircleAlert, X } from "lucide-react";

type Question = { title: string; text: string; action: string };
type Toast = { id: number; text: string; bad: boolean };
type Admin = {
  notify: (text: string, bad?: boolean) => void;
  ask: (question: Question) => Promise<boolean>;
};

const AdminContext = createContext<Admin | null>(null);

export function useAdmin(): Admin {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin hors du dashboard");
  return value;
}

/** Écriture dans l'admin : rend le message d'erreur du serveur, ou null si tout est enregistré. */
export async function send(url: string, method: "POST" | "PUT" | "DELETE", body?: unknown): Promise<string | null> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => null);
  if (res?.ok) return null;
  if (!res) return "Pas de connexion. Vérifiez votre réseau, puis réessayez.";
  if (res.status === 401) return "Session expirée. Reconnectez-vous dans un autre onglet, puis réessayez ici.";
  return (await res.json().catch(() => null))?.error ?? "Enregistrement impossible. Réessayez.";
}

export async function load<T>(url: string): Promise<T[] | null> {
  const data = await fetch(url, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
  return Array.isArray(data) ? data : null;
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [question, setQuestion] = useState<(Question & { answer: (yes: boolean) => void }) | null>(null);
  const count = useRef(0);

  const close = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const notify = useCallback((text: string, bad = false) => {
    const id = ++count.current;
    setToasts((all) => [...all.slice(-2), { id, text, bad }]);
    window.setTimeout(() => close(id), bad ? 9000 : 3600);
  }, [close]);
  const ask = useCallback((q: Question) => new Promise<boolean>((resolve) => {
    setQuestion({ ...q, answer: (yes) => { setQuestion(null); resolve(yes); } });
  }), []);
  const value = useMemo(() => ({ notify, ask }), [notify, ask]);

  return (
    <AdminContext.Provider value={value}>
      {children}
      {question && (
        <Modal className="ask" label={question.title} onClose={() => question.answer(false)}>
          <h2>{question.title}</h2>
          <p>{question.text}</p>
          <div className="acts acts--end">
            <button type="button" className="b b--line" autoFocus onClick={() => question.answer(false)}>Annuler</button>
            <button type="button" className="b b--red" onClick={() => question.answer(true)}>{question.action}</button>
          </div>
        </Modal>
      )}
      <div className="toasts" role="status">
        {toasts.map((t) => (
          <div key={t.id} className="toast" data-bad={t.bad || undefined}>
            {t.bad ? <CircleAlert /> : <Check />}
            <span>{t.text}</span>
            <button type="button" aria-label="Fermer le message" onClick={() => close(t.id)}><X /></button>
          </div>
        ))}
      </div>
    </AdminContext.Provider>
  );
}

/** Fenêtre modale native : focus gardé dedans, Échap pour fermer. */
export function Modal({ className, label, onClose, children }: { className: string; label: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const before = document.activeElement as HTMLElement | null;
    if (dialog && !dialog.open) dialog.showModal();
    // On rend sa place au clavier : la fenêtre disparaît, le bouton qui l'a ouverte reprend le focus.
    return () => { dialog?.close(); before?.focus(); };
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className={`${className}__in`}>{children}</div>
    </dialog>
  );
}

export const LEVELS = ["Débutant", "Intermédiaire", "Avancé"];

/** Niveau en trois mailles, comme sur le site : on clique la maille voulue. */
export function LevelPicker({ value, onChange, name, disabled }: { value: string; onChange: (level: string) => void; name: string; disabled?: boolean }) {
  const n = LEVELS.indexOf(value) + 1;
  return (
    <div className="level" role="group" aria-label={`Niveau de ${name}`}>
      <span className="level__name">{value}</span>
      <span className="level__set">
        {LEVELS.map((level, i) => (
          <button key={level} type="button" aria-label={level} title={level} aria-pressed={value === level} disabled={disabled}
            data-on={i < n || undefined} onClick={() => { if (value !== level) onChange(level); }}><i /></button>
        ))}
      </span>
    </div>
  );
}
