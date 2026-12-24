"use client";

import { useCallback, useEffect, useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton, EmptyState } from "../components/modern-ui";
import { Modal, ModernSearch, Tabs } from "../components/modern-advanced";
import { FormField, FormInput } from "../components/modern-forms";
import { apiFetch, clearAuthTokens } from "../lib/api";
import { useRouter } from "next/navigation";

type MenuCategory = {
  id: string;
  name: string;
  description?: string;
  itemCount?: number;
};

type MenuItem = {
  id: string;
  name: string;
  description?: string;
  price: number;
  categoryId: string;
  available?: boolean;
};

export default function MenuPage(): JSX.Element {
  const router = useRouter();
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("categories");
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState({ name: "", description: "" });

  const loadMenu = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      // In a real app, these would be API calls
      // For demo, we'll set some sample data
      const demoCategories: MenuCategory[] = [
        { id: "1", name: "🍕 Pizzas", description: "Fresh pizzas", itemCount: 8 },
        { id: "2", name: "🍔 Burgers", description: "Juicy burgers", itemCount: 5 },
        { id: "3", name: "🥗 Salads", description: "Healthy salads", itemCount: 6 },
        { id: "4", name: "🍰 Desserts", description: "Sweet treats", itemCount: 7 }
      ];

      const demoItems: MenuItem[] = [
        { id: "1", name: "Margherita Pizza", price: 12.99, categoryId: "1", available: true },
        { id: "2", name: "Pepperoni Pizza", price: 14.99, categoryId: "1", available: true },
        { id: "3", name: "Classic Burger", price: 9.99, categoryId: "2", available: true },
        { id: "4", name: "Double Burger", price: 13.99, categoryId: "2", available: false }
      ];

      setCategories(demoCategories);
      setItems(demoItems);
    } catch (err) {
      if (err instanceof Error && err.message.includes("401")) {
        clearAuthTokens();
        router.push("/login");
      } else {
        setError(err instanceof Error ? err.message : "Unable to load menu");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openCreateCategoryModal = () => {
    setCategoryForm({ name: "", description: "" });
    setSelectedCategory(null);
    setModalMode("create");
    setShowModal(true);
  };

  const openEditCategoryModal = (category: MenuCategory) => {
    setCategoryForm({ name: category.name, description: category.description || "" });
    setSelectedCategory(category);
    setModalMode("edit");
    setShowModal(true);
  };

  return (
    <>
      <ModernHeader title="Menu" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          {/* Header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: "2rem",
              gap: "2rem"
            }}
          >
            <div>
              <h1
                style={{
                  margin: "0 0 0.5rem 0",
                  fontSize: "2rem",
                  fontWeight: 700,
                  color: "#0f172a"
                }}
              >
                📋 Menu Management
              </h1>
              <p style={{ margin: 0, color: "#64748b", fontSize: "0.95rem" }}>
                Create and manage menu items and categories
              </p>
            </div>
            <ModernButton variant="primary" onClick={openCreateCategoryModal}>
              + New Category
            </ModernButton>
          </div>

          {/* Search */}
          <div style={{ marginBottom: "1.5rem", maxWidth: "400px" }}>
            <div
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                background: "white",
                border: "1px solid #cbd5e1",
                borderRadius: "0.625rem",
                padding: "0 1rem"
              }}
            >
              <span style={{ color: "#94a3b8", fontSize: "1.1rem", marginRight: "0.5rem" }}>
                🔍
              </span>
              <input
                type="text"
                placeholder="Search menu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  padding: "0.75rem 0",
                  fontSize: "0.9rem",
                  background: "transparent"
                }}
              />
            </div>
          </div>

          {/* Tabs */}
          <div
            style={{
              background: "white",
              borderRadius: "0.875rem",
              overflow: "hidden",
              border: "1px solid #e2e8f0"
            }}
          >
            {/* Tab Headers */}
            <div
              style={{
                display: "flex",
                gap: "0.25rem",
                borderBottom: "1px solid #e2e8f0",
                background: "#f8fafc",
                padding: "0.5rem"
              }}
            >
              <button
                onClick={() => setActiveTab("categories")}
                style={{
                  flex: 1,
                  padding: "1rem",
                  background: activeTab === "categories" ? "white" : "transparent",
                  border: activeTab === "categories" ? "2px solid #f97316" : "none",
                  color: activeTab === "categories" ? "#f97316" : "#64748b",
                  fontWeight: activeTab === "categories" ? 700 : 600,
                  cursor: "pointer",
                  borderRadius: "0.5rem",
                  transition: "all 0.2s"
                }}
              >
                📁 Categories ({categories.length})
              </button>
              <button
                onClick={() => setActiveTab("items")}
                style={{
                  flex: 1,
                  padding: "1rem",
                  background: activeTab === "items" ? "white" : "transparent",
                  border: activeTab === "items" ? "2px solid #f97316" : "none",
                  color: activeTab === "items" ? "#f97316" : "#64748b",
                  fontWeight: activeTab === "items" ? 700 : 600,
                  cursor: "pointer",
                  borderRadius: "0.5rem",
                  transition: "all 0.2s"
                }}
              >
                🍽️ Items ({items.length})
              </button>
            </div>

            {/* Tab Content */}
            <div style={{ padding: "1.5rem" }}>
              {activeTab === "categories" && (
                <div>
                  {filteredCategories.length === 0 ? (
                    <EmptyState
                      icon="📁"
                      title="No categories yet"
                      description="Create your first menu category"
                      action={
                        <ModernButton onClick={openCreateCategoryModal}>
                          Create Category
                        </ModernButton>
                      }
                    />
                  ) : (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                        gap: "1.5rem"
                      }}
                    >
                      {filteredCategories.map((category) => (
                        <div
                          key={category.id}
                          style={{
                            background: "white",
                            border: "1px solid #e2e8f0",
                            borderRadius: "0.75rem",
                            padding: "1.5rem",
                            cursor: "pointer",
                            transition: "all 0.3s",
                            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)"
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = "translateY(-4px)";
                            e.currentTarget.style.boxShadow =
                              "0 8px 24px rgba(0, 0, 0, 0.1)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow =
                              "0 1px 3px rgba(0, 0, 0, 0.05)";
                          }}
                        >
                          <h3
                            style={{
                              margin: "0 0 0.5rem 0",
                              fontSize: "1.1rem",
                              fontWeight: 700,
                              color: "#0f172a"
                            }}
                          >
                            {category.name}
                          </h3>
                          <p
                            style={{
                              margin: "0.5rem 0",
                              color: "#64748b",
                              fontSize: "0.9rem"
                            }}
                          >
                            {category.description}
                          </p>
                          <div
                            style={{
                              marginTop: "1rem",
                              paddingTop: "1rem",
                              borderTop: "1px solid #e2e8f0",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center"
                            }}
                          >
                            <span
                              style={{
                                fontSize: "0.9rem",
                                color: "#64748b",
                                fontWeight: 600
                              }}
                            >
                              {category.itemCount} items
                            </span>
                            <div style={{ display: "flex", gap: "0.5rem" }}>
                              <button
                                onClick={() => openEditCategoryModal(category)}
                                style={{
                                  background: "#f97316",
                                  color: "white",
                                  border: "none",
                                  borderRadius: "0.4rem",
                                  padding: "0.4rem 0.8rem",
                                  fontSize: "0.8rem",
                                  cursor: "pointer",
                                  transition: "all 0.2s"
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.background = "#ea580c";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.background = "#f97316";
                                }}
                              >
                                Edit
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "items" && (
                <div>
                  {filteredItems.length === 0 ? (
                    <EmptyState
                      icon="🍽️"
                      title="No items yet"
                      description="Create your first menu item"
                    />
                  ) : (
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                          <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                            <th
                              style={{
                                textAlign: "left",
                                padding: "0.75rem",
                                fontWeight: 700,
                                color: "#64748b",
                                fontSize: "0.85rem"
                              }}
                            >
                              Item Name
                            </th>
                            <th
                              style={{
                                textAlign: "left",
                                padding: "0.75rem",
                                fontWeight: 700,
                                color: "#64748b",
                                fontSize: "0.85rem"
                              }}
                            >
                              Price
                            </th>
                            <th
                              style={{
                                textAlign: "left",
                                padding: "0.75rem",
                                fontWeight: 700,
                                color: "#64748b",
                                fontSize: "0.85rem"
                              }}
                            >
                              Status
                            </th>
                            <th
                              style={{
                                textAlign: "center",
                                padding: "0.75rem",
                                fontWeight: 700,
                                color: "#64748b",
                                fontSize: "0.85rem"
                              }}
                            >
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredItems.map((item) => (
                            <tr
                              key={item.id}
                              style={{
                                borderBottom: "1px solid #e2e8f0",
                                transition: "background 0.2s"
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = "#f8fafc";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = "transparent";
                              }}
                            >
                              <td style={{ padding: "0.75rem", color: "#0f172a" }}>
                                <div style={{ fontWeight: 600 }}>{item.name}</div>
                                <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
                                  {item.description}
                                </div>
                              </td>
                              <td style={{ padding: "0.75rem", color: "#0f172a", fontWeight: 600 }}>
                                £{item.price.toFixed(2)}
                              </td>
                              <td style={{ padding: "0.75rem" }}>
                                <span
                                  style={{
                                    background: item.available ? "#dcfce7" : "#fee2e2",
                                    color: item.available ? "#166534" : "#991b1b",
                                    padding: "0.25rem 0.75rem",
                                    borderRadius: "0.375rem",
                                    fontSize: "0.8rem",
                                    fontWeight: 600
                                  }}
                                >
                                  {item.available ? "✓ Available" : "✕ Unavailable"}
                                </span>
                              </td>
                              <td style={{ padding: "0.75rem", textAlign: "center" }}>
                                <button
                                  style={{
                                    background: "#3b82f6",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "0.4rem",
                                    padding: "0.4rem 0.8rem",
                                    fontSize: "0.8rem",
                                    cursor: "pointer"
                                  }}
                                >
                                  Edit
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Create/Edit Category Modal */}
      <Modal
        isOpen={showModal}
        title={modalMode === "create" ? "Create Category" : "Edit Category"}
        onClose={() => setShowModal(false)}
        size="md"
        footer={
          <>
            <ModernButton variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </ModernButton>
            <ModernButton variant="primary">
              {modalMode === "create" ? "Create" : "Update"}
            </ModernButton>
          </>
        }
      >
        <FormField label="Category Name" required>
          <FormInput
            placeholder="e.g., 🍕 Pizzas"
            value={categoryForm.name}
            onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
          />
        </FormField>
        <FormField label="Description">
          <textarea
            placeholder="Description"
            value={categoryForm.description}
            onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
            style={{
              width: "100%",
              padding: "0.75rem 1rem",
              border: "1px solid #cbd5e1",
              borderRadius: "0.5rem",
              fontSize: "0.9rem",
              fontFamily: "inherit",
              minHeight: "80px",
              resize: "vertical"
            }}
          />
        </FormField>
      </Modal>
    </>
  );
}
