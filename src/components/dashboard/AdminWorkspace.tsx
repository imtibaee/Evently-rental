"use client";

import { Fragment, useEffect, useState } from "react";
import { Check, Eye, ShieldCheck, Users, Package, CalendarCheck, Wallet, TrendingUp } from "lucide-react";
import { money, dateText, Status, StatCards, Empty, SectionHead, TableWrap, NotificationsPanel } from "./Shared";
import type { Action, DashboardData } from "./types";

export function AdminWorkspace({ active, data, act, setToast }: {
  active: string; data: DashboardData; act: Action; setToast: (message: string) => void;
}) {
  if (active === "Overview") return <Overview data={data}/>;
  if (active === "Users") return <UsersPanel data={data} act={act}/>;
  if (active === "Categories") return <CategoriesPanel data={data} act={act}/>;
  if (active === "Listings") return <ListingsPanel data={data} act={act}/>;
  if (active === "Bookings") return <BookingsPanel data={data} act={act}/>;
  if (active === "Payments") return <PaymentsPanel data={data} act={act}/>;
  if (active === "Payouts") return <PayoutsPanel data={data} act={act}/>;
  if (active === "Settings") return <SettingsPanel data={data} act={act}/>;
  if (active === "Notifications") return <NotificationsPanel data={data} act={act}/>;
  return <Empty title="Select a workspace section"/>;
}

function Overview({ data }: { data: DashboardData }) {
  const stats = data.stats || {};
  return <>
    <div className="welcome-banner"><div><span className="eyebrow">PLATFORM OVERVIEW</span><h2>Good day, {data.user.name.split(" ")[0]}.</h2><p>Here is what is happening across the Evently platform.</p></div><div className="welcome-art"><div className="welcome-circle"><TrendingUp size={42}/></div></div></div>
    <StatCards items={[
      { label: "Total users", value: stats.users || 0, hint: `${stats.providers || 0} suppliers · ${stats.customers || 0} customers`, icon: <Users size={18}/> },
      { label: "Total listings", value: stats.listings || 0, hint: `${stats.pendingListings || 0} waiting for approval`, icon: <Package size={18}/> },
      { label: "Bookings", value: stats.bookings || 0, hint: `${stats.pendingBookings || 0} pending rental requests`, icon: <CalendarCheck size={18}/> },
      { label: "Recorded revenue", value: money(stats.revenue || 0), hint: `${stats.pendingPayouts || 0} payout requests pending`, icon: <Wallet size={18}/> }
    ]}/>
    <div className="two-column-layout">
      <section className="panel-card"><SectionHead title="Most requested listings" subtitle="Ranked by rental booking count."/>
        {stats.topListings?.length ? <div className="rank-list">{stats.topListings.map((item: any, index: number) => <div className="rank-item" key={item.id}><span className="rank-number">0{index + 1}</span><div><strong>{item.title}</strong><small>{item.category?.name}</small></div><b>{item._count?.bookings || 0} bookings</b></div>)}</div> : <Empty title="No booking activity yet"/>}
      </section>
      <section className="panel-card attention-card"><div className="attention-icon"><ShieldCheck size={22}/></div><h3>Admin review queue</h3><p>Listings submitted by suppliers stay hidden from customers until approved.</p><div className="attention-stats"><div><strong>{stats.pendingListings || 0}</strong><span>Listings to review</span></div><div><strong>{stats.pendingPayouts || 0}</strong><span>Payout requests</span></div></div><p className="subtle-note">Use the Listings and Payouts sections to take action. All changes are saved to the shared database.</p></section>
    </div>
  </>;
}


