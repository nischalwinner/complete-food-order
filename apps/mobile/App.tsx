import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  badge?: string;
};

const menuItems: MenuItem[] = [
  { id: "m1", name: "Margherita Pizza", category: "Mains", price: 14.5, description: "Fresh basil, mozzarella, tomato sauce", badge: "Popular" },
  { id: "m2", name: "Crispy Calamari", category: "Starters", price: 9.5, description: "Lemon aioli and chili salt", badge: "Chef pick" },
  { id: "m3", name: "Truffle Fries", category: "Starters", price: 6.9, description: "Parmesan and herb finish", badge: "New" },
  { id: "m4", name: "Herb Chicken Bowl", category: "Mains", price: 16.2, description: "Roasted veg and saffron rice", badge: "High protein" },
  { id: "m5", name: "Tiramisu", category: "Desserts", price: 7.8, description: "Espresso-soaked sponge and mascarpone", badge: "Sweet" },
  { id: "m6", name: "Citrus Spritz", category: "Drinks", price: 5.4, description: "Fresh orange, mint and tonic", badge: "Fresh" },
  { id: "m7", name: "Grilled Halloumi", category: "Starters", price: 8.4, description: "Charred peaches and rocket", badge: "Vegetarian" },
  { id: "m8", name: "Wild Mushroom Pasta", category: "Mains", price: 15.6, description: "Creamy parmesan, shallots and thyme", badge: "House special" }
];

const categories = ["All", "Starters", "Mains", "Desserts", "Drinks"] as const;

type Category = (typeof categories)[number];

const formatMoney = (value: number): string => `£${value.toFixed(2)}`;

