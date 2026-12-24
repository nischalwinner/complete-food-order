"use client";
import { useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton, StatCard } from "../components/modern-ui";
import { Modal } from "../components/modern-advanced";

interface POSTransaction {
  id: string;
  orderId: string;
  amount: string;
  method: string;
  status: "completed" | "pending" | "failed";
  timestamp: string;
  cashier: string;
}

const demoTransactions: POSTransaction[] = [
  { id: "1", orderId: "#1048", amount: "£62.40", method: "Card", status: "completed", timestamp: "12:40 PM", cashier: "Sarah" },
  { id: "2", orderId: "#1049", amount: "£81.20", method: "Cash", status: "pending", timestamp: "12:43 PM", cashier: "Mike" },
  { id: "3", orderId: "#1050", amount: "£45.90", method: "Card", status: "completed", timestamp: "12:48 PM", cashier: "Sarah" },
  { id: "4", orderId: "#1051", amount: "£134.60", method: "Digital", status: "completed", timestamp: "12:50 PM", cashier: "John" },
  { id: "5", orderId: "#1052", amount: "£92.15", method: "Card", status: "completed", timestamp: "1:05 PM", cashier: "Sarah" }
];

export default function POSPage() {
  const [transactions, setTransactions] = useState<POSTransaction[]>(demoTransactions);
  const [selectedTransaction, setSelectedTransaction] = useState<POSTransaction | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [cartItems, setCartItems] = useState([
    { name: "Grilled Salmon", qty: 2, price: 28.50 },
    { name: "Caesar Salad", qty: 1, price: 9.50 },
    { name: "Steak", qty: 1, price: 24.00 }
  ]);

  const stats = {
    today: transactions.reduce((sum, t) => sum + parseFloat(t.amount.replace("£", "")), 0).toFixed(2),
    completed: transactions.filter((t) => t.status === "completed").length,
    pending: transactions.filter((t) => t.status === "pending").length,
    transactions: transactions.length
  };

  const total = cartItems.reduce((sum, item) => sum + item.price * item.qty, 0).toFixed(2);

  return (
    <>
      <ModernHeader title="POS" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <PageHeader title="Point of Sale" icon="💳" />

          {/* Stats Row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
            <StatCard icon="💷" label="Today&apos;s Sales" value={`£${stats.today}`} color="green" trend="up" trendValue="12% increase" />
            <StatCard icon="✓" label="Completed" value={stats.completed} color="orange" />
            <StatCard icon="⏳" label="Pending" value={stats.pending} color="amber" />
            <StatCard icon="📋" label="Transactions" value={stats.transactions} color="blue" />
          </div>

          {/* POS Layout */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "2rem" }}>
            {/* Recent Transactions */}
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "1.5rem" }}>
              <h2 style={{ margin: "0 0 1.5rem 0", fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
                Recent Transactions
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxHeight: "600px", overflowY: "auto" }}>
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    onClick={() => setSelectedTransaction(tx)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "1rem",
                      background: selectedTransaction?.id === tx.id ? "#fef3c7" : "#f8fafc",
                      borderRadius: "0.5rem",
                      border: selectedTransaction?.id === tx.id ? "2px solid #f59e0b" : "1px solid #e2e8f0",
                      cursor: "pointer",
                      transition: "all 0.2s"
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: "#0f172a" }}>
                        {tx.orderId} - {tx.cashier}
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "#64748b", marginTop: "0.25rem" }}>
                        {tx.timestamp} • {tx.method}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 700, fontSize: "1.1rem", color: "#0f172a" }}>
                        {tx.amount}
                      </div>
                      <span
                        style={{
                          background: tx.status === "completed" ? "#dcfce7" : tx.status === "pending" ? "#fef3c7" : "#fee2e2",
                          color: tx.status === "completed" ? "#166534" : tx.status === "pending" ? "#92400e" : "#991b1b",
                          padding: "0.25rem 0.5rem",
                          borderRadius: "0.25rem",
                          fontSize: "0.7rem",
                          fontWeight: 600,
                          marginTop: "0.25rem",
                          display: "inline-block"
                        }}
                      >
                        {tx.status === "completed" ? "✓" : tx.status === "pending" ? "⏳" : "✕"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Checkout Cart */}
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "1.5rem", height: "fit-content" }}>
              <h2 style={{ margin: "0 0 1.5rem 0", fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
                Order Summary
              </h2>

              {/* Cart Items */}
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem", paddingBottom: "1.5rem", borderBottom: "2px solid #e2e8f0" }}>
                {cartItems.map((item) => (
                  <div key={item.name} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem" }}>
                    <div>
                      <div style={{ fontWeight: 600, color: "#0f172a" }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "#64748b" }}>
                        Qty: {item.qty} × £{item.price.toFixed(2)}
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>
                      £{(item.price * item.qty).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem", color: "#64748b" }}>
                  <span>Subtotal</span>
                  <span>£{total}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem", color: "#64748b" }}>
                  <span>Tax (20%)</span>
                  <span>£{(parseFloat(total) * 0.2).toFixed(2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.2rem", fontWeight: 700, color: "#0f172a", paddingTop: "0.75rem", borderTop: "2px solid #e2e8f0" }}>
                  <span>Total</span>
                  <span>£{(parseFloat(total) * 1.2).toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Methods */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <button
                  onClick={() => setShowCheckout(true)}
                  style={{
                    background: "#f97316",
                    color: "white",
                    border: "none",
                    padding: "0.75rem",
                    borderRadius: "0.5rem",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    cursor: "pointer"
                  }}
                >
                  💳 Card
                </button>
                <button
                  onClick={() => setShowCheckout(true)}
                  style={{
                    background: "#22c55e",
                    color: "white",
                    border: "none",
                    padding: "0.75rem",
                    borderRadius: "0.5rem",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    cursor: "pointer"
                  }}
                >
                  💵 Cash
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Checkout Modal */}
      <Modal isOpen={showCheckout} onClose={() => setShowCheckout(false)} title="Complete Payment" size="sm">
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "0.5rem", textAlign: "center" }}>
            <div style={{ fontSize: "0.85rem", color: "#64748b", marginBottom: "0.5rem" }}>
              Amount Due
            </div>
            <div style={{ fontSize: "2rem", fontWeight: 700, color: "#0f172a" }}>
              £{(parseFloat(total) * 1.2).toFixed(2)}
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <ModernButton onClick={() => setShowCheckout(false)} variant="secondary" fullWidth={true}>
              Cancel
            </ModernButton>
            <ModernButton
              onClick={() => {
                setShowCheckout(false);
              }}
              variant="primary"
              fullWidth={true}
            >
              Complete
            </ModernButton>
          </div>
        </div>
      </Modal>
    </>
  );
}
