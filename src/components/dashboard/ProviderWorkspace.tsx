"use client";

import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, Package, CalendarCheck, Wallet, Star, Plus, Trash2 } from "lucide-react";
import { money, dateText, Status, StatCards, Empty, SectionHead, TableWrap, NotificationsPanel, ProfilePanel } from "./Shared";
import { MessagesPanel } from "./MessagesPanel";
import type { Action, DashboardData } from "./types";

export function ProviderWorkspace({ active, data, act, setToast }: {
  active: string; data: DashboardData; act: Action; setToast: (message: string) => void;
}) {
  const [selectedContact, setSelectedContact] = useState("");
  if (active === "Overview") return <ProviderOverview data={data}/>;
  if (active === "My listings") return <ListingsManager data={data} act={act}/>;
  if (active === "Event packages") return <PackagesManager data={data} act={act}/>;
  if (active === "Bookings") return <BookingsManager data={data} act={act}/>;
  if (active === "Earnings & payouts") return <EarningsPanel data={data} act={act}/>;
  if (active === "Reviews") return <ReviewsPanel data={data}/>;
  if (active === "Messages") return <MessagesPanel user={data.user} contacts={getCustomerContacts(data)} act={act} selectedId={selectedContact} setSelectedId={setSelectedContact}/>;
  if (active === "Notifications") return <NotificationsPanel data={data} act={act}/>;
  if (active === "My profile") return <ProfilePanel user={data.user} act={act}/>;
  return <Empty title="Choose a section"/>;
}

function getCustomerContacts(data: any) {
  return [
    ...(data.bookings || []).map((booking: any) => booking.customer),
    ...(data.eventBookings || []).map((booking: any) => booking.customer)
  ];
}

function ProviderOverview({ data }: { data: DashboardData }) {
  const stats = data.stats || {};
  return <>
    <div className="welcome-banner"><div><span className="eyebrow">SUPPLIER WORKSPACE</span><h2>Welcome back, {data.user.name.split(" ")[0]}.</h2><p>Manage your rentals, packages, booking requests and earnings.</p></div><div className="welcome-art"><div className="welcome-circle"><Package size={42}/></div></div></div>
    <StatCards items={[
      { label: "My listings", value: stats.listings || 0, hint: `${stats.pendingListings || 0} pending admin approval`, icon: <Package size={18}/> },
      { label: "Total bookings", value: stats.bookings || 0, hint: `${stats.pendingBookings || 0} waiting for your decision`, icon: <CalendarCheck size={18}/> },
      { label: "Gross earnings", value: money(stats.gross || 0), hint: `Net after ${data.earnings?.commissionPercent ?? 10}% commission`, icon: <Wallet size={18}/> },
      { label: "Net earnings", value: money(stats.net || 0), hint: `${money(data.earnings?.available || 0)} available to withdraw`, icon: <BadgeCheck size={18}/> }
    ]}/>
    <div className="two-column-layout">
      <section className="panel-card"><SectionHead title="Recent booking requests" subtitle="Respond to pending customer requests."/>
        {(data.bookings || []).filter((item: any) => item.status === "PENDING").slice(0, 5).map((item: any) => <div className="simple-row" key={item.id}><div><strong>{item.listing.title}</strong><small>{item.customer.name} · {dateText(item.startDate)}</small></div><b>{money(item.totalCost)}</b></div>)}
        {(data.bookings || []).filter((item: any) => item.status === "PENDING").length === 0 && <Empty title="No requests waiting"/>}
      </section>
      <section className="panel-card attention-card"><div className="attention-icon"><Wallet size={22}/></div><h3>Available balance</h3><strong className="balance-number">{money(data.earnings?.available || 0)}</strong><p>Request a payout after customers have recorded payments and the platform commission has been deducted.</p><div className="payout-note">Payout requests are reviewed by the administrator.</div></section>
    </div>
  </>;
}

