"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, CalendarDays, Heart, Wallet, Package, Star, CheckCircle2 } from "lucide-react";
import { money, dateText, Status, StatCards, Empty, SectionHead, TableWrap, ListingCard, NotificationsPanel, ProfilePanel } from "./Shared";
import { MessagesPanel } from "./MessagesPanel";
import type { Action, DashboardData } from "./types";

export function CustomerWorkspace({ active, data, act, setToast, setActive }: {
  active: string; data: DashboardData; act: Action; setToast: (message: string) => void; setActive: (tab: string) => void;
}) {
  const [selectedContact, setSelectedContact] = useState("");
  if (active === "Explore rentals") return <ExplorePanel data={data} act={act} setToast={setToast} setActive={setActive} setSelectedContact={setSelectedContact}/>;
  if (active === "My bookings") return <MyBookingsPanel data={data} act={act}/>;
  if (active === "Event packages") return <EventPackagesPanel data={data} act={act}/>;
  if (active === "Build my event") return <CustomBuilder data={data} act={act}/>;
  if (active === "Wishlist") return <WishlistPanel data={data} act={act}/>;
  if (active === "Budget estimator") return <BudgetPanel/>;
  if (active === "Messages") return <MessagesPanel user={data.user} contacts={getProviderContacts(data)} act={act} selectedId={selectedContact} setSelectedId={setSelectedContact}/>;
  if (active === "Notifications") return <NotificationsPanel data={data} act={act}/>;
  if (active === "My profile") return <ProfilePanel user={data.user} act={act}/>;
  return <Empty title="Choose a section"/>;
}

function getProviderContacts(data: any) {
  return [
    ...(data.listings || []).map((listing: any) => listing.provider),
    ...(data.bookings || []).map((booking: any) => booking.listing?.provider),
    ...(data.eventBookings || []).map((booking: any) => booking.eventPackage?.provider)
  ];
}

