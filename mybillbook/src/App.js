import React, { useState, useEffect, useRef } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

const mobileStyles = `
  @media (max-width: 768px) {
    .app-layout { flex-direction: column !important; }
    .sidebar { box-shadow: 0 -2px 10px rgba(0,0,0,0.15) !important; position: fixed !important; bottom: 0 !important; left: 0 !important; height: 65px !important; width: 100vw !important; flex-direction: row !important; z-index: 9999 !important; min-height: auto !important; transition: none !important; }
    .sidebar > div:first-child, .sidebar > div:last-child { display: none !important; }
    .sidebar nav { display: flex !important; flex-direction: row !important; overflow-x: auto !important; padding: 0 !important; scrollbar-width: none; }
    .sidebar nav::-webkit-scrollbar { display: none; }
    .sidebar nav > div { flex: 1; min-width: 72px; flex-direction: column !important; justify-content: center !important; padding: 6px 4px !important; border-left: none !important; border-top: 3px solid transparent !important; }
    .sidebar nav > div[style*="borderLeft"], .sidebar nav > div[style*="border-left"] { border-top: 3px solid #ffca28 !important; border-left: none !important; background: transparent !important; }
    .sidebar nav > div > .tab-label { display: block !important; font-size: 10px !important; margin-top: 4px; font-weight: 500 !important; }
    .main-area { padding-bottom: 75px !important; height: 100vh !important; overflow-y: auto !important; }
    .mobile-header { display: flex !important; }
    div[style*="grid-template-columns"] { grid-template-columns: 1fr !important; }
    table { display: block !important; overflow-x: auto !important; white-space: nowrap; width: 100%; border: 0 !important; }
    input, select { font-size: 16px !important; }
    .print-preview-modal { transform: scale(0.40); transform-origin: top left; height: 460px !important; overflow: hidden; margin-bottom: -650px; }
  }
`;

const initialParties = [];

const initialItems = [];

const TAX_RATES = [0, 5, 12, 18, 28];

function generateInvoiceNo(prefix, count) {
  return `${prefix}${String(count).padStart(4, "0")}`;
}

