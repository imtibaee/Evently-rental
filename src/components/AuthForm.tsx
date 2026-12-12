"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("CUSTOMER");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role, phone, address })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not sign in.");
      const userRole = result.user.role;
      router.push(userRole === "ADMIN" ? "/admin" : userRole === "PROVIDER" ? "/provider" : "/customer");
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setLoading(false); }
  };

  return <div className="auth-page"><div className="auth-visual"><Link href="/" className="brand-lockup auth-brand"><div className="brand-mark">E</div><div><strong>Evently</strong><small>RENTAL PLATFORM</small></div></Link><div className="auth-visual-content"><span className="eyebrow">EVENT PLANNING, SIMPLIFIED</span><h1>Everything your event needs, in one place.</h1><p>Find trusted suppliers, compare rentals and services, and organise your event with confidence.</p><div className="auth-feature-row"><span>01 / Discover</span><span>02 / Book</span><span>03 / Celebrate</span></div></div><div className="auth-visual-bottom">Event Consultant Management & Rental System</div></div>
    <div className="auth-form-side"><div className="auth-form-wrap"><div className="auth-mobile-brand"><div className="brand-mark">E</div><strong>Evently</strong></div><span className="eyebrow">{mode === "login" ? "WELCOME BACK" : "JOIN EVENTLY"}</span><h2>{mode === "login" ? "Sign in to your account" : "Create your account"}</h2><p className="auth-subtitle">{mode === "login" ? "Enter your details to continue to your workspace." : "Choose how you want to use the platform."}</p>
      <form className="auth-form" onSubmit={submit}>
        {mode === "register" && <><label>Full name<div className="input-icon-wrap"><UserRound size={17}/><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your full name" required/></div></label><label>Account type<select value={role} onChange={(event) => setRole(event.target.value)}><option value="CUSTOMER">Customer — book rentals and services</option><option value="PROVIDER">Supplier — list rentals and accept bookings</option></select></label><label>Phone number <span className="optional-label">(optional)</span><input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="01XXXXXXXXX"/></label><label>Address <span className="optional-label">(optional)</span><input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Area, city"/></label></>}
        <label>Email address<div className="input-icon-wrap"><Mail size={17}/><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required/></div></label>
        <label>Password<div className="input-icon-wrap"><LockKeyhole size={17}/><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" minLength={6} required/><button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
        {error && <div className="form-error">{error}</div>}
        <button type="submit" className="button button-primary button-full auth-submit" disabled={loading}>{loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}<ArrowRight size={16}/></button>
      </form>
      <p className="auth-switch">{mode === "login" ? "New to Evently?" : "Already have an account?"} <Link href={mode === "login" ? "/register" : "/login"}>{mode === "login" ? "Create an account" : "Sign in"}</Link></p>
      {mode === "login" && <div className="demo-credentials"><strong>Demo accounts</strong><span>Admin: admin@eventrent.com</span><span>Supplier: supplier@eventrent.com</span><span>Customer: customer@eventrent.com</span><small>Password for all: Demo123!</small></div>}
    </div></div>
  </div>;
}