function UsersPanel({ data, act }: { data: DashboardData; act: Action }) {
  return <>
    <SectionHead title="User management" subtitle="Manage customer and supplier accounts, roles and access."/>
    <div className="panel-card">
      <TableWrap>
        <thead>
          <tr>
            <th>User</th>
            <th>Role</th>
            <th>Joined</th>
            <th>Account</th>
          </tr>
        </thead>
        <tbody>
          {(data.users || []).map((user: any) => (
            <tr key={user.id}>
              <td>
                <strong>{user.name}</strong>
                <small className="table-sub">{user.email}</small>
              </td>
              <td>
                <span className={`role-pill role-${user.role.toLowerCase()}`}>
                  {user.role}
                </span>
              </td>
              <td>{dateText(user.createdAt)}</td>
              <td>
                <button
                  className={`button button-small ${user.isActive ? "button-outline" : "button-primary"}`}
                  onClick={() => act(
                    `/api/admin/users/${user.id}`,
                    "PATCH",
                    { isActive: !user.isActive },
                    `Account ${user.isActive ? "disabled" : "activated"}.`
                  )}
                >
                  {user.isActive ? "Disable" : "Activate"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </div>
  </>;
}


function CategoriesPanel({ data, act }: { data: DashboardData; act: Action }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const categories = data.allCategories || [];
  return <>
    <SectionHead title="Categories" subtitle="Create, update and deactivate catalogue categories. Changes appear in supplier listing forms and customer filters."/>
    <div className="content-split">
      <form className="form-card" onSubmit={async (event) => { event.preventDefault(); await act("/api/categories", "POST", { name, description }, "Category created."); setName(""); setDescription(""); }}>
        <h3>Add a category</h3><label>Category name<input value={name} onChange={(event) => setName(event.target.value)} required placeholder="e.g. Photography"/></label>
        <label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} placeholder="What belongs in this category?"/></label>
        <button className="button button-primary" type="submit">Add category</button>
      </form>
      <div className="panel-card"><SectionHead title="Existing categories"/>
        {categories.length ? <div className="category-list">{categories.map((category: any) => <CategoryManagerRow category={category} act={act} key={category.id}/>)}</div> : <Empty title="No categories"/>}
      </div>
    </div>
  </>;
}


function CategoryManagerRow({ category, act }: { category: any; act: Action }) {
  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description || "");
  useEffect(() => { setName(category.name); setDescription(category.description || ""); }, [category.name, category.description]);
  return <div className="category-row">
    <div className="category-edit-fields">
      <label>Category name<input value={name} onChange={(event) => setName(event.target.value)}/></label>
      <label>Description<input value={description} onChange={(event) => setDescription(event.target.value)}/></label>
      <small>{category._count?.listings || 0} listings · {category.isActive ? "Active" : "Inactive"}</small>
    </div>
    <div className="inline-actions">
      <button className="button button-small button-primary" disabled={!name.trim()} onClick={() => act(`/api/categories/${category.id}`, "PATCH", { name: name.trim(), description }, "Category details updated.")}>Save</button>
      <button className="button button-small button-outline" onClick={() => act(`/api/categories/${category.id}`, "PATCH", { isActive: !category.isActive }, `Category ${category.isActive ? "deactivated" : "activated"}.`)}>{category.isActive ? "Deactivate" : "Activate"}</button>
      <button className="button button-small button-danger" onClick={() => { if (window.confirm(`Delete or deactivate ${category.name}?`)) act(`/api/categories/${category.id}`, "DELETE", undefined, "Category removed or deactivated."); }}>Remove</button>
    </div>
  </div>;
}


function ListingsPanel({ data, act }: { data: DashboardData; act: Action }) {
  const listings = data.allListings || [];
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <>
      <SectionHead
        title="Listing moderation"
        subtitle="Review complete supplier listing information before approving or rejecting."
      />

      <div className="filter-chips">
        <span>{listings.length} total</span>
        <span>{listings.filter((item: any) => item.status === "PENDING").length} pending review</span>
        <span>{listings.filter((item: any) => item.status === "APPROVED").length} approved</span>
      </div>

      <div className="panel-card">
        <TableWrap>
          <thead>
            <tr>
              <th>Listing</th>
              <th>Supplier</th>
              <th>Category</th>
              <th>Price/day</th>
              <th>Status</th>
              <th>Moderation</th>
              <th>Details</th>
            </tr>
          </thead>

          <tbody>
            {listings.map((item: any) => (
             <Fragment key={item.id}>
                <tr key={item.id}>
                  <td>
                    <strong>{item.title}</strong>
                    <small className="table-sub">
                      {item.listingType} · {item.location}
                    </small>
                  </td>

                  <td>{item.provider?.name || "Unknown"}</td>
                  <td>{item.category?.name || "Uncategorized"}</td>
                  <td>{money(item.pricePerDay)}</td>
                  <td><Status value={item.status} /></td>

                  <td>
                    <div className="inline-actions">
                      {item.status !== "APPROVED" && (
                        <button
                          className="button button-small button-primary"
                          onClick={() =>
                            act(
                              `/api/listings/${item.id}`,
                              "PATCH",
                              { status: "APPROVED" },
                              "Listing approved and published."
                            )
                          }
                        >
                          <Check size={13} /> Approve
                        </button>
                      )}

                      {item.status !== "REJECTED" && (
                        <button
                          className="button button-small button-outline"
                          onClick={() =>
                            act(
                              `/api/listings/${item.id}`,
                              "PATCH",
                              { status: "REJECTED" },
                              "Listing rejected."
                            )
                          }
                        >
                          Reject
                        </button>
                      )}

                      {item.status !== "ARCHIVED" && (
                        <button
                          className="button button-small button-danger"
                          onClick={() =>
                            act(
                              `/api/listings/${item.id}`,
                              "PATCH",
                              { status: "ARCHIVED" },
                              "Listing archived."
                            )
                          }
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </td>

                  <td>
                    <button
                      className="button button-small button-outline"
                      onClick={() =>
                        setExpandedId(expandedId === item.id ? null : item.id)
                      }
                    >
                      <Eye size={13} />
                      {expandedId === item.id ? "Hide Details" : "View Details"}
                    </button>
                  </td>
                </tr>

                {expandedId === item.id && (
                  <tr key={`${item.id}-details`}>
                    <td colSpan={7}>
                      <div className="listing-review-details">
                        <h3>{item.title}</h3>

                        <p>{item.description || "No description provided."}</p>

                        <div className="listing-review-info">
                          <div>
                            <strong>Listing type</strong>
                            <span>{item.listingType}</span>
                          </div>
                          <div>
                            <strong>Location</strong>
                            <span>{item.location}</span>
                          </div>
                          <div>
                            <strong>Price per day</strong>
                            <span>{money(item.pricePerDay)}</span>
                          </div>
                          <div>
                            <strong>Available stock</strong>
                            <span>{item.stockQuantity}</span>
                          </div>
                          <div>
                            <strong>Supplier</strong>
                            <span>{item.provider?.name || "Unknown"}</span>
                          </div>
                          <div>
                            <strong>Category</strong>
                            <span>{item.category?.name || "Uncategorized"}</span>
                          </div>
                        </div>

                        {item.images?.length > 0 && (
                          <div className="listing-review-images">
                            <strong>Listing Images</strong>
                            <div className="listing-review-image-grid">
                              {item.images.map((image: any) => (
                                <img
                                  key={image.id}
                                  src={image.imageUrl}
                                  alt={item.title}
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        {item.listingType === "ITEM" && item.itemDetails && (
                          <div className="listing-review-extra">
                            <strong>Item Information</strong>
                            <p>Brand: {item.itemDetails.brand || "Not provided"}</p>
                            <p>Model: {item.itemDetails.model || "Not provided"}</p>
                            <p>Condition: {item.itemDetails.condition || "Not provided"}</p>
                          </div>
                        )}

                        {item.listingType === "VEHICLE" && item.vehicleDetails && (
                          <div className="listing-review-extra">
                            <strong>Vehicle Information</strong>
                            <p>Seats: {item.vehicleDetails.seats ?? "Not provided"}</p>
                            <p>
                              Driver included:{" "}
                              {item.vehicleDetails.driverIncluded ? "Yes" : "No"}
                            </p>
                          </div>
                        )}

                        {item.listingType === "SERVICE" && item.serviceDetails && (
                          <div className="listing-review-extra">
                            <strong>Service Information</strong>
                            <p>
                              Experience:{" "}
                              {item.serviceDetails.experienceYears ?? "Not provided"} years
                            </p>
                            <p>
                              Certification:{" "}
                              {item.serviceDetails.certification || "Not provided"}
                            </p>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
                            </Fragment>
            ))}
          </tbody>
        </TableWrap>

        {!listings.length && <Empty title="No supplier listings yet" />}
      </div>
    </>
  );
}


function BookingsPanel({ data, act }: { data: DashboardData; act: Action }) {
  const rental = data.bookings || [];
  const packages = data.eventBookings || [];
  return <>
    <SectionHead title="All bookings" subtitle="Monitor rental requests and event package bookings across the platform."/>
    <div className="panel-card"><h3 className="panel-title">Rental bookings</h3><TableWrap><thead><tr><th>Customer</th><th>Listing</th><th>Supplier</th><th>Dates</th><th>Total</th><th>Status</th><th>Update</th></tr></thead><tbody>
      {rental.map((item: any) => <tr key={item.id}><td>{item.customer?.name}</td><td>{item.listing?.title}</td><td>{item.listing?.provider?.name}</td><td>{dateText(item.startDate)} – {dateText(item.endDate)}</td><td>{money(item.totalCost)}</td><td><Status value={item.status}/></td><td><select className="compact-select" value={item.status} onChange={(event) => act(`/api/bookings/${item.id}`, "PATCH", { status: event.target.value }, "Booking status updated.")}><option value="PENDING">Pending</option><option value="CONFIRMED">Confirmed</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select></td></tr>)}
    </tbody></TableWrap>{!rental.length && <Empty title="No rental bookings yet"/>}</div>
    <div className="panel-card space-top"><h3 className="panel-title">Event package bookings</h3><TableWrap><thead><tr><th>Customer</th><th>Package</th><th>Supplier</th><th>Event date</th><th>Total</th><th>Status</th><th>Update</th></tr></thead><tbody>
      {packages.map((item: any) => <tr key={item.id}><td>{item.customer?.name}</td><td>{item.eventPackage?.name}</td><td>{item.eventPackage?.provider?.name}</td><td>{dateText(item.eventDate)}</td><td>{money(item.totalCost)}</td><td><Status value={item.status}/></td><td><select className="compact-select" value={item.status} onChange={(event) => act(`/api/event-bookings/${item.id}`, "PATCH", { status: event.target.value }, "Event booking status updated.")}><option value="PENDING">Pending</option><option value="CONFIRMED">Confirmed</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select></td></tr>)}
    </tbody></TableWrap>{!packages.length && <Empty title="No event package bookings yet"/>}</div>
  </>;
}


function PaymentsPanel({ data, act }: { data: DashboardData; act: Action }) {
  const payments = data.payments || [];
  return <>
    <SectionHead title="Payment records" subtitle="Review payment methods and transaction references. Refunds are recorded in the payment ledger."/>
    <div className="panel-card"><TableWrap><thead><tr><th>Customer</th><th>Booking</th><th>Supplier</th><th>Method</th><th>Transaction</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>
      {payments.map((item: any) => {
        const customer = item.booking?.customer || item.eventBooking?.customer;
        const listingName = item.booking?.listing?.title || item.eventBooking?.eventPackage?.name || "—";
        const supplierName = item.booking?.listing?.provider?.name || item.eventBooking?.eventPackage?.provider?.name || "—";
        return <tr key={item.id}><td>{customer?.name || "—"}</td><td>{listingName}</td><td>{supplierName}</td><td>{item.method}</td><td>{item.transactionRef || "—"}</td><td>{money(item.amount)}</td><td><Status value={item.status}/></td><td>{item.status === "PAID" && <button className="button button-small button-danger" onClick={() => { if (window.confirm("Mark this payment as refunded?")) act(`/api/payments/${item.id}`, "PATCH", { status: "REFUNDED" }, "Payment marked as refunded."); }}>Refund</button>}</td></tr>;
      })}
    </tbody></TableWrap>{!payments.length && <Empty title="No payment records yet"/>}</div>
  </>;
}

function PayoutsPanel({ data, act }: { data: DashboardData; act: Action }) {
  const payouts = data.payouts || [];
  return <>
    <SectionHead title="Supplier payouts" subtitle="Review withdrawal requests and record payment completion."/>
    <div className="panel-card"><TableWrap><thead><tr><th>Supplier</th><th>Requested</th><th>Method</th><th>Account details</th><th>Status</th><th>Decision</th></tr></thead><tbody>
      {payouts.map((item: any) => <tr key={item.id}><td><strong>{item.provider?.name}</strong><small className="table-sub">{item.provider?.email}</small></td><td>{money(item.amount)}</td><td>{item.method}</td><td>{item.accountInfo}</td><td><Status value={item.status}/></td><td><div className="inline-actions">{item.status === "PENDING" && <><button className="button button-small button-primary" onClick={() => act(`/api/payouts/${item.id}`, "PATCH", { status: "APPROVED" }, "Payout approved.")}>Approve</button><button className="button button-small button-danger" onClick={() => act(`/api/payouts/${item.id}`, "PATCH", { status: "REJECTED", adminNote: "Rejected by administrator" }, "Payout rejected.")}>Reject</button></>}{item.status === "APPROVED" && <button className="button button-small button-primary" onClick={() => act(`/api/payouts/${item.id}`, "PATCH", { status: "PAID" }, "Payout marked as paid.")}>Mark paid</button>}</div></td></tr>)}
    </tbody></TableWrap>{!payouts.length && <Empty title="No payout requests" description="Supplier withdrawal requests will appear here."/>}</div>
  </>;
}

function SettingsPanel({ data, act }: { data: DashboardData; act: Action }) {
  const [commission, setCommission] = useState(String(data.settings?.commissionPercent ?? 10));
  useEffect(() => setCommission(String(data.settings?.commissionPercent ?? 10)), [data.settings?.commissionPercent]);
  return <>
    <SectionHead title="Platform settings" subtitle="Control the platform commission deducted from supplier earnings."/>
    <form className="form-card form-narrow" onSubmit={async (event) => { event.preventDefault(); await act("/api/settings", "PATCH", { commissionPercent: Number(commission) }, "Commission setting saved."); }}>
      <div className="setting-mark"><Wallet size={24}/></div><h3>Supplier commission</h3><p className="muted">The commission is applied to recorded paid payments when calculating supplier net earnings.</p>
      <label>Commission percentage<input type="number" min="0" max="50" step="0.5" value={commission} onChange={(event) => setCommission(event.target.value)} required/></label>
      <div className="commission-preview"><span>Example on a ৳10,000 payment</span><strong>{money(10000 * (1 - Number(commission || 0) / 100))} supplier net</strong></div>
      <button className="button button-primary" type="submit">Save settings</button>
    </form>
  </>;
}
