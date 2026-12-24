# Restaurant Management MVP - Quick Start Guide

## What's New (Aug 29, 2026)

This dashboard now includes three production-ready features for your restaurant management MVP:

### 1. 🎯 Professional Landing Page
**Location:** `http://localhost:3000/`
- Feature highlights
- Tech stack showcase
- Clear call-to-action buttons
- Responsive mobile design

### 2. 🏪 Restaurant Management
**Location:** `/dashboard/restaurants`
- **Create:** Add new restaurants with name, slug, timezone, and currency
- **Read:** View all restaurants in a professional table format
- **Update:** Edit restaurant details via modal dialog
- **Delete:** Remove restaurants with confirmation
- **Select:** Mark a restaurant as active for menu management

**Features:**
- Form validation
- Error alerts
- Loading states
- Empty states
- Timezone dropdown (7 options)
- Currency dropdown (7 options)

### 3. 🍽️ Menu Management
**Location:** `/dashboard/menu`
- Tabbed interface: Categories | Items
- **Categories:**
  - Create, read, update, delete
  - Add descriptions
  - Mark as active/inactive
  
- **Menu Items:**
  - Create, read, update, delete
  - Organize by category (automatically grouped)
  - Full pricing support (price, cost, markup calculation)
  - SKU tracking
  - Featured flag for promotions
  - Active/inactive status

**Features:**
- Modal forms with validation
- Items grouped by category
- Professional card-based layout
- Price display with currency
- Cost tracking
- Status badges (Featured, Inactive)
- Delete confirmation dialogs

---

## Getting Started - Development

### Prerequisites
- Node.js 20+
- pnpm 9+
- MySQL database running
- `.env` file configured with `DATABASE_URL`

### Installation & Setup
```bash
# Install dependencies
pnpm install

# Set up database
docker compose up -d
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# Start the dashboard dev server
pnpm --filter @restaurant-platform/dashboard dev
```

The dashboard will be available at `http://localhost:3000`

### Start the API (in another terminal)
```bash
pnpm --filter @restaurant-platform/api dev
# API will run on http://localhost:4000
```

---

## Testing the Features

### 1. Test Landing Page
1. Navigate to `http://localhost:3000`
2. Verify:
   - Professional header with navigation
   - Hero section with CTA buttons
   - Feature cards (6 features)
   - Tech stack section
   - CTA section
   - Footer with links
   - Responsive on mobile

### 2. Test Restaurant Management
1. Sign in at `/login` (use test credentials from seed data)
2. Navigate to `/restaurants`
3. Test workflow:
   - Click "**+ New Restaurant**"
   - Fill form: Name (required), Slug (required), Timezone, Currency
   - Submit and see it appear in table
   - Click "**Select**" to mark as active
   - Click "**Edit**" to modify details
   - Click "**Delete**" and confirm to remove

**Key UX Elements:**
- Form validation prevents empty submissions
- Error alerts slide in from top
- Table highlights selected restaurant
- Modal dialog provides focused UX

### 3. Test Menu Management
1. Select a restaurant (from Restaurants page)
2. Navigate to `/menu`
3. Start with **Categories**:
   - Click "**+ New Category**"
   - Add category (e.g., "Appetizers", "Main Courses")
   - Edit or delete as needed

4. Switch to **Items**:
   - Click "**+ New Item**"
   - Fill required fields: Name, Category, Price
   - Add optional: Description, Cost, SKU, Featured flag
   - Submit
   - Items automatically group by category
   - Edit or delete items

**Professional Features:**
- Items organized by category
- Price displayed with currency badge
- Cost field for margin calculation
- SKU tracking for inventory
- Featured badge for promotions
- Inactive flag for unavailable items

---

## API Integration

All features are fully connected to the NestJS API:

### Restaurant Endpoints
- `POST /restaurants` - Create
- `GET /restaurants` - List
- `GET /restaurants/:restaurantId` - Get one
- `PUT /restaurants/:restaurantId` - Update
- `DELETE /restaurants/:restaurantId` - Delete

### Menu Endpoints
- `POST /menu/categories/:restaurantId` - Create category
- `GET /menu/categories/:restaurantId` - List categories
- `PUT /menu/categories/:restaurantId/:categoryId` - Update category
- `DELETE /menu/categories/:restaurantId/:categoryId` - Delete category
- `POST /menu/items/:restaurantId` - Create item
- `GET /menu/items/:restaurantId` - List items
- `PUT /menu/items/:restaurantId/:itemId` - Update item
- `DELETE /menu/items/:restaurantId/:itemId` - Delete item

---

## UI/UX Highlights

### Design System
- **Colors:** Professional brand colors (slate, orange accent, success/danger indicators)
- **Spacing:** Consistent padding and margins (4px grid)
- **Typography:** Clear hierarchy with 3 font weights
- **Animations:** Subtle transitions on hover and state changes

### Components
- **Modals:** Focused forms with clear actions
- **Tables:** Sortable with hover states
- **Cards:** Grid-based layout with shadows
- **Buttons:** Clear primary/secondary/danger variants
- **Forms:** Grouped inputs with validation states
- **Alerts:** Slide-in error/success notifications
- **Badges:** Status indicators (Featured, Inactive)

### Responsive Design
- Mobile-first approach
- Breakpoint at 768px
- Grid adjusts from 3 columns → 1 column
- Touch-friendly button sizes
- Full-width modals on mobile

---

## File Structure

```
apps/dashboard/
├── app/
│   ├── page.tsx                 # ✨ NEW: Professional landing page
│   ├── landing.css              # ✨ NEW: Landing page styles
│   ├── restaurants/
│   │   ├── page.tsx            # ✨ ENHANCED: Full CRUD UI
│   │   └── restaurants.css      # ✨ NEW: Comprehensive styling
│   ├── menu/
│   │   ├── page.tsx            # ✨ ENHANCED: Categories + Items
│   │   └── menu.css            # ✨ NEW: Tab and card styles
│   ├── components/
│   │   ├── app-shell.tsx       # Layout wrapper
│   │   └── auth-guard.tsx      # Role-based access
│   ├── lib/
│   │   └── api.ts              # API client with token management
│   └── globals.css             # Global design tokens

packages/
├── ui/                          # Shared UI components
├── types/                       # Shared TypeScript types
└── database/                    # Prisma schema & migrations
```

---

## Known Limitations (Next Phase)

- No image upload for menu items (planned for next sprint)
- No bulk operations (multi-select delete/activate)
- No drag-to-reorder items
- No customer-facing menu preview
- No integration with POS or reservations yet

---

## Next Steps

1. **Testing:** Test all workflows with real data
2. **Branches:** Add branch management (per-restaurant locations)
3. **Staff:** Complete staff management with role assignments
4. **Branches Pages:** Complete implementation
5. **Reservations:** Connect to table management
6. **Orders:** POS system integration
7. **Mobile App:** Expand Expo shell with real features
8. **Tests:** Add unit and E2E tests
9. **CI/CD:** Set up automated testing and deployment

---

## Support

For issues or questions:
1. Check console errors (F12 Dev Tools)
2. Review API logs (API terminal)
3. Check `.env` file for correct `DATABASE_URL`
4. Ensure MySQL is running: `docker compose up -d`
5. Verify auth token is stored in localStorage

**API Documentation:** `http://localhost:4000/api/docs` (when API is running)

---

**Built with:** NestJS • Next.js • TypeScript • Prisma • MySQL • Tailwind CSS
**Status:** MVP Ready for Beta Testing ✨