function formatCurrency(val) {
  return "₹" + Number(val || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function today() {
  return new Date().toISOString().split("T")[0];
}

const TABS = ["Dashboard", "Sales", "Purchase", "Parties", "Items", "Reports", "My Profile"];

export default function App() {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [parties, setParties] = useState(initialParties);
  const [items, setItems] = useState(initialItems);
  const [invoices, setInvoices] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [modal, setModal] = useState(null);
  const [businessDetails, setBusinessDetails] = useState({ companyName: "BUSINESS NAME", phone: "", email: "", gstNumber: "", panNumber: "", address: "123 Main Street, Bangalore", ifsc: "", accountNo: "", bankName: "", profilePicture: "" });

  const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

  const fetchData = async () => {
    try {
      const [profRes, partRes, itmRes, invRes] = await Promise.all([
        fetch(`${API_URL}/profile`).then(r => r.json()),
        fetch(`${API_URL}/parties`).then(r => r.json()),
        fetch(`${API_URL}/items`).then(r => r.json()),
        fetch(`${API_URL}/invoices`).then(r => r.json()),
      ]);
      setBusinessDetails(profRes);
      setParties(partRes);
      setItems(itmRes);
      setInvoices(invRes.filter(i => i.type !== "purchase"));
      setPurchases(invRes.filter(i => i.type === "purchase"));
    } catch (err) {
      console.error("Failed to fetch data", err);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const updateBusinessDetails = async (details) => {
    try {
      const res = await fetch(`${API_URL}/profile`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(details) });
      const data = await res.json();
      setBusinessDetails(data);
      alert("Profile updated successfully!");
    } catch (err) {
      console.error("Storage error:", err);
      alert("Failed to save profile. Use smaller logos if possible.");
    }
  };

  const totalSales = invoices.reduce((s, i) => s + i.total, 0);
  const totalPurchases = purchases.reduce((s, i) => s + i.total, 0);
  const totalReceivable = parties.filter(p => p.type === "customer").reduce((s, p) => s + p.balance, 0);
  const totalPayable = parties.filter(p => p.type === "supplier").reduce((s, p) => s + Math.abs(p.balance), 0);

  return (
    <>
      <style>{mobileStyles}</style>
      <div className="app-layout" style={{ display: "flex", height: "100vh", fontFamily: "var(--font-sans)", background: "var(--color-background-tertiary)", fontSize: 14 }}>
        {/* Sidebar */}
        <div className={`sidebar ${sidebarOpen ? "open" : ""}`} style={{ width: sidebarOpen ? 220 : 56, background: "#1a237e", color: "#fff", display: "flex", flexDirection: "column", transition: "0.2s", overflow: "hidden", minHeight: "100vh", zIndex: 10 }}>
        <div style={{ padding: "16px 12px", display: "flex", alignItems: "center", gap: 10, borderBottom: "1px solid rgba(255,255,255,0.1)", cursor: "pointer" }} onClick={() => setSidebarOpen(v => !v)}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: "#ffca28", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <span style={{ color: "#1a237e", fontWeight: 700, fontSize: 16 }}>B</span>
          </div>
          {sidebarOpen && <span style={{ fontWeight: 700, fontSize: 15, whiteSpace: "nowrap", color: "#fff" }}>myBillBook</span>}
        </div>
        <nav style={{ flex: 1, padding: "8px 0" }}>
          {TABS.map(tab => {
            const icons = { Dashboard: "⊞", Sales: "↑", Purchase: "↓", Parties: "👥", Items: "📦", Reports: "📊", "My Profile": "👤" };
            const active = activeTab === tab;
            return (
              <div key={tab} onClick={() => setActiveTab(tab)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", cursor: "pointer", background: active ? "rgba(255,202,40,0.15)" : "transparent", borderLeft: active ? "3px solid #ffca28" : "3px solid transparent", color: active ? "#ffca28" : "rgba(255,255,255,0.75)", fontWeight: active ? 600 : 400, whiteSpace: "nowrap", fontSize: 13, transition: "all 0.15s" }}>
                <span className="tab-icon" style={{ fontSize: 16, flexShrink: 0 }}>{icons[tab]}</span>
                <span className="tab-label" style={{ display: sidebarOpen ? "block" : "none" }}>{tab}</span>
              </div>
            );
          })}
        </nav>
        <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,0.1)", fontSize: 12, color: "rgba(255,255,255,0.5)", whiteSpace: "nowrap" }}>
          {sidebarOpen ? "v2.0 — Free Plan" : "v2"}
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Header */}
        <div style={{ background: "var(--color-background-primary)", borderBottom: "0.5px solid var(--color-border-tertiary)", padding: "10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600, color: "var(--color-text-primary)" }}>{activeTab}</h2>
          <div style={{ display: "flex", gap: 10 }}>
            {activeTab === "Sales" && <button onClick={() => setModal({ type: "newInvoice" })} style={{ background: "#1a237e", color: "#fff", border: "none", padding: "7px 16px", borderRadius: 6, cursor: "pointer", fontSize: 13, fontWeight: 500 }}>+ New Sale Invoice</button>}
            {activeTab === "Purchase" && <button onClick={() => setModal({ type: "newPurchase" })} style={{ background: "#1a237e", color: "#fff", border: "none", padding: "7px 16px", borderRadius: 6, cursor: "pointer", fontSize: 13, fontWeight: 500 }}>+ New Purchase</button>}
            {activeTab === "Parties" && <button onClick={() => setModal({ type: "newParty" })} style={{ background: "#1a237e", color: "#fff", border: "none", padding: "7px 16px", borderRadius: 6, cursor: "pointer", fontSize: 13, fontWeight: 500 }}>+ Add Party</button>}
            {activeTab === "Items" && <button onClick={() => setModal({ type: "newItem" })} style={{ background: "#1a237e", color: "#fff", border: "none", padding: "7px 16px", borderRadius: 6, cursor: "pointer", fontSize: 13, fontWeight: 500 }}>+ Add Item</button>}
          </div>
        </div>

        {/* Content */}
        <div className="main-area" style={{ flex: 1, overflow: "auto", display: "flex", flexDirection: "column" }}>
          {/* Mobile Top Header (Hidden on Desktop) */}
          <div className="mobile-header" style={{ display: "none", background: "#1a237e", color: "#fff", padding: "12px 16px", fontWeight: "bold", fontSize: 16, alignItems: "center", justifyContent: "center", boxShadow: "0 2px 5px rgba(0,0,0,0.1)", zIndex: 100 }}>
            <div style={{ width: 24, height: 24, borderRadius: 6, background: "#ffca28", color: "#1a237e", display: "flex", alignItems: "center", justifyContent: "center", marginRight: 8, fontSize: 12 }}>B</div>
            myBillBook
          </div>
          <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
            {activeTab === "Dashboard" && <Dashboard invoices={invoices} purchases={purchases} parties={parties} items={items} totalSales={totalSales} totalPurchases={totalPurchases} totalReceivable={totalReceivable} totalPayable={totalPayable} setActiveTab={setActiveTab} setModal={setModal} />}
            {activeTab === "Sales" && <SalesTab invoices={invoices} setModal={setModal} setInvoices={setInvoices} />}
            {activeTab === "Purchase" && <PurchaseTab purchases={purchases} setModal={setModal} setPurchases={setPurchases} />}
            {activeTab === "Parties" && <PartiesTab parties={parties} setParties={setParties} setModal={setModal} />}
            {activeTab === "Items" && <ItemsTab items={items} setItems={setItems} setModal={setModal} />}
            {activeTab === "Reports" && <ReportsTab invoices={invoices} purchases={purchases} parties={parties} items={items} />}
            {activeTab === "My Profile" && <ProfileTab businessDetails={businessDetails} updateBusinessDetails={updateBusinessDetails} />}
          </div>
        </div>
      </div>

      {/* Modals */}
      {modal && (
        <ModalOverlay onClose={() => setModal(null)}>
          {modal.type === "newInvoice" && <InvoiceForm type="sale" parties={parties} items={items} onSave={async (inv) => { const res = await fetch(`${API_URL}/invoices`, { method: "POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(inv) }); const created = await res.json(); setInvoices(v => [created, ...v]); setModal(null); }} onClose={() => setModal(null)} count={invoices.length + 1} />}
          {modal.type === "newPurchase" && <InvoiceForm type="purchase" parties={parties} items={items} onSave={async (inv) => { const res = await fetch(`${API_URL}/invoices`, { method: "POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(inv) }); const created = await res.json(); setPurchases(v => [created, ...v]); setModal(null); }} onClose={() => setModal(null)} count={purchases.length + 1} />}
          {modal.type === "viewInvoice" && <ViewInvoice invoice={modal.invoice} businessDetails={businessDetails} onClose={() => setModal(null)} />}
          {modal.type === "newParty" && <PartyForm onSave={async (p) => { const res = await fetch(`${API_URL}/parties`, { method: "POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(p) }); const created = await res.json(); setParties(v => [...v, created]); setModal(null); }} onClose={() => setModal(null)} />}
          {modal.type === "newItem" && <ItemForm onSave={async (it) => { const res = await fetch(`${API_URL}/items`, { method: "POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(it) }); const created = await res.json(); setItems(v => [...v, created]); setModal(null); }} onClose={() => setModal(null)} />}
          {modal.type === "editItem" && <ItemForm item={modal.item} onSave={async (it) => { const res = await fetch(`${API_URL}/items/${it.id}`, { method: "PUT", headers:{"Content-Type":"application/json"}, body: JSON.stringify(it) }); const upd = await res.json(); setItems(v => v.map(x => x.id === upd.id ? upd : x)); setModal(null); }} onClose={() => setModal(null)} />}
          {modal.type === "editParty" && <PartyForm party={modal.party} onSave={async (p) => { const res = await fetch(`${API_URL}/parties/${p.id}`, { method: "PUT", headers:{"Content-Type":"application/json"}, body: JSON.stringify(p) }); const upd = await res.json(); setParties(v => v.map(x => x.id === upd.id ? upd : x)); setModal(null); }} onClose={() => setModal(null)} />}
        </ModalOverlay>
      )}
    </div>
    </>
  );
}

function Dashboard({ invoices, purchases, parties, items, totalSales, totalPurchases, totalReceivable, totalPayable, setActiveTab, setModal }) {
  const lowStock = items.filter(i => i.stock < 10);
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 20 }}>
        {[
          { label: "Total Sales", value: formatCurrency(totalSales), color: "#1a237e", bg: "#e8eaf6" },
          { label: "Total Purchases", value: formatCurrency(totalPurchases), color: "#1b5e20", bg: "#e8f5e9" },
          { label: "Receivable (You'll Get)", value: formatCurrency(totalReceivable), color: "#e65100", bg: "#fff3e0" },
          { label: "Payable (You'll Give)", value: formatCurrency(totalPayable), color: "#b71c1c", bg: "#ffebee" },
        ].map(c => (
          <div key={c.label} style={{ background: "var(--color-background-primary)", borderRadius: 10, padding: "16px 18px", border: "0.5px solid var(--color-border-tertiary)" }}>
            <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 6 }}>{c.label}</div>
            <div style={{ fontSize: 22, fontWeight: 600, color: c.color }}>{c.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        <Card title="Recent Sales" action={{ label: "View All", fn: () => setActiveTab("Sales") }}>
          {invoices.length === 0 ? <Empty label="No sales yet" /> : invoices.slice(0, 5).map(inv => (
            <div key={inv.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "0.5px solid var(--color-border-tertiary)", fontSize: 13 }}>
              <div>
                <div style={{ fontWeight: 500 }}>{inv.partyName}</div>
                <div style={{ color: "var(--color-text-secondary)", fontSize: 12 }}>{inv.invoiceNo} · {inv.date}</div>
              </div>
              <div style={{ fontWeight: 600, color: "#1a237e" }}>{formatCurrency(inv.total)}</div>
            </div>
          ))}
        </Card>
        <Card title="Low Stock Items" action={{ label: "View Items", fn: () => setActiveTab("Items") }}>
          {lowStock.length === 0 ? <Empty label="All items are well-stocked" /> : lowStock.map(it => (
            <div key={it.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "0.5px solid var(--color-border-tertiary)", fontSize: 13 }}>
              <span style={{ fontWeight: 500 }}>{it.name}</span>
              <span style={{ color: "#b71c1c", fontWeight: 600 }}>{it.stock} {it.unit}</span>
            </div>
          ))}
          {lowStock.length === 0 && items.slice(0, 4).map(it => (
            <div key={it.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "0.5px solid var(--color-border-tertiary)", fontSize: 13 }}>
              <span>{it.name}</span>
              <span style={{ color: "var(--color-text-secondary)" }}>{it.stock} {it.unit}</span>
            </div>
          ))}
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card title="Top Customers">
          {parties.filter(p => p.type === "customer").slice(0, 5).map(p => (
            <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "0.5px solid var(--color-border-tertiary)", fontSize: 13 }}>
              <span>{p.name}</span>
              <span style={{ color: p.balance >= 0 ? "#1a237e" : "#b71c1c", fontWeight: 500 }}>{formatCurrency(p.balance)}</span>
            </div>
          ))}
          {parties.filter(p => p.type === "customer").length === 0 && <Empty label="No customers yet" />}
        </Card>
        <Card title="Quick Actions">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {[
              { label: "New Sale", fn: () => setModal({ type: "newInvoice" }), color: "#1a237e" },
              { label: "New Purchase", fn: () => setModal({ type: "newPurchase" }), color: "#1b5e20" },
              { label: "Add Party", fn: () => setModal({ type: "newParty" }), color: "#e65100" },
              { label: "Add Item", fn: () => setModal({ type: "newItem" }), color: "#6a1b9a" },
            ].map(a => (
              <button key={a.label} onClick={a.fn} style={{ background: a.color, color: "#fff", border: "none", borderRadius: 8, padding: "12px 10px", cursor: "pointer", fontSize: 13, fontWeight: 500 }}>{a.label}</button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function SalesTab({ invoices, setModal, setInvoices }) {
  const [search, setSearch] = useState("");
  const filtered = invoices.filter(i => i.partyName?.toLowerCase().includes(search.toLowerCase()) || i.invoiceNo?.toLowerCase().includes(search.toLowerCase()));
  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by party or invoice no..." style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: "0.5px solid var(--color-border-tertiary)", background: "var(--color-background-primary)", fontSize: 13, color: "var(--color-text-primary)" }} />
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon="📄" title="No Sales Invoices" desc="Create your first sale invoice to get started." action={{ label: "+ New Sale Invoice", fn: () => setModal({ type: "newInvoice" }) }} />
      ) : (
        <div style={{ background: "var(--color-background-primary)", borderRadius: 10, border: "0.5px solid var(--color-border-tertiary)", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "var(--color-background-secondary)", borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                {["Invoice No", "Date", "Party", "Items", "Total", "Status", "Actions"].map(h => <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontWeight: 500, color: "var(--color-text-secondary)", whiteSpace: "nowrap" }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv, i) => (
                <tr key={inv.id} style={{ borderBottom: "0.5px solid var(--color-border-tertiary)", background: i % 2 === 0 ? "var(--color-background-primary)" : "var(--color-background-secondary)" }}>
                  <td style={{ padding: "10px 14px", fontWeight: 500, color: "#1a237e" }}>{inv.invoiceNo}</td>
                  <td style={{ padding: "10px 14px" }}>{inv.date}</td>
                  <td style={{ padding: "10px 14px" }}>{inv.partyName}</td>
                  <td style={{ padding: "10px 14px" }}>{inv.lineItems?.length || 0}</td>
                  <td style={{ padding: "10px 14px", fontWeight: 600 }}>{formatCurrency(inv.total)}</td>
                  <td style={{ padding: "10px 14px" }}><StatusBadge status={inv.status} /></td>
                  <td style={{ padding: "10px 14px" }}>
                    <button onClick={() => setModal({ type: "viewInvoice", invoice: inv })} style={{ background: "transparent", border: "0.5px solid var(--color-border-secondary)", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 12, color: "var(--color-text-primary)" }}>View</button>
                    <button onClick={async () => { await fetch(`http://localhost:5000/api/invoices/${inv.id}`, { method: "DELETE" }); setInvoices(v => v.filter(x => x.id !== inv.id)); }} style={{ background: "transparent", border: "0.5px solid #ffcdd2", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 12, color: "#b71c1c", marginLeft: 6 }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function PurchaseTab({ purchases, setModal, setPurchases }) {
  const [search, setSearch] = useState("");
  const filtered = purchases.filter(i => i.partyName?.toLowerCase().includes(search.toLowerCase()) || i.invoiceNo?.toLowerCase().includes(search.toLowerCase()));
  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by supplier or bill no..." style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: "0.5px solid var(--color-border-tertiary)", background: "var(--color-background-primary)", fontSize: 13, color: "var(--color-text-primary)" }} />
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon="🧾" title="No Purchase Bills" desc="Add your first purchase to get started." action={{ label: "+ New Purchase", fn: () => setModal({ type: "newPurchase" }) }} />
      ) : (
        <div style={{ background: "var(--color-background-primary)", borderRadius: 10, border: "0.5px solid var(--color-border-tertiary)", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "var(--color-background-secondary)", borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                {["Bill No", "Date", "Supplier", "Items", "Total", "Status", "Actions"].map(h => <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontWeight: 500, color: "var(--color-text-secondary)" }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv, i) => (
                <tr key={inv.id} style={{ borderBottom: "0.5px solid var(--color-border-tertiary)", background: i % 2 === 0 ? "var(--color-background-primary)" : "var(--color-background-secondary)" }}>
                  <td style={{ padding: "10px 14px", fontWeight: 500, color: "#1b5e20" }}>{inv.invoiceNo}</td>
                  <td style={{ padding: "10px 14px" }}>{inv.date}</td>
                  <td style={{ padding: "10px 14px" }}>{inv.partyName}</td>
                  <td style={{ padding: "10px 14px" }}>{inv.lineItems?.length || 0}</td>
                  <td style={{ padding: "10px 14px", fontWeight: 600 }}>{formatCurrency(inv.total)}</td>
                  <td style={{ padding: "10px 14px" }}><StatusBadge status={inv.status} /></td>
                  <td style={{ padding: "10px 14px" }}>
                    <button onClick={() => setModal({ type: "viewInvoice", invoice: inv })} style={{ background: "transparent", border: "0.5px solid var(--color-border-secondary)", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 12, color: "var(--color-text-primary)" }}>View</button>
                    <button onClick={async () => { await fetch(`http://localhost:5000/api/invoices/${inv.id}`, { method: "DELETE" }); setPurchases(v => v.filter(x => x.id !== inv.id)); }} style={{ background: "transparent", border: "0.5px solid #ffcdd2", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 12, color: "#b71c1c", marginLeft: 6 }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function PartiesTab({ parties, setModal }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const filtered = parties.filter(p => (filter === "all" || p.type === filter) && (p.name.toLowerCase().includes(search.toLowerCase()) || p.phone?.includes(search)));
  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search parties..." style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: "0.5px solid var(--color-border-tertiary)", background: "var(--color-background-primary)", fontSize: 13, color: "var(--color-text-primary)" }} />
        {["all", "customer", "supplier"].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{ padding: "8px 16px", borderRadius: 8, border: "0.5px solid var(--color-border-tertiary)", background: filter === f ? "#1a237e" : "var(--color-background-primary)", color: filter === f ? "#fff" : "var(--color-text-primary)", cursor: "pointer", fontSize: 13, fontWeight: filter === f ? 500 : 400, textTransform: "capitalize" }}>{f}</button>
        ))}
      </div>
      {filtered.length === 0 ? <EmptyState icon="👥" title="No Parties Found" desc="Add customers and suppliers to manage your business." action={{ label: "+ Add Party", fn: () => setModal({ type: "newParty" }) }} /> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
          {filtered.map(p => (
            <div key={p.id} style={{ background: "var(--color-background-primary)", borderRadius: 10, border: "0.5px solid var(--color-border-tertiary)", padding: "16px 18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 38, height: 38, borderRadius: "50%", background: p.type === "customer" ? "#e8eaf6" : "#e8f5e9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, color: p.type === "customer" ? "#1a237e" : "#1b5e20" }}>{p.name[0]}</div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: "var(--color-text-primary)" }}>{p.name}</div>
                    <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{p.phone}</div>
                  </div>
                </div>
                <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 4, background: p.type === "customer" ? "#e8eaf6" : "#e8f5e9", color: p.type === "customer" ? "#1a237e" : "#1b5e20", fontWeight: 500, textTransform: "capitalize" }}>{p.type}</span>
              </div>
              {p.gstin && <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 10 }}>GSTIN: {p.gstin}</div>}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "0.5px solid var(--color-border-tertiary)", paddingTop: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>{p.balance >= 0 ? "You'll Get" : "You'll Give"}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: p.balance >= 0 ? "#1a237e" : "#b71c1c" }}>{formatCurrency(Math.abs(p.balance))}</div>
                </div>
                <button onClick={() => setModal({ type: "editParty", party: p })} style={{ background: "transparent", border: "0.5px solid var(--color-border-secondary)", borderRadius: 6, padding: "5px 12px", cursor: "pointer", fontSize: 12, color: "var(--color-text-primary)" }}>Edit</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ItemsTab({ items, setModal }) {
  const [search, setSearch] = useState("");
  const filtered = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || i.hsnCode?.includes(search));
  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search items..." style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: "0.5px solid var(--color-border-tertiary)", background: "var(--color-background-primary)", fontSize: 13, color: "var(--color-text-primary)" }} />
      </div>
      {filtered.length === 0 ? <EmptyState icon="📦" title="No Items Found" desc="Add products or services to your inventory." action={{ label: "+ Add Item", fn: () => setModal({ type: "newItem" }) }} /> : (
        <div style={{ background: "var(--color-background-primary)", borderRadius: 10, border: "0.5px solid var(--color-border-tertiary)", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "var(--color-background-secondary)", borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                {["Item Name", "HSN", "Unit", "Sale Price", "Purchase Price", "Tax%", "Stock", "Actions"].map(h => <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontWeight: 500, color: "var(--color-text-secondary)", whiteSpace: "nowrap" }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {filtered.map((it, i) => (
                <tr key={it.id} style={{ borderBottom: "0.5px solid var(--color-border-tertiary)", background: i % 2 === 0 ? "var(--color-background-primary)" : "var(--color-background-secondary)" }}>
                  <td style={{ padding: "10px 14px", fontWeight: 500 }}>{it.name}</td>
                  <td style={{ padding: "10px 14px", color: "var(--color-text-secondary)" }}>{it.hsnCode}</td>
                  <td style={{ padding: "10px 14px" }}>{it.unit}</td>
                  <td style={{ padding: "10px 14px", fontWeight: 500, color: "#1a237e" }}>{formatCurrency(it.salePrice)}</td>
                  <td style={{ padding: "10px 14px" }}>{formatCurrency(it.purchasePrice)}</td>
                  <td style={{ padding: "10px 14px" }}>{it.tax}%</td>
                  <td style={{ padding: "10px 14px" }}>
                    <span style={{ color: it.stock < 10 ? "#b71c1c" : "#1b5e20", fontWeight: 600 }}>{it.stock}</span>
                  </td>
                  <td style={{ padding: "10px 14px" }}>
                    <button onClick={() => setModal({ type: "editItem", item: it })} style={{ background: "transparent", border: "0.5px solid var(--color-border-secondary)", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 12, color: "var(--color-text-primary)" }}>Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ReportsTab({ invoices, purchases, parties, items }) {
  const totalSales = invoices.reduce((s, i) => s + i.total, 0);
  const totalPurchases = purchases.reduce((s, i) => s + i.total, 0);
  const totalTax = invoices.reduce((s, i) => s + (i.totalTax || 0), 0);
  const grossProfit = totalSales - totalPurchases;
  const monthMap = {};
  invoices.forEach(inv => {
    const m = inv.date?.slice(0, 7) || "Unknown";
    monthMap[m] = (monthMap[m] || 0) + inv.total;
  });

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }}>
        {[
          { label: "Total Revenue", value: formatCurrency(totalSales), color: "#1a237e" },
          { label: "Total Expenses", value: formatCurrency(totalPurchases), color: "#b71c1c" },
          { label: "Gross Profit", value: formatCurrency(grossProfit), color: grossProfit >= 0 ? "#1b5e20" : "#b71c1c" },
          { label: "GST Collected", value: formatCurrency(totalTax), color: "#e65100" },
        ].map(c => (
          <div key={c.label} style={{ background: "var(--color-background-primary)", borderRadius: 10, padding: "16px 18px", border: "0.5px solid var(--color-border-tertiary)" }}>
            <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 6 }}>{c.label}</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: c.color }}>{c.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card title="Monthly Sales">
          {Object.keys(monthMap).length === 0 ? <Empty label="No data yet" /> : Object.entries(monthMap).map(([m, v]) => (
            <div key={m} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "0.5px solid var(--color-border-tertiary)", fontSize: 13 }}>
              <span>{m}</span><span style={{ fontWeight: 600, color: "#1a237e" }}>{formatCurrency(v)}</span>
            </div>
          ))}
        </Card>
        <Card title="Stock Summary">
          {items.map(it => (
            <div key={it.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "0.5px solid var(--color-border-tertiary)", fontSize: 13 }}>
              <span>{it.name}</span>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ color: "var(--color-text-secondary)" }}>{it.stock} {it.unit}</span>
                <span style={{ fontWeight: 500, color: "#1a237e" }}>{formatCurrency(it.stock * it.salePrice)}</span>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

function InvoiceForm({ type, parties, items, onSave, onClose, count }) {
  const prefix = type === "sale" ? "INV-" : "PUR-";
  const [partyId, setPartyId] = useState("");
  const [date, setDate] = useState(today());
  const [dueDate, setDueDate] = useState("");
  const [ewayBillNo, setEwayBillNo] = useState("");
  const [vehicleNo, setVehicleNo] = useState("");
  const [invoiceNo, setInvoiceNo] = useState(generateInvoiceNo(prefix, count));
  const [lineItems, setLineItems] = useState([{ itemId: "", name: "", hsnCode: "", qty: 1, price: 0, tax: 0, amount: 0 }]);
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("unpaid");
  const partyList = parties.filter(p => type === "sale" ? p.type === "customer" : p.type === "supplier");
  const selectedParty = parties.find(p => p.id === Number(partyId));

  const updateLine = (idx, field, val) => {
    setLineItems(prev => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: val };
      if (field === "itemId") {
        const item = items.find(i => i.id === Number(val));
        if (item) { updated[idx].name = item.name; updated[idx].hsnCode = item.hsnCode; updated[idx].price = type === "sale" ? item.salePrice : item.purchasePrice; updated[idx].tax = item.tax; }
      }
      const line = updated[idx];
      const base = Number(line.qty) * Number(line.price);
      updated[idx].amount = base + base * Number(line.tax) / 100;
      return updated;
    });
  };

  const subTotal = lineItems.reduce((s, l) => s + Number(l.qty) * Number(l.price), 0);
  const totalTax = lineItems.reduce((s, l) => s + Number(l.qty) * Number(l.price) * Number(l.tax) / 100, 0);
  const total = subTotal + totalTax - Number(discount);

  const handleSave = () => {
    if (!partyId) return alert("Please select a party");
    if (!lineItems[0].name) return alert("Please add at least one item");
    onSave({ id: Date.now(), invoiceNo, date, dueDate, ewayBillNo, vehicleNo, partyId: Number(partyId), partyName: selectedParty?.name, partyAddress: selectedParty?.address, lineItems, subTotal, totalTax, discount: Number(discount), total, status, notes, type });
  };

  return (
    <div style={{ width: 680, maxHeight: "88vh", overflow: "auto", padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h3 style={{ margin: 0, fontSize: 17, color: "var(--color-text-primary)" }}>{type === "sale" ? "New Sale Invoice" : "New Purchase Bill"}</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--color-text-secondary)" }}>✕</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
        <div>
          <label style={labelStyle}>Invoice No</label>
          <input value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} style={inputStyle} />
        </div>
        <div>
          <label style={labelStyle}>Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputStyle} />
        </div>
        <div>
          <label style={labelStyle}>Due Date</label>
          <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={inputStyle} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
        <div>
          <label style={labelStyle}>E-way Bill No.</label>
          <input value={ewayBillNo} onChange={e => setEwayBillNo(e.target.value)} style={inputStyle} />
        </div>
        <div>
          <label style={labelStyle}>Vehicle No.</label>
          <input value={vehicleNo} onChange={e => setVehicleNo(e.target.value)} style={inputStyle} />
        </div>
        <div>
          <label style={labelStyle}>Status</label>
          <select value={status} onChange={e => setStatus(e.target.value)} style={inputStyle}>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
          </select>
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <label style={labelStyle}>{type === "sale" ? "Customer" : "Supplier"}</label>
        <select value={partyId} onChange={e => setPartyId(e.target.value)} style={inputStyle}>
          <option value="">-- Select --</option>
          {partyList.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      <div style={{ marginBottom: 8, fontWeight: 500, fontSize: 13, color: "var(--color-text-secondary)" }}>Items</div>
      <div style={{ background: "var(--color-background-secondary)", borderRadius: 8, overflow: "hidden", marginBottom: 12 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
              {["Item", "Qty", "Price", "Tax%", "Amount", ""].map(h => <th key={h} style={{ padding: "8px 10px", textAlign: "left", fontWeight: 500, color: "var(--color-text-secondary)" }}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {lineItems.map((line, idx) => (
              <tr key={idx} style={{ borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                <td style={{ padding: "6px 8px" }}>
                  <select value={line.itemId} onChange={e => updateLine(idx, "itemId", e.target.value)} style={{ ...inputStyle, margin: 0, padding: "4px 6px", width: "100%", minWidth: 140 }}>
                    <option value="">Select item</option>
                    {items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                </td>
                <td style={{ padding: "6px 8px" }}><input type="number" min="1" value={line.qty} onChange={e => updateLine(idx, "qty", e.target.value)} style={{ ...inputStyle, margin: 0, padding: "4px 6px", width: 60 }} /></td>
                <td style={{ padding: "6px 8px" }}><input type="number" value={line.price} onChange={e => updateLine(idx, "price", e.target.value)} style={{ ...inputStyle, margin: 0, padding: "4px 6px", width: 80 }} /></td>
                <td style={{ padding: "6px 8px" }}>
                  <select value={line.tax} onChange={e => updateLine(idx, "tax", e.target.value)} style={{ ...inputStyle, margin: 0, padding: "4px 6px", width: 70 }}>
                    {TAX_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
                  </select>
                </td>
                <td style={{ padding: "6px 8px", fontWeight: 500 }}>{formatCurrency(line.amount)}</td>
                <td style={{ padding: "6px 8px" }}>
                  {lineItems.length > 1 && <button onClick={() => setLineItems(v => v.filter((_, i) => i !== idx))} style={{ background: "none", border: "none", color: "#b71c1c", cursor: "pointer", fontSize: 14 }}>✕</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button onClick={() => setLineItems(v => [...v, { itemId: "", name: "", hsnCode: "", qty: 1, price: 0, tax: 0, amount: 0 }])} style={{ background: "none", border: "none", color: "#1a237e", cursor: "pointer", padding: "8px 12px", fontSize: 12, fontWeight: 500 }}>+ Add Row</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
        <div>
          <label style={labelStyle}>Notes</label>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="Add notes or terms..." style={{ ...inputStyle, resize: "vertical" }} />
        </div>
        <div style={{ background: "var(--color-background-secondary)", borderRadius: 8, padding: 14, fontSize: 13 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}><span style={{ color: "var(--color-text-secondary)" }}>Sub Total</span><span>{formatCurrency(subTotal)}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}><span style={{ color: "var(--color-text-secondary)" }}>GST</span><span>{formatCurrency(totalTax)}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, alignItems: "center" }}>
            <span style={{ color: "var(--color-text-secondary)" }}>Discount</span>
            <input type="number" value={discount} onChange={e => setDiscount(e.target.value)} style={{ ...inputStyle, margin: 0, padding: "3px 6px", width: 80, textAlign: "right" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "0.5px solid var(--color-border-tertiary)", paddingTop: 8, fontWeight: 700, fontSize: 15 }}><span>Total</span><span style={{ color: "#1a237e" }}>{formatCurrency(total)}</span></div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <button onClick={onClose} style={{ padding: "8px 20px", borderRadius: 8, border: "0.5px solid var(--color-border-secondary)", background: "transparent", cursor: "pointer", fontSize: 13, color: "var(--color-text-primary)" }}>Cancel</button>
        <button onClick={handleSave} style={{ padding: "8px 24px", borderRadius: 8, border: "none", background: "#1a237e", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 500 }}>Save Invoice</button>
      </div>
    </div>
  );
}

function ViewInvoice({ invoice, businessDetails, onClose }) {
  const printRef = React.useRef(null);

  const handleDownload = async () => {
    if (!printRef.current) return;
    try {
      const canvas = await html2canvas(printRef.current, { scale: 2 });
      const data = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(data, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${invoice.invoiceNo}.pdf`);
    } catch (err) {
      console.error("Failed to download PDF", err);
    }
  };

  const isSale = invoice.type === "sale";
  const receivedAmount = invoice.status === "paid" ? invoice.total : (invoice.status === "partial" ? invoice.total / 2 : 0);
  const balanceAmount = invoice.total - receivedAmount;

  const hsnSummary = {};
  let totalQty = 0;
  
  invoice.lineItems?.forEach(item => {
    totalQty += Number(item.qty);
    const key = `${item.hsnCode || 'N/A'}-${item.tax}`;
    if (!hsnSummary[key]) {
      hsnSummary[key] = { hsn: item.hsnCode || 'N/A', taxRate: item.tax, taxableValue: 0, cgstAmount: 0, sgstAmount: 0, totalTax: 0 };
    }
    const baseAmount = Number(item.qty) * Number(item.price);
    const itemTax = baseAmount * (Number(item.tax) / 100);
    hsnSummary[key].taxableValue += baseAmount;
    hsnSummary[key].cgstAmount += itemTax / 2;
    hsnSummary[key].sgstAmount += itemTax / 2;
    hsnSummary[key].totalTax += itemTax;
  });

  const taxRatesGroups = {};
  Object.values(hsnSummary).forEach(h => {
    if (!taxRatesGroups[h.taxRate]) taxRatesGroups[h.taxRate] = { cgst: 0, sgst: 0 };
    taxRatesGroups[h.taxRate].cgst += h.cgstAmount;
    taxRatesGroups[h.taxRate].sgst += h.sgstAmount;
  });

  const aggregateTax = Object.values(hsnSummary).reduce((acc, h) => {
    acc.taxableValue += h.taxableValue;
    acc.cgstAmount += h.cgstAmount;
    acc.sgstAmount += h.sgstAmount;
    acc.totalTax += h.totalTax;
    return acc;
  }, { taxableValue: 0, cgstAmount: 0, sgstAmount: 0, totalTax: 0 });

  return (
    <div style={{ width: "100%", maxWidth: 880, background: "#f5f5f5", display: "flex", flexDirection: "column", height: "90vh", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid #ddd", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: "#5e35b1", display: "flex", alignItems: "center" }}>←</button>
          <span style={{ fontSize: 18, fontWeight: 600, color: "#333" }}>{isSale ? "Invoice Created" : "Bill Created"}</span>
        </div>
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: "20px 40px", display: "flex", justifyContent: "center" }}>
        <div className="print-preview-modal" ref={printRef} style={{ background: "#fff", width: "794px", height: "1123px", padding: 30, boxSizing: "border-box", fontSize: 11, color: "#000", fontFamily: "sans-serif", display: "flex", flexDirection: "column" }}>
          
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{isSale ? "TAX INVOICE" : "PURCHASE BILL"}</div>
          <div style={{ border: "1px solid #ccc", display: "inline-block", padding: "2px 6px", fontSize: 10, color: "#555", marginBottom: 12 }}>ORIGINAL FOR RECIPIENT</div>
          
          <div style={{ border: "1px solid #000", flex: 1, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", borderBottom: "1px solid #000" }}>
              <div style={{ flex: 1, borderRight: "1px solid #000", display: "flex", padding: 12 }}>
                {businessDetails.profilePicture ? (
                  <img src={businessDetails.profilePicture} alt="Logo" style={{ width: 80, height: 80, objectFit: "contain", marginRight: 12 }} />
                ) : (
                  <div style={{ width: 80, height: 80, border: "1px dashed #ccc", display: "flex", alignItems: "center", justifyContent: "center", color: "#666", marginRight: 12, fontSize: 10 }}>Logo</div>
                )}
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: 14, textTransform: "uppercase" }}>{businessDetails.companyName}</strong>
                  <div style={{ fontSize: 10, marginTop: 4 }}>{businessDetails.address}</div>
                  <div style={{ fontSize: 10, marginTop: 4 }}>Phone: {businessDetails.phone}</div>
                  {businessDetails.email && <div style={{ fontSize: 10 }}>Email: {businessDetails.email}</div>}
                  {businessDetails.gstNumber && <div style={{ fontSize: 10, marginTop: 4 }}>GSTIN: {businessDetails.gstNumber}</div>}
                  {businessDetails.panNumber && <div style={{ fontSize: 10 }}>PAN: {businessDetails.panNumber}</div>}
                </div>
              </div>
              
              <div style={{ width: 340, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", borderBottom: "1px solid #000", flex: 1 }}>
                  <div style={{ flex: 1, borderRight: "1px solid #000", padding: 8, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
                    <div style={{ fontSize: 10, fontWeight: 600 }}>Invoice No.</div>
                    <div style={{ fontSize: 11 }}>{invoice.invoiceNo}</div>
                  </div>
                  <div style={{ flex: 1, borderRight: "1px solid #000", padding: 8, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
                    <div style={{ fontSize: 10, fontWeight: 600 }}>Invoice Date</div>
                    <div style={{ fontSize: 11 }}>{invoice.date}</div>
                  </div>
                  <div style={{ flex: 1, padding: 8, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
                    <div style={{ fontSize: 10, fontWeight: 600 }}>Due Date</div>
                    <div style={{ fontSize: 11 }}>{invoice.dueDate || "-"}</div>
                  </div>
                </div>
                <div style={{ display: "flex", flex: 1 }}>
                  <div style={{ flex: 1, borderRight: "1px solid #000", padding: 8, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
                    <div style={{ fontSize: 11, fontWeight: 600 }}>E-way Bill No.</div>
                    <div style={{ fontSize: 13 }}>{invoice.ewayBillNo || "-"}</div>
                  </div>
                  <div style={{ flex: 1, padding: 8, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
                    <div style={{ fontSize: 11, fontWeight: 600 }}>Vehicle No.</div>
                    <div style={{ fontSize: 13 }}>{invoice.vehicleNo || "-"}</div>
                  </div>
                </div>
              </div>
            </div>
            
            <div style={{ display: "flex", borderBottom: "1px solid #000" }}>
              <div style={{ flex: 1, borderRight: "1px solid #000", padding: "8px 12px" }}>
                <div style={{ fontSize: 10, marginBottom: 2 }}>{isSale ? "BILL TO" : "SUPPLIER"}</div>
                <strong style={{ fontSize: 12, textTransform: "uppercase" }}>{invoice.partyName}</strong>
                <div style={{ fontSize: 10, marginTop: 4 }}>Address: {invoice.partyAddress || "-"}</div>
              </div>
              <div style={{ flex: 1, padding: "8px 12px" }}>
                <div style={{ fontSize: 10, marginBottom: 2 }}>SHIP TO</div>
                <strong style={{ fontSize: 12, textTransform: "uppercase" }}>{invoice.partyName}</strong>
                <div style={{ fontSize: 10, marginTop: 4 }}>Address: {invoice.partyAddress || "-"}</div>
              </div>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", height: "100%", tableLayout: "fixed" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #000", background: "#f0f0f0", fontSize: 10 }}>
                  <th style={{ borderRight: "1px solid #000", padding: "6px", textAlign: "center", width: 40, fontWeight: 600 }}>S.NO.</th>
                  <th style={{ borderRight: "1px solid #000", padding: "6px", textAlign: "left", fontWeight: 600 }}>ITEMS</th>
                  <th style={{ borderRight: "1px solid #000", padding: "6px", textAlign: "center", width: 70, fontWeight: 600 }}>HSN</th>
                  <th style={{ borderRight: "1px solid #000", padding: "6px", textAlign: "center", width: 60, fontWeight: 600 }}>QTY.</th>
                  <th style={{ borderRight: "1px solid #000", padding: "6px", textAlign: "right", width: 80, fontWeight: 600 }}>RATE</th>
                  <th style={{ padding: "6px", textAlign: "right", width: 100, fontWeight: 600 }}>AMOUNT</th>
                </tr>
              </thead>
              <tbody>
                {invoice.lineItems?.map((l, i) => (
                  <tr key={i} style={{ borderBottom: "0px solid #000", fontSize: 10 }}>
                    <td style={{ borderRight: "1px solid #000", padding: "6px", textAlign: "center", verticalAlign: "top" }}>{i + 1}</td>
                    <td style={{ borderRight: "1px solid #000", padding: "6px", verticalAlign: "top" }}>{l.name}</td>
                    <td style={{ borderRight: "1px solid #000", padding: "6px", textAlign: "center", verticalAlign: "top" }}>{l.hsnCode || "N/A"}</td>
                    <td style={{ borderRight: "1px solid #000", padding: "6px", textAlign: "center", verticalAlign: "top" }}>{l.qty}</td>
                    <td style={{ borderRight: "1px solid #000", padding: "6px", textAlign: "right", verticalAlign: "top" }}>{formatCurrency(l.price).replace("₹", "")}</td>
                    <td style={{ padding: "6px", textAlign: "right", verticalAlign: "top" }}>{formatCurrency(l.amount)}</td>
                  </tr>
                ))}
                <tr style={{ height: "100%" }}>
                  <td style={{ borderRight: "1px solid #000" }}></td>
                  <td style={{ borderRight: "1px solid #000" }}></td>
                  <td style={{ borderRight: "1px solid #000" }}></td>
                  <td style={{ borderRight: "1px solid #000" }}></td>
                  <td style={{ borderRight: "1px solid #000" }}></td>
                  <td></td>
                </tr>
                {Object.entries(taxRatesGroups).map(([rate, vals]) => (
                  vals.cgst > 0 && <React.Fragment key={rate}>
                    <tr><td colSpan="4" style={{ textAlign: "right", padding: "4px 8px", fontSize: 10, borderRight: "1px solid #000" }}><em>CGST @{Number(rate)/2}%</em></td><td style={{ borderRight: "1px solid #000" }}></td><td style={{ textAlign: "right", padding: "4px 6px", fontSize: 10 }}>{formatCurrency(vals.cgst)}</td></tr>
                    <tr><td colSpan="4" style={{ textAlign: "right", padding: "4px 8px", fontSize: 10, borderRight: "1px solid #000" }}><em>SGST @{Number(rate)/2}%</em></td><td style={{ borderRight: "1px solid #000" }}></td><td style={{ textAlign: "right", padding: "4px 6px", fontSize: 10 }}>{formatCurrency(vals.sgst)}</td></tr>
                  </React.Fragment>
                ))}
                {invoice.discount > 0 && <tr><td colSpan="4" style={{ textAlign: "right", padding: "4px 8px", fontSize: 10, borderRight: "1px solid #000" }}><em>Discount</em></td><td style={{ borderRight: "1px solid #000" }}></td><td style={{ textAlign: "right", padding: "4px 6px", fontSize: 10 }}>-{formatCurrency(invoice.discount)}</td></tr>}
                <tr style={{ borderTop: "1px solid #000", background: "#f0f0f0" }}>
                  <td colSpan="3" style={{ textAlign: "right", padding: "6px 8px", fontWeight: 700, borderRight: "1px solid #000" }}>TOTAL</td>
                  <td style={{ textAlign: "center", padding: "6px", fontWeight: 700, borderRight: "1px solid #000" }}>{totalQty}</td>
                  <td style={{ borderRight: "1px solid #000" }}></td>
                  <td style={{ textAlign: "right", padding: "6px", fontWeight: 700 }}>{formatCurrency(invoice.total)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div style={{ marginTop: 12, border: "1px solid #000" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10, textAlign: "right" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #000", background: "#f0f0f0" }}>
                  <th rowSpan="2" style={{ borderRight: "1px solid #000", padding: "4px", textAlign: "center", verticalAlign: "middle" }}>HSN/SAC</th>
                  <th rowSpan="2" style={{ borderRight: "1px solid #000", padding: "4px", textAlign: "center", verticalAlign: "middle" }}>Taxable Value</th>
                  <th colSpan="2" style={{ borderRight: "1px solid #000", borderBottom: "1px solid #000", padding: "4px", textAlign: "center" }}>CGST</th>
                  <th colSpan="2" style={{ borderRight: "1px solid #000", borderBottom: "1px solid #000", padding: "4px", textAlign: "center" }}>SGST</th>
                  <th rowSpan="2" style={{ padding: "4px", textAlign: "center", verticalAlign: "middle" }}>Total Tax Amount</th>
                </tr>
                <tr style={{ borderBottom: "1px solid #000", background: "#f0f0f0" }}>
                  <th style={{ borderRight: "1px solid #000", padding: "2px", textAlign: "center" }}>Rate</th>
                  <th style={{ borderRight: "1px solid #000", padding: "2px", textAlign: "center" }}>Amount</th>
                  <th style={{ borderRight: "1px solid #000", padding: "2px", textAlign: "center" }}>Rate</th>
                  <th style={{ borderRight: "1px solid #000", padding: "2px", textAlign: "center" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {Object.values(hsnSummary).map((h, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #000" }}>
                    <td style={{ borderRight: "1px solid #000", padding: "4px", textAlign: "center" }}>{h.hsn}</td>
                    <td style={{ borderRight: "1px solid #000", padding: "4px" }}>{formatCurrency(h.taxableValue).replace("₹", "")}</td>
                    <td style={{ borderRight: "1px solid #000", padding: "4px", textAlign: "center" }}>{h.taxRate > 0 ? `${Number(h.taxRate)/2}%` : "0%"}</td>
                    <td style={{ borderRight: "1px solid #000", padding: "4px" }}>{formatCurrency(h.cgstAmount).replace("₹", "")}</td>
                    <td style={{ borderRight: "1px solid #000", padding: "4px", textAlign: "center" }}>{h.taxRate > 0 ? `${Number(h.taxRate)/2}%` : "0%"}</td>
                    <td style={{ borderRight: "1px solid #000", padding: "4px" }}>{formatCurrency(h.sgstAmount).replace("₹", "")}</td>
                    <td style={{ padding: "4px" }}>{formatCurrency(h.totalTax)}</td>
                  </tr>
                ))}
                <tr style={{ fontWeight: 700, background: "#f0f0f0" }}>
                  <td style={{ borderRight: "1px solid #000", padding: "4px", textAlign: "center" }}>Total</td>
                  <td style={{ borderRight: "1px solid #000", padding: "4px" }}>{formatCurrency(aggregateTax.taxableValue).replace("₹", "")}</td>
                  <td style={{ borderRight: "1px solid #000" }}></td>
                  <td style={{ borderRight: "1px solid #000", padding: "4px" }}>{formatCurrency(aggregateTax.cgstAmount).replace("₹", "")}</td>
                  <td style={{ borderRight: "1px solid #000" }}></td>
                  <td style={{ borderRight: "1px solid #000", padding: "4px" }}>{formatCurrency(aggregateTax.sgstAmount).replace("₹", "")}</td>
                  <td style={{ padding: "4px" }}>{formatCurrency(aggregateTax.totalTax)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div style={{ marginTop: 12, border: "1px solid #000" }}>
            <div style={{ borderBottom: "1px solid #000", padding: "6px 12px", fontSize: 10 }}>
              <div style={{ marginBottom: 2 }}>Total Amount (in words)</div>
              <strong>Rupees {invoice.total} Only</strong>
            </div>
            <div style={{ display: "flex", minHeight: "100px" }}>
              <div style={{ flex: 1.2, borderRight: "1px solid #000", padding: "8px 12px", fontSize: 9 }}>
                <strong style={{ fontSize: 10, display: "block", marginBottom: 6 }}>Bank Details</strong>
                <table style={{ width: "100%" }}>
                  <tbody>
                    <tr><td style={{ width: 80, padding: 2 }}>Name:</td><td><strong>{businessDetails.companyName}</strong></td></tr>
                    <tr><td style={{ padding: 2 }}>IFSC Code:</td><td><strong>{businessDetails.ifsc}</strong></td></tr>
                    <tr><td style={{ padding: 2 }}>Account No:</td><td><strong>{businessDetails.accountNo}</strong></td></tr>
                    <tr><td style={{ padding: 2 }}>Bank:</td><td><strong>{businessDetails.bankName}</strong></td></tr>
                  </tbody>
                </table>
              </div>
              <div style={{ flex: 1.5, borderRight: "1px solid #000", padding: "8px 12px", fontSize: 9 }}>
                <strong style={{ fontSize: 10, display: "block", marginBottom: 6 }}>Terms and Conditions</strong>
                <div>We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.</div>
              </div>
              <div style={{ flex: 1.3, padding: "8px 12px", display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", fontSize: 9 }}>
                <div style={{ paddingBottom: 30 }}></div>
                <div>Authorised Signatory For</div>
                <strong style={{ textAlign: "center", marginTop: 4 }}>{businessDetails.companyName}</strong>
              </div>
            </div>
          </div>
          
        </div>
      </div>

      <div style={{ background: "#fff", borderTop: "1px solid #ddd", flexShrink: 0 }}>
        <div style={{ display: "flex" }}>
          <button onClick={() => window.print()} style={{ flex: 1, background: "#fff", border: "none", padding: "14px 0", color: "#5e35b1", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <span style={{ fontSize: 24, lineHeight: 1 }}>🖨️</span><span style={{ fontSize: 13, fontWeight: 600 }}>Print</span>
          </button>
          <button onClick={handleDownload} style={{ flex: 1, background: "#fff", border: "none", padding: "14px 0", color: "#5e35b1", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <span style={{ fontSize: 24, lineHeight: 1 }}>⬇️</span><span style={{ fontSize: 13, fontWeight: 600 }}>Download</span>
          </button>
          <button onClick={onClose} style={{ flex: 2, background: "#5e35b1", border: "none", color: "#fff", fontSize: 16, fontWeight: 600, cursor: "pointer" }}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function PartyForm({ party, onSave, onClose }) {
  const [form, setForm] = useState(party || { name: "", phone: "", gstin: "", type: "customer", balance: 0 });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <div style={{ width: 420, padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
        <h3 style={{ margin: 0, fontSize: 16, color: "var(--color-text-primary)" }}>{party ? "Edit Party" : "Add Party"}</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--color-text-secondary)" }}>✕</button>
      </div>
      {[["Party Name*", "name", "text"], ["Phone", "phone", "tel"], ["GSTIN", "gstin", "text"], ["Address", "address", "text"]].map(([label, key, type]) => (
        <div key={key} style={{ marginBottom: 14 }}>
          <label style={labelStyle}>{label}</label>
          <input type={type} value={form[key] || ""} onChange={e => set(key, e.target.value)} style={inputStyle} />
        </div>
      ))}
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Type</label>
        <select value={form.type} onChange={e => set("type", e.target.value)} style={inputStyle}>
          <option value="customer">Customer</option>
          <option value="supplier">Supplier</option>
        </select>
      </div>
      <div style={{ marginBottom: 20 }}>
        <label style={labelStyle}>Opening Balance (₹)</label>
        <input type="number" value={form.balance || 0} onChange={e => set("balance", Number(e.target.value))} style={inputStyle} />
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <button onClick={onClose} style={{ padding: "8px 20px", borderRadius: 8, border: "0.5px solid var(--color-border-secondary)", background: "transparent", cursor: "pointer", fontSize: 13, color: "var(--color-text-primary)" }}>Cancel</button>
        <button onClick={() => { if (!form.name) return alert("Name is required"); onSave(form); }} style={{ padding: "8px 24px", borderRadius: 8, border: "none", background: "#1a237e", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 500 }}>Save</button>
      </div>
    </div>
  );
}

function ItemForm({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || { name: "", hsnCode: "", unit: "Pcs", salePrice: 0, purchasePrice: 0, tax: 18, stock: 0 });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <div style={{ width: 440, padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
        <h3 style={{ margin: 0, fontSize: 16, color: "var(--color-text-primary)" }}>{item ? "Edit Item" : "Add Item"}</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--color-text-secondary)" }}>✕</button>
      </div>
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Item Name*</label>
        <input value={form.name} onChange={e => set("name", e.target.value)} style={inputStyle} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
        <div><label style={labelStyle}>HSN Code</label><input value={form.hsnCode || ""} onChange={e => set("hsnCode", e.target.value)} style={inputStyle} /></div>
        <div>
          <label style={labelStyle}>Unit</label>
          <select value={form.unit} onChange={e => set("unit", e.target.value)} style={inputStyle}>
            {["Pcs", "Kg", "g", "L", "mL", "Box", "Bag", "Can", "Dozen", "Meter"].map(u => <option key={u}>{u}</option>)}
          </select>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
        <div><label style={labelStyle}>Sale Price (₹)*</label><input type="number" value={form.salePrice} onChange={e => set("salePrice", Number(e.target.value))} style={inputStyle} /></div>
        <div><label style={labelStyle}>Purchase Price (₹)</label><input type="number" value={form.purchasePrice} onChange={e => set("purchasePrice", Number(e.target.value))} style={inputStyle} /></div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
        <div>
          <label style={labelStyle}>GST Tax Rate</label>
          <select value={form.tax} onChange={e => set("tax", Number(e.target.value))} style={inputStyle}>
            {TAX_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
          </select>
        </div>
        <div><label style={labelStyle}>Opening Stock</label><input type="number" value={form.stock || 0} onChange={e => set("stock", Number(e.target.value))} style={inputStyle} /></div>
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <button onClick={onClose} style={{ padding: "8px 20px", borderRadius: 8, border: "0.5px solid var(--color-border-secondary)", background: "transparent", cursor: "pointer", fontSize: 13, color: "var(--color-text-primary)" }}>Cancel</button>
        <button onClick={() => { if (!form.name) return alert("Name is required"); onSave(form); }} style={{ padding: "8px 24px", borderRadius: 8, border: "none", background: "#1a237e", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 500 }}>Save</button>
      </div>
    </div>
  );
}

function ModalOverlay({ children, onClose }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "var(--color-background-primary)", borderRadius: 14, boxShadow: "0 8px 40px rgba(0,0,0,0.18)", maxHeight: "90vh", overflow: "auto" }}>
        {children}
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = { paid: ["#e8f5e9", "#1b5e20"], unpaid: ["#ffebee", "#b71c1c"], partial: ["#fff3e0", "#e65100"] };
  const [bg, color] = map[status] || map["unpaid"];
  return <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 4, background: bg, color, fontWeight: 500, textTransform: "capitalize" }}>{status}</span>;
}

function Card({ title, children, action }) {
  return (
    <div style={{ background: "var(--color-background-primary)", borderRadius: 10, border: "0.5px solid var(--color-border-tertiary)", padding: "16px 18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h4 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "var(--color-text-primary)" }}>{title}</h4>
        {action && <button onClick={action.fn} style={{ background: "none", border: "none", color: "#1a237e", fontSize: 12, cursor: "pointer", fontWeight: 500 }}>{action.label} →</button>}
      </div>
      {children}
    </div>
  );
}

function Empty({ label }) {
  return <div style={{ textAlign: "center", padding: "20px 0", color: "var(--color-text-secondary)", fontSize: 13 }}>{label}</div>;
}

function EmptyState({ icon, title, desc, action }) {
  return (
    <div style={{ textAlign: "center", padding: "60px 20px" }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 6, color: "var(--color-text-primary)" }}>{title}</div>
      <div style={{ color: "var(--color-text-secondary)", fontSize: 13, marginBottom: 20 }}>{desc}</div>
      {action && <button onClick={action.fn} style={{ background: "#1a237e", color: "#fff", border: "none", padding: "10px 24px", borderRadius: 8, cursor: "pointer", fontSize: 14, fontWeight: 500 }}>{action.label}</button>}
    </div>
  );
}

const labelStyle = { display: "block", fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 4, fontWeight: 500 };
const inputStyle = { width: "100%", padding: "8px 10px", borderRadius: 8, border: "0.5px solid var(--color-border-tertiary)", background: "var(--color-background-primary)", fontSize: 13, color: "var(--color-text-primary)", boxSizing: "border-box", marginBottom: 0 };

function ProfileTab({ businessDetails, updateBusinessDetails }) {
  const [form, setForm] = useState(businessDetails);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => set("profilePicture", reader.result);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div style={{ maxWidth: 880, margin: "0 auto", paddingBottom: 40 }}>
      <div style={{ background: "var(--color-background-primary)", borderRadius: 12, padding: "24px 32px", border: "0.5px solid var(--color-border-tertiary)", boxShadow: "0 2px 10px rgba(0,0,0,0.02)" }}>
        <h3 style={{ margin: "0 0 24px 0", fontSize: 17, color: "var(--color-text-primary)", borderBottom: "1px solid var(--color-border-secondary)", paddingBottom: 12 }}>Business Details</h3>
        
        <div style={{ display: "flex", gap: 36, marginBottom: 30, flexWrap: "wrap" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ width: 110, height: 110, borderRadius: "50%", background: "var(--color-background-secondary)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", border: "2px dashed var(--color-border-primary)", position: "relative" }}>
              {form.profilePicture ? (
                <img src={form.profilePicture} alt="Profile" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <span style={{ fontSize: 12, color: "var(--color-text-secondary)", textAlign: "center", padding: 10 }}>Company<br/>Logo</span>
              )}
            </div>
            <label style={{ marginTop: 14, background: "#f0f0f5", color: "#1a237e", padding: "6px 14px", borderRadius: 6, fontSize: 12, cursor: "pointer", fontWeight: 600, border: "1px solid #d0d0eb" }}>
              Upload Logo
              <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: "none" }} />
            </label>
            {form.profilePicture && (
              <button onClick={() => set("profilePicture", "")} style={{ marginTop: 8, background: "none", border: "none", color: "#b71c1c", fontSize: 11, cursor: "pointer" }}>Remove</button>
            )}
          </div>

          <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px 24px", minWidth: 400 }}>
            <div>
              <label style={labelStyle}>Company name</label>
              <input value={form.companyName} onChange={e => set("companyName", e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Phone</label>
              <input type="tel" value={form.phone} onChange={e => set("phone", e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Email</label>
              <input type="email" value={form.email} onChange={e => set("email", e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>GST Number</label>
              <input value={form.gstNumber} onChange={e => set("gstNumber", e.target.value)} style={{ ...inputStyle, textTransform: "uppercase" }} />
            </div>
            <div>
              <label style={labelStyle}>PAN Number</label>
              <input value={form.panNumber} onChange={e => set("panNumber", e.target.value)} style={{ ...inputStyle, textTransform: "uppercase" }} />
            </div>
            <div>
              <label style={labelStyle}>Address / Origin</label>
              <input value={form.address} onChange={e => set("address", e.target.value)} style={inputStyle} />
            </div>
          </div>
        </div>

        <h3 style={{ margin: "40px 0 24px 0", fontSize: 17, color: "var(--color-text-primary)", borderBottom: "1px solid var(--color-border-secondary)", paddingBottom: 12 }}>Bank Details</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px 24px", paddingBottom: 20 }}>
          <div>
            <label style={labelStyle}>Bank Name</label>
            <input value={form.bankName} onChange={e => set("bankName", e.target.value)} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Account Number</label>
            <input value={form.accountNo} onChange={e => set("accountNo", e.target.value)} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>IFSC Code</label>
            <input value={form.ifsc} onChange={e => set("ifsc", e.target.value)} style={{ ...inputStyle, textTransform: "uppercase" }} />
          </div>
        </div>

        <div style={{ borderTop: "1px solid var(--color-border-secondary)", paddingTop: 20, display: "flex", justifyContent: "flex-end" }}>
          <button onClick={() => updateBusinessDetails(form)} style={{ padding: "12px 32px", borderRadius: 8, border: "none", background: "#1a237e", color: "#fff", cursor: "pointer", fontSize: 14, fontWeight: 600, boxShadow: "0 4px 12px rgba(26, 35, 126, 0.2)" }}>Save Changes</button>
        </div>
      </div>
    </div>
  );
}