function ExplorePanel({ data, act, setToast, setActive, setSelectedContact }: {
  data: DashboardData; act: Action; setToast: (message: string) => void;
  setActive: (tab: string) => void; setSelectedContact: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("newest");
  const savedIds = useMemo(() => new Set((data.wishlist || []).map((item: any) => item.listingId)), [data.wishlist]);
  const listings = useMemo(() => {
    const filtered = (data.listings || []).filter((item: any) => {
      const searchMatch = !query || `${item.title} ${item.description} ${item.location} ${item.category?.name} ${item.provider?.name}`.toLowerCase().includes(query.toLowerCase());
      const categoryMatch = category === "all" || item.categoryId === category;
      return searchMatch && categoryMatch;
    });
    if (sort === "price-low") filtered.sort((a: any, b: any) => a.pricePerDay - b.pricePerDay);
    if (sort === "price-high") filtered.sort((a: any, b: any) => b.pricePerDay - a.pricePerDay);
    if (sort === "rating") filtered.sort((a: any, b: any) => (b.averageRating || 0) - (a.averageRating || 0));
    return filtered;
  }, [data.listings, query, category, sort]);
  const book = async (listingId: string, startDate: string, endDate: string, quantity: number) => {
    const response = await fetch(`/api/availability?listingId=${listingId}&startDate=${startDate}&endDate=${endDate}`, { cache: "no-store" });
    const result = await response.json();
    if (!response.ok || result.remaining < quantity) {
      setToast(result.remaining === 0 ? "This listing is fully booked for those dates." : `Only ${result.remaining || 0} unit(s) available for those dates.`);
      return;
    }
    await act("/api/bookings", "POST", { listingId, startDate, endDate, quantity }, "Booking request sent to supplier.");
  };
  return <>
    <div className="welcome-banner explore-banner"><div><span className="eyebrow">FIND YOUR EVENT NEEDS</span><h2>Make your event happen.</h2><p>Browse equipment, transport and event services from local suppliers.</p></div><div className="welcome-art"><div className="welcome-circle"><Search size={42}/></div></div></div>
    <SectionHead title="Explore rentals & services" subtitle={`${listings.length} approved listings available to book.`}/>
    <div className="search-toolbar"><div className="search-field"><Search size={18}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search sound, lighting, decoration, location…"/></div>
      <div className="select-with-icon"><SlidersHorizontal size={16}/><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{(data.categories || []).map((item: any) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
      <select className="sort-select" value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Newest first</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="rating">Top rated</option></select>
    </div>
    {listings.length ? <div className="listing-grid">{listings.map((listing: any) => <ListingCard key={listing.id} listing={listing} saved={savedIds.has(listing.id)} onSave={() => act("/api/wishlist", "POST", { listingId: listing.id }, savedIds.has(listing.id) ? "Removed from wishlist." : "Saved to wishlist.")} onBook={(start, end, quantity) => book(listing.id, start, end, quantity)} onMessage={() => { setSelectedContact(listing.provider.id); setActive("Messages"); }}/>)}</div> : <Empty title="No matching listings" description="Try another keyword or choose a different category."/>}
  </>;
}

function MyBookingsPanel({ data, act }: { data: DashboardData; act: Action }) {
  const bookings = data.bookings || [];
  const eventBookings = data.eventBookings || [];
  return <>
    <SectionHead title="My bookings" subtitle="Track rental and event package requests, payments and completed bookings."/>
    <div className="panel-card"><h3 className="panel-title">Rental bookings</h3>
      {bookings.length ? <div className="booking-card-list">{bookings.map((item: any) => <CustomerBookingCard key={item.id} item={item} act={act} alreadyReviewed={(data.myReviews || []).some((review: any) => review.listingId === item.listingId)}/> )}</div> : <Empty title="No rental bookings yet" description="Explore rentals and send your first booking request."/>}
    </div>
    <div className="panel-card space-top"><h3 className="panel-title">Event package bookings</h3>
      {eventBookings.length ? <div className="booking-card-list">{eventBookings.map((item: any) => <EventBookingCard key={item.id} item={item} act={act}/> )}</div> : <Empty title="No event package bookings yet"/>}
    </div>
    {data.myReviews?.length > 0 && <div className="panel-card space-top"><SectionHead title="Reviews you have submitted"/>{data.myReviews.map((review: any) => <div className="simple-row" key={review.id}><div><strong>{review.listing.title}</strong><small>{review.comment}</small></div><span className="review-stars">{"★".repeat(review.rating)}</span></div>)}</div>}
  </>;
}

function CustomerBookingCard({ item, act, alreadyReviewed }: { item: any; act: Action; alreadyReviewed: boolean }) {
  const [paying, setPaying] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bKash");
  const [reference, setReference] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const paid = (item.payments || []).filter((payment: any) => payment.status === "PAID").reduce((sum: number, payment: any) => sum + payment.amount, 0);
  const remaining = Math.max(0, item.totalCost - paid);
  const canReview = item.status === "COMPLETED" && !alreadyReviewed;
  return <article className="customer-booking-card"><div className="customer-booking-main"><div className="booking-thumb">{item.listing?.images?.[0]?.imageUrl ? <img src={item.listing.images[0].imageUrl} alt=""/> : <Package size={22}/>}</div><div className="booking-info"><strong>{item.listing?.title}</strong><small>Supplier: {item.listing?.provider?.name} · {item.quantity} unit(s)</small><small>{dateText(item.startDate)} – {dateText(item.endDate)}</small><div className="booking-tags"><Status value={item.status}/><span>Payment: {paid >= item.totalCost ? "Paid" : paid > 0 ? "Part-paid" : "Unpaid"}</span></div></div></div><div className="booking-total"><strong>{money(item.totalCost)}</strong><small>{remaining > 0 ? `${money(remaining)} remaining` : "Fully paid"}</small>
      <div className="inline-actions">{["PENDING", "CONFIRMED"].includes(item.status) && <button className="button button-small button-outline" onClick={() => act(`/api/bookings/${item.id}`, "PATCH", { status: "CANCELLED" }, "Booking cancelled.")}>Cancel</button>}{item.status === "CONFIRMED" && remaining > 0 && <button className="button button-small button-primary" onClick={() => { setAmount(String(remaining)); setPaying((value) => !value); }}>Pay now</button>}{canReview && <button className="button button-small button-outline" onClick={() => setReviewing((value) => !value)}>Write review</button>}</div>
    </div>
    {paying && remaining > 0 && <form className="inline-payment-form" onSubmit={async (event) => { event.preventDefault(); await act("/api/payments", "POST", { bookingId: item.id, amount: Number(amount), method, transactionRef: reference }, "Demo payment recorded successfully."); setPaying(false); }}><strong>Record payment <small>(demo mode)</small></strong><div className="form-row"><label>Amount<input type="number" min="1" max={remaining} value={amount} onChange={(event) => setAmount(event.target.value)}/></label><label>Method<select value={method} onChange={(event) => setMethod(event.target.value)}><option>bKash</option><option>Nagad</option><option>Card</option><option>Cash</option></select></label></div><label>Transaction reference <span className="optional-label">(optional)</span><input value={reference} onChange={(event) => setReference(event.target.value)}/></label><button className="button button-primary button-small" type="submit">Record payment</button></form>}
    {reviewing && <form className="inline-payment-form" onSubmit={async (event) => { event.preventDefault(); await act("/api/reviews", "POST", { listingId: item.listingId, rating: Number(rating), comment }, "Review submitted."); setReviewing(false); }}><strong>Review this listing</strong><div className="form-row"><label>Rating<select value={rating} onChange={(event) => setRating(event.target.value)}><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></select></label><label>Comment<input value={comment} onChange={(event) => setComment(event.target.value)} required/></label></div><button className="button button-primary button-small" type="submit">Submit review</button></form>}
  </article>;
}

function EventBookingCard({ item, act }: { item: any; act: Action }) {
  const [paying, setPaying] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bKash");
  const paid = (item.payments || []).filter((payment: any) => payment.status === "PAID").reduce((sum: number, payment: any) => sum + payment.amount, 0);
  const remaining = Math.max(0, item.totalCost - paid);
  return <article className="customer-booking-card"><div className="customer-booking-main"><div className="booking-thumb"><CalendarDays size={22}/></div><div className="booking-info"><strong>{item.eventPackage?.name}</strong><small>Supplier: {item.eventPackage?.provider?.name}</small><small>Event date: {dateText(item.eventDate)}</small><div className="booking-tags"><Status value={item.status}/><span>{remaining > 0 ? "Payment due" : "Paid"}</span></div></div></div><div className="booking-total"><strong>{money(item.totalCost)}</strong><small>{remaining > 0 ? `${money(remaining)} remaining` : "Fully paid"}</small><div className="inline-actions">{["PENDING", "CONFIRMED"].includes(item.status) && <button className="button button-small button-outline" onClick={() => act(`/api/event-bookings/${item.id}`, "PATCH", { status: "CANCELLED" }, "Event booking cancelled.")}>Cancel</button>}{item.status === "CONFIRMED" && remaining > 0 && <button className="button button-small button-primary" onClick={() => { setAmount(String(remaining)); setPaying((value) => !value); }}>Pay now</button>}</div></div>
    {paying && <form className="inline-payment-form" onSubmit={async (event) => { event.preventDefault(); await act("/api/payments", "POST", { eventBookingId: item.id, amount: Number(amount), method }, "Demo payment recorded successfully."); setPaying(false); }}><strong>Record payment <small>(demo mode)</small></strong><div className="form-row"><label>Amount<input type="number" min="1" max={remaining} value={amount} onChange={(event) => setAmount(event.target.value)}/></label><label>Method<select value={method} onChange={(event) => setMethod(event.target.value)}><option>bKash</option><option>Nagad</option><option>Card</option><option>Cash</option></select></label></div><button className="button button-primary button-small" type="submit">Record payment</button></form>}
  </article>;
}

function EventPackagesPanel({ data, act }: { data: DashboardData; act: Action }) {
  const [dates, setDates] = useState<Record<string, string>>({});
  const packages = data.packages || [];
  return <>
    <SectionHead title="Event service packages" subtitle="Book a supplier's ready-made package for your event date."/>
    {packages.length ? <div className="event-package-grid">{packages.map((item: any) => <article className="event-package-card" key={item.id}><div className="package-card-top"><span className="package-card-icon"><CalendarDays size={22}/></span><span className="package-label">EVENT PACKAGE</span></div><h3>{item.name}</h3><p>{item.details}</p><div className="package-provider">Provided by <strong>{item.provider?.name}</strong></div><div className="event-package-price">{money(item.basePrice)}<small> fixed package price</small></div><label>Event date<input type="date" min={new Date().toISOString().slice(0, 10)} value={dates[item.id] || ""} onChange={(event) => setDates((old) => ({ ...old, [item.id]: event.target.value }))}/></label><button className="button button-primary button-full" disabled={!dates[item.id]} onClick={() => act("/api/event-bookings", "POST", { packageId: item.id, eventDate: dates[item.id] }, "Event package request sent.")}>Request this package</button></article>)}</div> : <Empty title="No event packages available"/>}
  </>;
}

function CustomBuilder({ data, act }: { data: DashboardData; act: Action }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [title, setTitle] = useState("My custom event package");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const listings = data.listings || [];
  const toggle = (id: string) => setSelected((old) => old.includes(id) ? old.filter((item) => item !== id) : [...old, id]);
  const estimated = listings.filter((item: any) => selected.includes(item.id)).reduce((sum: number, item: any) => sum + item.pricePerDay, 0);
  return <>
    <SectionHead title="Custom package builder" subtitle="Combine rental items and services from different suppliers into one event plan."/>
    <div className="builder-summary"><div><span className="eyebrow">YOUR CUSTOM PACKAGE</span><h3>{title || "Untitled event"}</h3><p>{selected.length} listings selected · Indicative daily total {money(estimated)}</p></div><div className="builder-count">{selected.length}<small>selected</small></div></div>
    <div className="form-card builder-details"><div className="form-row"><label>Event/package name<input value={title} onChange={(event) => setTitle(event.target.value)}/></label><label>Start date<input type="date" min={new Date().toISOString().slice(0, 10)} value={startDate} onChange={(event) => setStartDate(event.target.value)}/></label><label>End date<input type="date" min={startDate || new Date().toISOString().slice(0, 10)} value={endDate} onChange={(event) => setEndDate(event.target.value)}/></label></div></div>
    {listings.length ? <div className="builder-list">{listings.map((item: any) => <label className={`builder-option ${selected.includes(item.id) ? "selected" : ""}`} key={item.id}><input type="checkbox" checked={selected.includes(item.id)} onChange={() => toggle(item.id)}/><div className="builder-option-image">{item.images?.[0]?.imageUrl ? <img src={item.images[0].imageUrl} alt=""/> : <Package size={18}/>}</div><div className="builder-option-info"><strong>{item.title}</strong><small>{item.category?.name} · {item.provider?.name}</small></div><b>{money(item.pricePerDay)}<small>/day</small></b></label>)}</div> : <Empty title="No listings to add"/>}
    <div className="builder-footer"><span>Choose at least two items. Each supplier receives their own linked booking request.</span><button className="button button-primary" disabled={selected.length < 2 || !startDate || !endDate || endDate <= startDate} onClick={() => act("/api/custom-packages", "POST", { title, listingIds: selected, startDate, endDate }, "Custom package created and requests sent to suppliers.")}>Create custom package</button></div>
  </>;
}

function WishlistPanel({ data, act }: { data: DashboardData; act: Action }) {
  const items = data.wishlist || [];
  return <>
    <SectionHead title="My wishlist" subtitle="Your saved event rentals and services."/>
    {items.length ? <div className="listing-grid">{items.map((item: any) => <ListingCard key={item.id} listing={item.listing} saved onSave={() => act("/api/wishlist", "POST", { listingId: item.listingId }, "Removed from wishlist.")}/>)}</div> : <Empty title="Your wishlist is empty" description="Save listings you like while exploring the marketplace."/>}
  </>;
}

function BudgetPanel() {
  const [eventType, setEventType] = useState("Wedding");
  const [guests, setGuests] = useState("150");
  const [level, setLevel] = useState("standard");
  const [estimate, setEstimate] = useState<number | null>(null);
  const multipliers: Record<string, number> = { basic: 0.75, standard: 1, premium: 1.55 };
  const baseCosts: Record<string, number> = { Wedding: 35000, Birthday: 9000, Corporate: 24000, Holud: 22000, Anniversary: 14000, Other: 16000 };
  const perGuest: Record<string, number> = { Wedding: 750, Birthday: 250, Corporate: 500, Holud: 450, Anniversary: 350, Other: 400 };
  const calculate = (event: React.FormEvent) => {
    event.preventDefault();
    const count = Math.max(1, Math.min(5000, Number(guests) || 1));
    setEstimate((baseCosts[eventType] + perGuest[eventType] * count) * multipliers[level]);
  };
  return <>
    <SectionHead title="Event budget estimator" subtitle="Get a starting budget estimate from event type, guest count and service level."/>
    <div className="budget-layout"><form className="form-card" onSubmit={calculate}><div className="budget-icon"><Wallet size={24}/></div><h3>Plan your event budget</h3><p className="muted">This is a transparent rule-based estimate, not a live supplier quote. Final prices depend on the listings you book.</p>
      <label>Event type<select value={eventType} onChange={(event) => setEventType(event.target.value)}>{Object.keys(baseCosts).map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>Number of guests<input type="number" min="1" max="5000" value={guests} onChange={(event) => setGuests(event.target.value)} required/></label>
      <label>Service level<select value={level} onChange={(event) => setLevel(event.target.value)}><option value="basic">Basic</option><option value="standard">Standard</option><option value="premium">Premium</option></select></label>
      <button className="button button-primary" type="submit">Calculate my estimate</button>
    </form><div className="budget-result">{estimate === null ? <><div className="result-art"><CalendarDays size={34}/></div><h3>Your estimate will appear here</h3><p>Enter your event details to get a planning figure for rentals and services.</p></> : <><span className="eyebrow">ESTIMATED EVENT BUDGET</span><strong className="estimate-number">{money(estimate)}</strong><p>{eventType} · {Number(guests).toLocaleString()} guests · {level} service level</p><div className="estimate-breakdown"><div><span>Base event setup</span><b>{money(baseCosts[eventType] * multipliers[level])}</b></div><div><span>Guest-related costs</span><b>{money(perGuest[eventType] * Number(guests) * multipliers[level])}</b></div></div><small>Use this as an initial estimate only. It is not a confirmed offer or quote.</small></>}</div></div>
  </>;
}
