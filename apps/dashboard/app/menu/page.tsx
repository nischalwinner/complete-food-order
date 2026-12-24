"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch, getAccessToken } from "../lib/api";
import "./menu.css";

type MenuCategory = {
  id: string;
  name: string;
  slug: string;
  branchId?: string | null;
  description?: string | null;
  isActive: boolean;
};

type MenuItem = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  branchId?: string | null;
  description?: string | null;
  price: number;
  cost?: number;
  sku?: string;
  imageUrl?: string;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder?: number;
};

type CategoryForm = {
  name: string;
  description: string;
};

type ItemForm = {
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  price: string;
  cost: string;
  sku: string;
  isActive: boolean;
  isFeatured: boolean;
};

type Tab = "categories" | "items";

export default function MenuPage(): JSX.Element {
  const [tab, setTab] = useState<Tab>("categories");
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [categoryForm, setCategoryForm] = useState<CategoryForm>({ name: "", description: "" });
  const [itemForm, setItemForm] = useState<ItemForm>({
    name: "", slug: "", categoryId: "", description: "",
    price: "", cost: "", sku: "", isActive: true, isFeatured: false
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<"category" | "item">("category");

  async function loadData(selectedRestaurantId: string): Promise<void> {
    setLoading(true);
    setError(null);

    try {
      const [categoriesData, itemsData] = await Promise.all([
        apiFetch<MenuCategory[]>(`/menu/categories/${selectedRestaurantId}`),
        apiFetch<MenuItem[]>(`/menu/items/${selectedRestaurantId}`)
      ]);

      setCategories(Array.isArray(categoriesData) ? categoriesData : []);
      setItems(Array.isArray(itemsData) ? itemsData : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load menu data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const token = getAccessToken();
    const selectedRestaurantId = window.localStorage.getItem("selectedRestaurantId");

    if (!token) {
      setError("Sign in to load the menu.");
      setLoading(false);
      return;
    }

    if (!selectedRestaurantId) {
      setError("Select a restaurant from the Restaurants page to load menu data.");
      setLoading(false);
      return;
    }

    setRestaurantId(selectedRestaurantId);
    void loadData(selectedRestaurantId);
  }, []);

  async function handleCategorySubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (!restaurantId || !categoryForm.name.trim()) {
      setError("Category name is required");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (editingId && modalMode === "category") {
        await apiFetch(`/menu/categories/${restaurantId}/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(categoryForm)
        });
      } else {
        await apiFetch(`/menu/categories/${restaurantId}`, {
          method: "POST",
          body: JSON.stringify(categoryForm)
        });
      }

      setCategoryForm({ name: "", description: "" });
      setEditingId(null);
      setModalOpen(false);
      if (restaurantId) {
        await loadData(restaurantId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save category");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleItemSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (!restaurantId || !itemForm.name.trim() || !itemForm.categoryId) {
      setError("Item name and category are required");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload = {
        name: itemForm.name,
        slug: itemForm.slug || itemForm.name.toLowerCase().replace(/\s+/g, "-"),
        categoryId: itemForm.categoryId,
        description: itemForm.description || undefined,
        price: parseFloat(itemForm.price) || 0,
        cost: itemForm.cost ? parseFloat(itemForm.cost) : undefined,
        sku: itemForm.sku || undefined,
        isActive: itemForm.isActive,
        isFeatured: itemForm.isFeatured
      };

      if (editingId && modalMode === "item") {
        await apiFetch(`/menu/items/${restaurantId}/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiFetch(`/menu/items/${restaurantId}`, {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      setItemForm({
        name: "", slug: "", categoryId: "", description: "",
        price: "", cost: "", sku: "", isActive: true, isFeatured: false
      });
      setEditingId(null);
      setModalOpen(false);
      if (restaurantId) {
        await loadData(restaurantId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save item");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(type: "category" | "item", id: string): Promise<void> {
    if (!restaurantId) return;
    if (!confirm(`Delete this ${type}? This action cannot be undone.`)) return;

    setSubmitting(true);
    setError(null);

    try {
      if (type === "category") {
        await apiFetch(`/menu/categories/${restaurantId}/${id}`, { method: "DELETE" });
      } else {
        await apiFetch(`/menu/items/${restaurantId}/${id}`, { method: "DELETE" });
      }
      await loadData(restaurantId);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to delete ${type}`);
    } finally {
      setSubmitting(false);
    }
  }

  function openCategoryModal(category?: MenuCategory): void {
    if (category) {
      setCategoryForm({ name: category.name, description: category.description || "" });
      setEditingId(category.id);
    } else {
      setCategoryForm({ name: "", description: "" });
      setEditingId(null);
    }
    setModalMode("category");
    setModalOpen(true);
  }

  function openItemModal(item?: MenuItem): void {
    if (item) {
      setItemForm({
        name: item.name,
        slug: item.slug,
        categoryId: item.categoryId,
        description: item.description || "",
        price: item.price.toString(),
        cost: item.cost?.toString() || "",
        sku: item.sku || "",
        isActive: item.isActive,
        isFeatured: item.isFeatured
      });
      setEditingId(item.id);
    } else {
      setItemForm({
        name: "", slug: "", categoryId: "", description: "",
        price: "", cost: "", sku: "", isActive: true, isFeatured: false
      });
      setEditingId(null);
    }
    setModalMode("item");
    setModalOpen(true);
  }

  function closeModal(): void {
    setModalOpen(false);
    setEditingId(null);
    setError(null);
  }

  if (!restaurantId) {
    return (
      <AuthGuard allowedRoles={["CUSTOMER", "SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "FOH", "KITCHEN", "DRIVER"]}>
        <AppShell title="Menu Management" description="Create and manage your restaurant's menu.">
          <div className="alert alert-error">{error || "No restaurant selected"}</div>
        </AppShell>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard allowedRoles={["CUSTOMER", "SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "FOH", "KITCHEN", "DRIVER"]}>
      <AppShell title="Menu Management" description="Create and manage your restaurant's menu.">
        <div className="menu-container">
          {/* Error Alert */}
          {error && <div className="alert alert-error">{error}</div>}

          {/* Tabs */}
          <div className="tabs-header">
            <button
              className={`tab-button ${tab === "categories" ? "active" : ""}`}
              onClick={() => setTab("categories")}
            >
              📂 Categories
            </button>
            <button
              className={`tab-button ${tab === "items" ? "active" : ""}`}
              onClick={() => setTab("items")}
            >
              🍽️ Items
            </button>
          </div>

          {/* Loading State */}
          {loading && <div className="loading-state">Loading menu…</div>}

          {/* Categories Tab */}
          {!loading && tab === "categories" && (
            <div className="tab-content">
              <div className="action-bar">
                <button onClick={() => openCategoryModal()} className="ui-button ui-button-primary">
                  + New Category
                </button>
              </div>

              {categories.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📂</div>
                  <h3>No categories yet</h3>
                  <p>Create your first menu category to organize items</p>
                </div>
              ) : (
                <div className="items-grid">
                  {categories.map((category) => (
                    <div key={category.id} className="item-card">
                      <div className="item-header">
                        <h4>{category.name}</h4>
                        {!category.isActive && <span className="badge inactive">Inactive</span>}
                      </div>
                      {category.description && <p>{category.description}</p>}
                      <div className="item-meta">
                        <code>{category.slug}</code>
                      </div>
                      <div className="item-actions">
                        <button
                          onClick={() => openCategoryModal(category)}
                          className="action-btn edit"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete("category", category.id)}
                          className="action-btn delete"
                          disabled={submitting}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Items Tab */}
          {!loading && tab === "items" && (
            <div className="tab-content">
              <div className="action-bar">
                <button onClick={() => openItemModal()} className="ui-button ui-button-primary">
                  + New Item
                </button>
              </div>

              {items.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">🍽️</div>
                  <h3>No items yet</h3>
                  <p>Create menu items and add them to categories</p>
                </div>
              ) : (
                <div>
                  {categories.length > 0 && categories.map((category) => {
                    const categoryItems = items.filter((item) => item.categoryId === category.id);
                    if (categoryItems.length === 0) return null;

                    return (
                      <div key={category.id} className="category-section">
                        <h3 className="category-title">{category.name}</h3>
                        <div className="items-grid">
                          {categoryItems.map((item) => (
                            <div key={item.id} className="item-card">
                              <div className="item-header">
                                <h4>{item.name}</h4>
                                <div className="item-badges">
                                  {item.isFeatured && <span className="badge featured">Featured</span>}
                                  {!item.isActive && <span className="badge inactive">Inactive</span>}
                                </div>
                              </div>
                              {item.description && <p>{item.description}</p>}
                              <div className="item-price">
                                <strong className="price-badge">£{item.price.toFixed(2)}</strong>
                                {item.cost && <small>Cost: £{item.cost.toFixed(2)}</small>}
                              </div>
                              <div className="item-meta">
                                {item.sku && <code>SKU: {item.sku}</code>}
                              </div>
                              <div className="item-actions">
                                <button
                                  onClick={() => openItemModal(item)}
                                  className="action-btn edit"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDelete("item", item.id)}
                                  className="action-btn delete"
                                  disabled={submitting}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal */}
        {modalOpen && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>
                  {modalMode === "category"
                    ? editingId ? "Edit Category" : "New Category"
                    : editingId ? "Edit Item" : "New Item"}
                </h2>
                <button onClick={closeModal} className="close-btn">✕</button>
              </div>

              {modalMode === "category" ? (
                <form onSubmit={handleCategorySubmit} className="modal-form">
                  <div className="form-group">
                    <label htmlFor="cat-name">Category Name *</label>
                    <input
                      id="cat-name"
                      type="text"
                      value={categoryForm.name}
                      onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                      placeholder="e.g., Appetizers"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="cat-desc">Description</label>
                    <textarea
                      id="cat-desc"
                      value={categoryForm.description}
                      onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                      placeholder="e.g., Start your meal with our delicious appetizers"
                      rows={3}
                    />
                  </div>
                  <div className="form-actions">
                    <button type="button" onClick={closeModal} className="ui-button ui-button-secondary">
                      Cancel
                    </button>
                    <button type="submit" disabled={submitting} className="ui-button ui-button-primary">
                      {submitting ? "Saving…" : "Save Category"}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleItemSubmit} className="modal-form">
                  <div className="form-group">
                    <label htmlFor="item-name">Item Name *</label>
                    <input
                      id="item-name"
                      type="text"
                      value={itemForm.name}
                      onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                      placeholder="e.g., Grilled Salmon"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="item-category">Category *</label>
                    <select
                      id="item-category"
                      value={itemForm.categoryId}
                      onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}
                      required
                    >
                      <option value="">Select a category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="item-desc">Description</label>
                    <textarea
                      id="item-desc"
                      value={itemForm.description}
                      onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                      placeholder="Item description"
                      rows={3}
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="item-price">Price (£) *</label>
                      <input
                        id="item-price"
                        type="number"
                        step="0.01"
                        value={itemForm.price}
                        onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                        placeholder="0.00"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="item-cost">Cost (£)</label>
                      <input
                        id="item-cost"
                        type="number"
                        step="0.01"
                        value={itemForm.cost}
                        onChange={(e) => setItemForm({ ...itemForm, cost: e.target.value })}
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="item-sku">SKU</label>
                    <input
                      id="item-sku"
                      type="text"
                      value={itemForm.sku}
                      onChange={(e) => setItemForm({ ...itemForm, sku: e.target.value })}
                      placeholder="e.g., SALMON-001"
                    />
                  </div>

                  <div className="form-checkboxes">
                    <label>
                      <input
                        type="checkbox"
                        checked={itemForm.isActive}
                        onChange={(e) => setItemForm({ ...itemForm, isActive: e.target.checked })}
                      />
                      Active
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={itemForm.isFeatured}
                        onChange={(e) => setItemForm({ ...itemForm, isFeatured: e.target.checked })}
                      />
                      Featured
                    </label>
                  </div>

                  <div className="form-actions">
                    <button type="button" onClick={closeModal} className="ui-button ui-button-secondary">
                      Cancel
                    </button>
                    <button type="submit" disabled={submitting} className="ui-button ui-button-primary">
                      {submitting ? "Saving…" : "Save Item"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </AppShell>
    </AuthGuard>
  );
}
