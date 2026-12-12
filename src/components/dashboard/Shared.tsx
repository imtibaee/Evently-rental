"use client";

import { useState } from "react";
import { Star, MapPin, Heart, MessageCircle, CalendarDays, Package } from "lucide-react";
import type { Action } from "./types";

export function money(value: number) {
  return `৳${Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
}

export function dateText(value: string | Date) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-BD", { day: "numeric", month: "short", year: "numeric" });
}

export function Status({ value }: { value: string }) {
  const normalized = String(value || "PENDING").toLowerCase();
  return <span className={`status status-${normalized}`}>{normalized.replaceAll("_", " ")}</span>;
}

export function StatCards({ items }: { items: { label: string; value: string | number; hint?: string; icon?: React.ReactNode }[] }) {
  return <div className="stat-grid">{items.map((item) => <div className="stat-card" key={item.label}>
    <div className="stat-top"><span>{item.label}</span><span className="stat-icon">{item.icon}</span></div>
    <strong>{item.value}</strong>{item.hint && <small>{item.hint}</small>}
  </div>)}</div>;
}

export function Empty({ title, description }: { title: string; description?: string }) {
  return <div className="empty-state"><div className="empty-icon"><Package size={22}/></div><strong>{title}</strong><span>{description || "There is nothing here yet."}</span></div>;
}

export function SectionHead({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return <div className="section-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{right}</div>;
}

export function ListingCard({ listing, saved = false, onSave, onBook, onMessage }: {
  listing: any; saved?: boolean; onSave?: () => void; onBook?: (startDate: string, endDate: string, quantity: number) => void; onMessage?: () => void;
}) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const imageUrl = listing.images?.[0]?.imageUrl;
  return <article className="listing-card">
    <div className="listing-image">
      {imageUrl ? <img src={imageUrl} alt={listing.title} /> : <div className="image-placeholder"><Package size={28}/></div>}
      {onSave && <button className={`save-button ${saved ? "is-saved" : ""}`} onClick={onSave} title="Save to wishlist"><Heart size={17} fill={saved ? "currentColor" : "none"}/></button>}
      <span className="image-tag">{listing.listingType?.toLowerCase() || "rental"}</span>
    </div>
    <div className="listing-body">
      <div className="listing-meta"><span>{listing.category?.name || "Event service"}</span>
        <span className="rating"><Star size={13} fill="currentColor"/> {Number(listing.averageRating || 0).toFixed(1)} ({listing.reviewCount ?? listing.reviews?.length ?? 0})</span>
      </div>
      <h3>{listing.title}</h3>
      <p className="listing-description">{listing.description}</p>
      <div className="listing-location"><MapPin size={14}/>{listing.location || "Location not set"} · by {listing.provider?.name || "Supplier"}</div>
      <div className="listing-price"><strong>{money(listing.pricePerDay)}</strong><span>/ day</span><small>{listing.stockQuantity} in stock</small></div>
      {expanded && <div className="booking-mini-form">
        <label>Start date<input type="date" value={start} min={new Date().toISOString().slice(0, 10)} onChange={(event) => setStart(event.target.value)}/></label>
        <label>End date<input type="date" value={end} min={start || new Date().toISOString().slice(0, 10)} onChange={(event) => setEnd(event.target.value)}/></label>
        <label>Qty<input type="number" min="1" max={listing.stockQuantity} value={quantity} onChange={(event) => setQuantity(Math.max(1, Number(event.target.value)))}/></label>
        <button className="button button-primary button-full" disabled={!start || !end || end <= start} onClick={() => onBook?.(start, end, quantity)}>Request booking</button>
      </div>}
      <div className="listing-actions">
        {onBook && <button className="button button-primary" onClick={() => setExpanded((value) => !value)}><CalendarDays size={15}/>{expanded ? "Close" : "Book dates"}</button>}
        {onMessage && <button className="button button-outline" onClick={onMessage}><MessageCircle size={15}/>Message supplier</button>}
      </div>
    </div>
  </article>;
}

export function TableWrap({ children }: { children: React.ReactNode }) {
  return <div className="table-scroll"><table className="data-table">{children}</table></div>;
}

export function NotificationsPanel({ data, act }: { data: any; act: Action }) {
  const notifications = data.notifications || [];
  return <>
    <SectionHead title="Notifications" subtitle="Updates about bookings, listings, payments and your account."
      right={<button className="button button-outline" onClick={() => act("/api/notifications", "PATCH", { all: true }, "All notifications marked as read.")}>Mark all read</button>}/>
    {notifications.length ? <div className="notification-list">{notifications.map((item: any) => <div className={`notification-item ${item.readAt ? "is-read" : ""}`} key={item.id}>
      <div className="notification-dot"/><div className="notification-content"><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small></div>
      {!item.readAt && <button className="text-button" onClick={() => act("/api/notifications", "PATCH", { id: item.id }, "Marked as read.")}>Mark read</button>}
    </div>)}</div> : <Empty title="You're all caught up" description="New activity will appear here."/>}
  </>;
}

export function ProfilePanel({ user, act }: { user: any; act: Action }) {
  const [name, setName] = useState(user.name || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [address, setAddress] = useState(user.address || "");
  return <>
    <SectionHead title="My profile" subtitle="Update the contact details shared with customers and suppliers."/>
    <form className="form-card form-narrow" onSubmit={async (event) => { event.preventDefault(); try { await act("/api/profile", "PATCH", { name, phone, address }, "Profile updated."); } catch { /* parent displays action error */ } }}>
      <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required/></label>
      <label>Email address<input value={user.email} disabled/></label>
      <label>Phone<input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="01XXXXXXXXX"/></label>
      <label>Address<input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Area, city"/></label>
      <button className="button button-primary" type="submit">Save profile</button>
    </form>
  </>;
}