export default function App(): JSX.Element {
  const [selectedCategory, setSelectedCategory] = useState<Category>("All");
  const [cart, setCart] = useState<Record<string, number>>({});

  const visibleItems = useMemo(() => {
    return selectedCategory === "All"
      ? menuItems
      : menuItems.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  const itemCount = useMemo(
    () => Object.values(cart).reduce((sum, quantity) => sum + quantity, 0),
    [cart]
  );

  const subtotal = useMemo(() => {
    return menuItems.reduce((sum, item) => {
      const quantity = cart[item.id] ?? 0;
      return sum + quantity * item.price;
    }, 0);
  }, [cart]);

  const cartItems = useMemo(
    () => menuItems.filter((item) => (cart[item.id] ?? 0) > 0),
    [cart]
  );

  const addItem = (item: MenuItem): void => {
    setCart((current) => ({
      ...current,
      [item.id]: (current[item.id] ?? 0) + 1
    }));
  };

  const updateQuantity = (itemId: string, delta: number): void => {
    setCart((current) => {
      const nextCount = (current[itemId] ?? 0) + delta;
      if (nextCount <= 0) {
        const { [itemId]: _removed, ...rest } = current;
        return rest;
      }
      return { ...current, [itemId]: nextCount };
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.headerCard}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.eyebrow}>Open now</Text>
              <Text style={styles.title}>Harbor & Hearth</Text>
            </View>
            <View style={styles.pill}>
              <Text style={styles.pillText}>18-24 min</Text>
            </View>
          </View>

          <Text style={styles.address}>2 Marina Walk · Delivery to West End</Text>

          <View style={styles.toggleRow}>
            <TouchableOpacity style={[styles.toggleButton, styles.toggleButtonActive]}>
              <Text style={[styles.toggleText, styles.toggleTextActive]}>Dining</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toggleButton}>
              <Text style={styles.toggleText}>Pickup</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchStrip}>
          <Text style={styles.searchText}>Search menu</Text>
          <Text style={styles.searchIcon}>⌕</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {categories.map((category) => {
            const isSelected = selectedCategory === category;
            return (
              <TouchableOpacity
                key={category}
                style={[styles.categoryTab, isSelected && styles.categoryTabActive]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text style={[styles.categoryText, isSelected && styles.categoryTextActive]}>{category}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Popular dishes</Text>
          <Text style={styles.sectionMeta}>{visibleItems.length} items</Text>
        </View>

        <View style={styles.menuGrid}>
          {visibleItems.map((item) => {
            const quantity = cart[item.id] ?? 0;
            return (
              <View key={item.id} style={styles.menuCard}>
                <View style={styles.menuImage}>
                  <Text style={styles.menuImageText}>{item.name.slice(0, 2).toUpperCase()}</Text>
                </View>

                {item.badge ? <View style={styles.badge}><Text style={styles.badgeText}>{item.badge}</Text></View> : null}

                <View style={styles.menuInfo}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemDescription}>{item.description}</Text>
                </View>

                <View style={styles.priceRow}>
                  <Text style={styles.price}>{formatMoney(item.price)}</Text>
                  <TouchableOpacity style={styles.addButton} onPress={() => addItem(item)}>
                    <Text style={styles.addButtonText}>+ Add</Text>
                  </TouchableOpacity>
                </View>

                {quantity > 0 ? (
                  <View style={styles.stepper}>
                    <TouchableOpacity onPress={() => updateQuantity(item.id, -1)} style={styles.stepperButton}>
                      <Text style={styles.stepperText}>−</Text>
                    </TouchableOpacity>
                    <Text style={styles.stepperValue}>{quantity}</Text>
                    <TouchableOpacity onPress={() => updateQuantity(item.id, 1)} style={styles.stepperButton}>
                      <Text style={styles.stepperText}>+</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={styles.checkoutCard}>
          <View style={styles.checkoutHeader}>
            <Text style={styles.checkoutTitle}>Your order</Text>
            <Text style={styles.checkoutMeta}>{itemCount} items</Text>
          </View>

          {cartItems.length === 0 ? (
            <Text style={styles.emptyState}>Add a few dishes to build your order.</Text>
          ) : (
            cartItems.map((item) => (
              <View key={item.id} style={styles.cartRow}>
                <View>
                  <Text style={styles.cartName}>{item.name}</Text>
                  <Text style={styles.cartPrice}>{formatMoney(item.price)}</Text>
                </View>
                <Text style={styles.cartQty}>x{cart[item.id] ?? 1}</Text>
              </View>
            ))
          )}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.totalValue}>{formatMoney(subtotal)}</Text>
          </View>

          <TouchableOpacity style={styles.checkoutButton}>
            <Text style={styles.checkoutButtonText}>Checkout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8fafc"
  },
  container: {
    padding: 20,
    paddingBottom: 40,
    backgroundColor: "#f8fafc"
  },
  headerCard: {
    backgroundColor: "#0f172a",
    borderRadius: 20,
    padding: 18,
    marginBottom: 18
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  eyebrow: {
    color: "#fbbf24",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase"
  },
  title: {
    marginTop: 4,
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "800"
  },
  pill: {
    backgroundColor: "#1e293b",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  pillText: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "700"
  },
  address: {
    color: "#cbd5e1",
    fontSize: 13,
    marginTop: 12,
    marginBottom: 16
  },
  toggleRow: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#111827",
    borderRadius: 12,
    padding: 6
  },
  toggleButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center"
  },
  toggleButtonActive: {
    backgroundColor: "#f97316"
  },
  toggleText: {
    color: "#e2e8f0",
    fontSize: 13,
    fontWeight: "700"
  },
  toggleTextActive: {
    color: "#ffffff"
  },
  searchStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    borderColor: "#e2e8f0",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18
  },
  searchText: {
    color: "#64748b",
    fontSize: 14,
    fontWeight: "600"
  },
  searchIcon: {
    color: "#334155",
    fontSize: 18,
    fontWeight: "700"
  },
  categoryRow: {
    paddingBottom: 6,
    gap: 10
  },
  categoryTab: {
    backgroundColor: "#ffffff",
    borderColor: "#e2e8f0",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  categoryTabActive: {
    backgroundColor: "#fff7ed",
    borderColor: "#fdba74"
  },
  categoryText: {
    color: "#334155",
    fontSize: 13,
    fontWeight: "700"
  },
  categoryTextActive: {
    color: "#c2410c"
  },
  sectionHeaderRow: {
    marginTop: 18,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  sectionTitle: {
    color: "#0f172a",
    fontSize: 20,
    fontWeight: "800"
  },
  sectionMeta: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "700"
  },
  menuGrid: {
    gap: 12
  },
  menuCard: {
    backgroundColor: "#ffffff",
    borderColor: "#e2e8f0",
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    marginBottom: 4
  },
  menuImage: {
    backgroundColor: "#fef3c7",
    borderRadius: 12,
    height: 94,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12
  },
  menuImageText: {
    color: "#c2410c",
    fontSize: 20,
    fontWeight: "800"
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#ecfeff",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 10
  },
  badgeText: {
    color: "#0f766e",
    fontSize: 10,
    fontWeight: "800"
  },
  menuInfo: {
    gap: 4
  },
  itemName: {
    color: "#0f172a",
    fontSize: 18,
    fontWeight: "800"
  },
  itemDescription: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 18
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12
  },
  price: {
    color: "#0f172a",
    fontSize: 18,
    fontWeight: "800"
  },
  addButton: {
    backgroundColor: "#f97316",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  addButtonText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800"
  },
  stepper: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f8fafc",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  stepperButton: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center"
  },
  stepperText: {
    color: "#0f172a",
    fontSize: 18,
    fontWeight: "800"
  },
  stepperValue: {
    color: "#0f172a",
    fontSize: 14,
    fontWeight: "800"
  },
  checkoutCard: {
    marginTop: 20,
    backgroundColor: "#ffffff",
    borderColor: "#e2e8f0",
    borderWidth: 1,
    borderRadius: 18,
    padding: 16
  },
  checkoutHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12
  },
  checkoutTitle: {
    color: "#0f172a",
    fontSize: 20,
    fontWeight: "800"
  },
  checkoutMeta: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "700"
  },
  emptyState: {
    color: "#64748b",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 12
  },
  cartRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10
  },
  cartName: {
    color: "#0f172a",
    fontSize: 14,
    fontWeight: "700"
  },
  cartPrice: {
    color: "#64748b",
    fontSize: 12,
    marginTop: 2
  },
  cartQty: {
    color: "#0f172a",
    fontSize: 13,
    fontWeight: "800"
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    borderTopColor: "#e2e8f0",
    borderTopWidth: 1
  },
  totalLabel: {
    color: "#334155",
    fontSize: 14,
    fontWeight: "700"
  },
  totalValue: {
    color: "#0f172a",
    fontSize: 24,
    fontWeight: "800"
  },
  checkoutButton: {
    marginTop: 16,
    backgroundColor: "#f97316",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center"
  },
  checkoutButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800"
  }
});
