"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false }).catch(() => null);
    if (res?.ok && !res.error) return window.location.assign("/admin/dashboard");
    setError(!res ? "Pas de connexion. Vérifiez votre réseau, puis réessayez."
      : res.code === "trop-de-tentatives" ? "Trop de tentatives. Réessayez dans 15 minutes."
      : "E-mail ou mot de passe incorrect.");
    setLoading(false);
  };

  return (
    <div className="login">
      <div className="login__left">
        <Link href="/" className="login__back"><ArrowLeft /> Retour au site</Link>
        <form className="login__form" onSubmit={submit}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={56} height={56} />
          <h1>Votre atelier</h1>
          <p className="mute">Connectez-vous pour gérer votre portfolio.</p>
          <label className="f"><span>E-mail</span><input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <div className="f"><label htmlFor="pwd">Mot de passe</label>
            <span className="pwd">
              <input id="pwd" type={show ? "text" : "password"} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" aria-label={show ? "Cacher le mot de passe" : "Afficher le mot de passe"} onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</button>
            </span>
          </div>
          {error && <p role="alert" className="bad">{error}</p>}
          <button className="b b--full" disabled={loading}>{loading ? "Connexion…" : "Se connecter"}</button>
        </form>
      </div>
      <div className="login__cloth" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => <span key={i} className="tissu" style={{ "--i": i } as React.CSSProperties}><i /></span>)}
      </div>
    </div>
  );
}