function ListingsManager({ data, act }: { data: DashboardData; act: Action }) {
  const categories = data.categories || [];
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [listingType, setListingType] = useState("ITEM");
  const [price, setPrice] = useState("1000");
  const [stock, setStock] = useState("1");
  const [location, setLocation] = useState(data.user.address || "Chattogram");
  const [imageUrl, setImageUrl] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [condition, setCondition] = useState("Good");
  const [seats, setSeats] = useState("4");
  const [driverIncluded, setDriverIncluded] = useState(true);
  const [experienceYears, setExperienceYears] = useState("1");
  const [certification, setCertification] = useState("");
  const listings = data.myListings || [];
  useEffect(() => { if (!categoryId && categories[0]) setCategoryId(categories[0].id); }, [categoryId, categories]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    await act("/api/listings", "POST", {
      title, description, categoryId, listingType, pricePerDay: Number(price), stockQuantity: Number(stock), location, imageUrls: imageUrl,
      brand, model, condition, seats: Number(seats), driverIncluded,
      experienceYears: Number(experienceYears), certification
    }, "Listing submitted for admin approval.");
    setTitle(""); setDescription(""); setImageUrl("");
  };

  return <>
    <SectionHead title="My rental listings" subtitle="Create and maintain the rental items, vehicles and professional services you offer."/>
    <div className="content-split listing-management">
      <form className="form-card" onSubmit={create}>
        <h3><Plus size={17}/> Add a listing</h3>
        <label>Listing title<input value={title} onChange={(event) => setTitle(event.target.value)} required placeholder="e.g. Premium sound system"/></label>
        <label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} required/></label>
        <div className="form-row"><label>Category<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required>{categories.map((item: any) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Type<select value={listingType} onChange={(event) => setListingType(event.target.value)}><option value="ITEM">Rental item</option><option value="VEHICLE">Vehicle</option><option value="SERVICE">Event service</option></select></label></div>
        <div className="form-row"><label>Price per day (৳)<input type="number" min="1" value={price} onChange={(event) => setPrice(event.target.value)} required/></label><label>Stock quantity<input type="number" min="1" value={stock} onChange={(event) => setStock(event.target.value)} required/></label></div>
        <label>Location<input value={location} onChange={(event) => setLocation(event.target.value)} required/></label>
        <label>Image URLs <span className="optional-label">(optional, comma or new line separated)</span><textarea rows={2} value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://image-1.jpg, https://image-2.jpg"/></label>
        {listingType === "ITEM" && <div className="detail-fields"><strong>Item details</strong><div className="form-row"><label>Brand<input value={brand} onChange={(event) => setBrand(event.target.value)}/></label><label>Model<input value={model} onChange={(event) => setModel(event.target.value)}/></label></div><label>Condition<input value={condition} onChange={(event) => setCondition(event.target.value)}/></label></div>}
        {listingType === "VEHICLE" && <div className="detail-fields"><strong>Vehicle details</strong><label>Seats<input type="number" min="1" value={seats} onChange={(event) => setSeats(event.target.value)}/></label><label className="checkbox-label"><input type="checkbox" checked={driverIncluded} onChange={(event) => setDriverIncluded(event.target.checked)}/> Driver included</label></div>}
        {listingType === "SERVICE" && <div className="detail-fields"><strong>Service details</strong><label>Experience (years)<input type="number" min="0" value={experienceYears} onChange={(event) => setExperienceYears(event.target.value)}/></label><label>Certification<input value={certification} onChange={(event) => setCertification(event.target.value)}/></label></div>}
        <button className="button button-primary button-full" type="submit" disabled={!categories.length}>Submit for approval</button>
        <p className="form-footnote">New listings are not public until an administrator approves them.</p>
      </form>
      <div className="panel-card"><SectionHead title={`My listings (${listings.length})`}/>
        {listings.length ? <div className="supplier-list">{listings.map((item: any) => <ListingManageRow item={item} key={item.id} act={act} categories={categories}/>)}</div> : <Empty title="No listings yet" description="Add your first rental item or service using the form."/>}
      </div>
    </div>
  </>;
}

function ListingManageRow({ item, act, categories }: { item: any; act: Action; categories: any[] }) {
  const [title, setTitle] = useState(item.title);
  const [description, setDescription] = useState(item.description || "");
  const [categoryId, setCategoryId] = useState(item.categoryId);
  const [price, setPrice] = useState(String(item.pricePerDay));
  const [stock, setStock] = useState(String(item.stockQuantity));
  const [location, setLocation] = useState(item.location || "");
  useEffect(() => {
    setTitle(item.title); setDescription(item.description || ""); setCategoryId(item.categoryId);
    setPrice(String(item.pricePerDay)); setStock(String(item.stockQuantity)); setLocation(item.location || "");
  }, [item.title, item.description, item.categoryId, item.pricePerDay, item.stockQuantity, item.location]);
  return <div className="supplier-listing-row"><div className="supplier-listing-head"><div><strong>{item.title}</strong><small>{item.category?.name} · {item.listingType}</small></div><Status value={item.status}/></div>
    <div className="listing-edit-grid">
      <label>Listing title<input value={title} onChange={(event) => setTitle(event.target.value)}/></label>
      <label>Category<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>{categories.map((category: any) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <label className="listing-edit-description">Description<textarea rows={2} value={description} onChange={(event) => setDescription(event.target.value)}/></label>
      <label>Price/day<input type="number" min="1" value={price} onChange={(event) => setPrice(event.target.value)}/></label>
      <label>Stock<input type="number" min="1" value={stock} onChange={(event) => setStock(event.target.value)}/></label>
      <label>Location<input value={location} onChange={(event) => setLocation(event.target.value)}/></label>
    </div>
    <div className="inline-actions"><button className="button button-small button-primary" disabled={!title.trim() || Number(price) <= 0 || Number(stock) < 1} onClick={() => act(`/api/listings/${item.id}`, "PATCH", { title: title.trim(), description, categoryId, pricePerDay: Number(price), stockQuantity: Number(stock), location }, "Listing updated and sent for review.")}>Save changes</button><button className="button button-small button-danger" onClick={() => { if (window.confirm(`Remove ${item.title}?`)) act(`/api/listings/${item.id}`, "DELETE", undefined, "Listing removed or archived."); }}><Trash2 size={13}/>Remove</button></div>
  </div>;
}

function PackagesManager({ data, act }: { data: DashboardData; act: Action }) {
  const [name, setName] = useState("");
  const [details, setDetails] = useState("");
  const [basePrice, setBasePrice] = useState("15000");
  const packages = data.myPackages || [];
  return <>
    <SectionHead title="Event packages" subtitle="Create complete service packages that customers can book for a specific date."/>
    <div className="content-split">
      <form className="form-card" onSubmit={async (event) => { event.preventDefault(); await act("/api/packages", "POST", { name, details, basePrice: Number(basePrice) }, "Event package published."); setName(""); setDetails(""); }}>
        <h3>Create an event package</h3><label>Package name<input value={name} onChange={(event) => setName(event.target.value)} required/></label>
        <label>What's included?<textarea rows={4} value={details} onChange={(event) => setDetails(event.target.value)} required/></label>
        <label>Base price (৳)<input type="number" min="1" value={basePrice} onChange={(event) => setBasePrice(event.target.value)} required/></label>
        <button className="button button-primary" type="submit">Create package</button>
      </form>
      <div className="panel-card"><SectionHead title={`My packages (${packages.length})`}/>
        {packages.length ? <div className="package-list">{packages.map((item: any) => <PackageManagerRow item={item} act={act} key={item.id}/>)}</div> : <Empty title="No packages created"/>}
      </div>
    </div>
  </>;
}


function PackageManagerRow({ item, act }: { item: any; act: Action }) {
  const [name, setName] = useState(item.name);
  const [details, setDetails] = useState(item.details);
  const [price, setPrice] = useState(String(item.basePrice));
  useEffect(() => { setName(item.name); setDetails(item.details); setPrice(String(item.basePrice)); }, [item.name, item.details, item.basePrice]);
  return <div className="package-row">
    <div className="package-symbol"><Package size={20}/></div>
    <div className="package-info package-edit-fields">
      <label>Package name<input value={name} onChange={(event) => setName(event.target.value)}/></label>
      <label>Details<textarea rows={2} value={details} onChange={(event) => setDetails(event.target.value)}/></label>
      <label>Base price (৳)<input type="number" min="1" value={price} onChange={(event) => setPrice(event.target.value)}/></label>
      <div className="inline-actions">
        <button className="button button-small button-primary" disabled={!name.trim() || Number(price) <= 0} onClick={() => act(`/api/packages/${item.id}`, "PATCH", { name: name.trim(), details, basePrice: Number(price) }, "Event package updated.")}>Save changes</button>
        <button className="button button-small button-danger" onClick={() => { if (window.confirm(`Remove ${item.name}?`)) act(`/api/packages/${item.id}`, "DELETE", undefined, "Package removed or deactivated."); }}>Remove</button>
      </div>
    </div>
  </div>;
}

function BookingsManager({ data, act }: { data: DashboardData; act: Action }) {
  const rentals = data.bookings || [];
  const events = data.eventBookings || [];
  const controls = (id: string, status: string, endpoint: string) => <div className="inline-actions">{status === "PENDING" && <><button className="button button-small button-primary" onClick={() => act(`${endpoint}/${id}`, "PATCH", { status: "CONFIRMED" }, "Booking confirmed.")}>Accept</button><button className="button button-small button-danger" onClick={() => act(`${endpoint}/${id}`, "PATCH", { status: "CANCELLED" }, "Booking rejected.")}>Reject</button></>}{status === "CONFIRMED" && <button className="button button-small button-outline" onClick={() => act(`${endpoint}/${id}`, "PATCH", { status: "COMPLETED" }, "Booking marked completed.")}>Mark complete</button>}</div>;
  return <>
    <SectionHead title="Booking requests" subtitle="Accept or reject customer requests. Mark confirmed orders as completed after the event."/>
    <div className="panel-card"><h3 className="panel-title">Rental requests</h3><TableWrap><thead><tr><th>Customer</th><th>Listing</th><th>Rental dates</th><th>Qty</th><th>Total</th><th>Status</th><th>Action</th></tr></thead><tbody>
      {rentals.map((item: any) => <tr key={item.id}><td><strong>{item.customer?.name}</strong><small className="table-sub">{item.customer?.phone || item.customer?.email}</small></td><td>{item.listing?.title}</td><td>{dateText(item.startDate)} – {dateText(item.endDate)}</td><td>{item.quantity}</td><td>{money(item.totalCost)}</td><td><Status value={item.status}/></td><td>{controls(item.id, item.status, "/api/bookings")}</td></tr>)}
    </tbody></TableWrap>{!rentals.length && <Empty title="No rental requests yet"/>}</div>
    <div className="panel-card space-top"><h3 className="panel-title">Event package requests</h3><TableWrap><thead><tr><th>Customer</th><th>Package</th><th>Event date</th><th>Total</th><th>Status</th><th>Action</th></tr></thead><tbody>
      {events.map((item: any) => <tr key={item.id}><td>{item.customer?.name}</td><td>{item.eventPackage?.name}</td><td>{dateText(item.eventDate)}</td><td>{money(item.totalCost)}</td><td><Status value={item.status}/></td><td>{controls(item.id, item.status, "/api/event-bookings")}</td></tr>)}
    </tbody></TableWrap>{!events.length && <Empty title="No package requests yet"/>}</div>
  </>;
}

function EarningsPanel({ data, act }: { data: DashboardData; act: Action }) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bKash");
  const [accountInfo, setAccountInfo] = useState("");
  const earnings = data.earnings || {};
  return <>
    <SectionHead title="Earnings & payouts" subtitle="See payments received, platform commission, and your withdrawal requests."/>
    <StatCards items={[
      { label: "Gross payments", value: money(earnings.gross || 0) },
      { label: "Net earnings", value: money(earnings.net || 0), hint: `${earnings.commissionPercent ?? 10}% platform commission` },
      { label: "Reserved / withdrawn", value: money(earnings.reserved || 0) },
      { label: "Available to request", value: money(earnings.available || 0) }
    ]}/>
    <div className="content-split payout-split">
      <form className="form-card" onSubmit={async (event) => { event.preventDefault(); await act("/api/payouts", "POST", { amount: Number(amount), method, accountInfo }, "Payout request sent to admin."); setAmount(""); setAccountInfo(""); }}>
        <h3>Request a payout</h3><p className="muted">Available amount: <strong>{money(earnings.available || 0)}</strong></p>
        <label>Amount (৳)<input type="number" min="1" max={earnings.available || 0} value={amount} onChange={(event) => setAmount(event.target.value)} required/></label>
        <label>Payment method<select value={method} onChange={(event) => setMethod(event.target.value)}><option>bKash</option><option>Nagad</option><option>Bank transfer</option></select></label>
        <label>Account number / details<input value={accountInfo} onChange={(event) => setAccountInfo(event.target.value)} required placeholder="Your payout account details"/></label>
        <button className="button button-primary" type="submit" disabled={Number(amount) > (earnings.available || 0) || Number(amount) <= 0}>Submit payout request</button>
      </form>
      <div className="panel-card"><SectionHead title="Payout history"/>
        {data.payouts?.length ? <div className="payout-history">{data.payouts.map((item: any) => <div className="payout-history-row" key={item.id}><div><strong>{money(item.amount)}</strong><small>{item.method} · {dateText(item.createdAt)}</small></div><Status value={item.status}/></div>)}</div> : <Empty title="No payout requests"/>}
      </div>
    </div>
  </>;
}

function ReviewsPanel({ data }: { data: DashboardData }) {
  const reviews = data.reviews || [];
  return <>
    <SectionHead title="Customer reviews" subtitle="Feedback submitted after completed rentals."/>
    {reviews.length ? <div className="review-grid">{reviews.map((review: any) => <article className="review-card" key={review.id}><div className="review-stars">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</div><p>“{review.comment}”</p><div className="review-author"><strong>{review.customer?.name}</strong><small>for {review.listing?.title} · {dateText(review.createdAt)}</small></div></article>)}</div> : <Empty title="No reviews yet" description="Your customer feedback will appear after completed rentals."/>}
  </>;
}
