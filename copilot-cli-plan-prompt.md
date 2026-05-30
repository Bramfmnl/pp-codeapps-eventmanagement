# Event Management Code App — Copilot CLI Plan Mode Prompt

## Context

You are working inside an existing Power Apps code app project scaffolded with `pac code init` (Vite + React 18 + TypeScript). The project is located at `pp-codeapps-eventmanagement/my-app`. The app targets a Power Platform developer environment. The solution name is `EvemtManagement`. The user is authenticated as `Bramvdw94@jz8lbs.onmicrosoft.com`.

Do NOT re-scaffold the project. Build on top of the existing Vite + React + TypeScript template.

---

## Phase 1: Dataverse Data Model

Create all tables and columns listed below using `/add-dataverse` or `pac code add-data-source`. Use the environment's publisher prefix for all custom tables and columns (replace `cr_` below with the actual prefix). All custom tables should use **user-owned** ownership. All tables use the native `statecode` and `statuscode` columns — do NOT create custom status choice columns.

### Table 1: Venue

| Column | Display Name | Type | Required | Notes |
|---|---|---|---|---|
| cr_venueid | Venue | PK (auto) | — | Primary key |
| cr_name | Name | Single line of text (200) | Yes | Primary name column |
| cr_address | Address | Single line of text (400) | No | Street address |
| cr_city | City | Single line of text (100) | No | |
| cr_country | Country | Single line of text (100) | No | |
| cr_capacity | Capacity | Whole number | No | Maximum total capacity of the venue |
| cr_website | Website | URL | No | Venue website |
| statecode | Status | State | — | Active / Inactive (OOB) |
| statuscode | Status Reason | Status | — | Active / Inactive (OOB) |

**Relationships:** None inbound at this level.

---

### Table 2: Room

| Column | Display Name | Type | Required | Notes |
|---|---|---|---|---|
| cr_roomid | Room | PK (auto) | — | Primary key |
| cr_venueid | Venue | Lookup → Venue | Yes | Which venue this room belongs to |
| cr_name | Name | Single line of text (200) | Yes | Primary name column (e.g. "Hall A", "Workshop Room 3") |
| cr_floor | Floor | Single line of text (50) | No | e.g. "Ground floor", "2nd floor" |
| cr_capacity | Capacity | Whole number | No | Max capacity of this room |
| statecode | Status | State | — | OOB |
| statuscode | Status Reason | Status | — | OOB |

**Relationships:**
- Venue 1:N → Room (cr_venueid). Cascade: referential, delete restrict.

---

### Table 3: Event

| Column | Display Name | Type | Required | Notes |
|---|---|---|---|---|
| cr_eventid | Event | PK (auto) | — | Primary key |
| cr_venueid | Venue | Lookup → Venue | No | Where the event takes place. Optional for virtual/TBD events. |
| cr_name | Name | Single line of text (200) | Yes | Primary name column |
| cr_description | Description | Multiline text (rich text, 10000) | No | Supports rich text/HTML |
| cr_startdate | Start Date | Date and Time (Date Only) | Yes | |
| cr_enddate | End Date | Date and Time (Date Only) | Yes | |
| cr_maxattendees | Maximum Attendees | Whole number | No | If null, unlimited. If set, registration is blocked when count reaches this value. |
| cr_category | Category | Choice (local) | No | Values: Conference (1), Workshop (2), Webinar (3), Hackathon (4), Meetup (5), Social (6), Training (7) |
| cr_imageurl | Image URL | URL | No | Banner/thumbnail image URL for the event card |
| statecode | Status | State | — | 0 = Active, 1 = Inactive |
| statuscode | Status Reason | Status | — | Under Active: Draft (1), Published (2). Under Inactive: Completed (3), Cancelled (4). |

**Relationships:**
- Venue 1:N → Event (cr_venueid). Cascade: referential, delete restrict.

**Business rules:**
- cr_enddate must be >= cr_startdate

---

### Table 4: Session

| Column | Display Name | Type | Required | Notes |
|---|---|---|---|---|
| cr_sessionid | Session | PK (auto) | — | Primary key |
| cr_eventid | Event | Lookup → Event | Yes | Parent event |
| cr_roomid | Room | Lookup → Room | No | Which room this session is in. Optional for virtual sessions. |
| cr_speakerid | Speaker | Lookup → Contact (OOB) | No | The speaker/presenter. Uses the OOB Contact table. |
| cr_title | Title | Single line of text (300) | Yes | Primary name column |
| cr_description | Description | Multiline text (rich text, 5000) | No | |
| cr_starttime | Start Time | Date and Time (Date and Time) | Yes | Includes time component |
| cr_endtime | End Time | Date and Time (Date and Time) | Yes | Includes time component |
| cr_maxattendees | Maximum Attendees | Whole number | No | If null, unlimited. If set, session attendance registration is blocked when count reaches this value. |
| statecode | Status | State | — | OOB |
| statuscode | Status Reason | Status | — | OOB |

**Relationships:**
- Event 1:N → Session (cr_eventid). Cascade: parental (delete session when event is deleted).
- Room 1:N → Session (cr_roomid). Cascade: referential, delete restrict.
- Contact 1:N → Session (cr_speakerid). Cascade: referential, delete restrict.

**Business rules:**
- cr_endtime must be > cr_starttime
- cr_starttime and cr_endtime should fall within the parent Event's cr_startdate and cr_enddate range

---

### Table 5: Registration (Contact ↔ Event intersection)

| Column | Display Name | Type | Required | Notes |
|---|---|---|---|---|
| cr_registrationid | Registration | PK (auto) | — | Primary key |
| cr_contactid | Contact | Lookup → Contact (OOB) | Yes | The attendee |
| cr_eventid | Event | Lookup → Event | Yes | The event being registered for |
| cr_registrationdate | Registration Date | Date and Time (Date and Time) | Yes | Auto-populated on creation |
| cr_checkedinon | Checked In On | Date and Time (Date and Time) | No | Null until the attendee checks in. Timestamp of actual check-in. |
| statecode | Status | State | — | 0 = Active, 1 = Inactive |
| statuscode | Status Reason | Status | — | Under Active: Registered (1). Under Inactive: Cancelled (2), Checked In (3). |

**Relationships:**
- Contact 1:N → Registration (cr_contactid). Cascade: referential, delete restrict.
- Event 1:N → Registration (cr_eventid). Cascade: referential, delete restrict.

**Constraints (enforce in application code):**
- Unique on (cr_contactid + cr_eventid): a contact can only register once per event.
- Do NOT allow new registrations when the active registration count >= Event.cr_maxattendees (if cr_maxattendees is set).

---

### Table 6: Session Attendance (Contact ↔ Session intersection)

| Column | Display Name | Type | Required | Notes |
|---|---|---|---|---|
| cr_sessionattendanceid | Session Attendance | PK (auto) | — | Primary key |
| cr_contactid | Contact | Lookup → Contact (OOB) | Yes | The attendee |
| cr_sessionid | Session | Lookup → Session | Yes | The session being attended |
| cr_checkedinon | Checked In On | Date and Time (Date and Time) | No | Null until check-in. Timestamp of actual check-in. |
| statecode | Status | State | — | OOB |
| statuscode | Status Reason | Status | — | OOB |

**Relationships:**
- Contact 1:N → Session Attendance (cr_contactid). Cascade: referential, delete restrict.
- Session 1:N → Session Attendance (cr_sessionid). Cascade: parental (delete attendance when session is deleted).

**Constraints (enforce in application code):**
- Unique on (cr_contactid + cr_sessionid): a contact can only register once per session.
- The contact must have an active Registration for the parent Event before they can register for a Session.
- Do NOT allow new session attendance records when active count >= Session.cr_maxattendees (if set).

---

### Relationship Summary (all relationships are 1:N)

| Parent | Child | FK Column | Cascade Delete |
|---|---|---|---|
| Venue | Room | cr_venueid | Restrict |
| Venue | Event | cr_venueid | Restrict |
| Event | Session | cr_eventid | Parental (cascade) |
| Room | Session | cr_roomid | Restrict |
| Contact (OOB) | Session | cr_speakerid | Restrict |
| Contact (OOB) | Registration | cr_contactid | Restrict |
| Event | Registration | cr_eventid | Restrict |
| Contact (OOB) | Session Attendance | cr_contactid | Restrict |
| Session | Session Attendance | cr_sessionid | Parental (cascade) |

---

## Phase 2: UI Dependencies

Install the following into the existing project. Do NOT re-scaffold or reinitialize the Vite project.

```bash
# Tailwind CSS v4
npm install tailwindcss @tailwindcss/vite

# shadcn/ui prerequisites
npm install class-variance-authority clsx tailwind-merge lucide-react
npx shadcn@latest init

# Framer Motion (selective use only — see rules below)
npm install framer-motion

# React Router
npm install react-router-dom
```

### Tailwind v4 setup
- Add the `@tailwindcss/vite` plugin to `vite.config.ts`
- Create the Tailwind config with a clean, modern color palette based on Zinc/Slate neutrals
- Set up CSS variables for the shadcn/ui theme tokens (light AND dark variants)

### shadcn/ui setup
- Initialize with the **"new-york"** style (cleaner, more professional than "default")
- Use the **"zinc"** base color (neutral, modern)
- Install these shadcn/ui components: `button`, `card`, `badge`, `dialog`, `dropdown-menu`, `input`, `label`, `select`, `table`, `tabs`, `toast`, `separator`, `avatar`, `skeleton`, `tooltip`, `sheet`, `command`, `popover`, `calendar`

### Framer Motion usage rules — STRICT
- **ONLY** use Framer Motion for:
  - Page transitions (fade + slide up)
  - Card hover states (subtle scale)
  - Registration/check-in confirmation (checkmark scale-in animation)
  - Skeleton → content loading transitions
  - Sidebar collapse/expand width transition
  - Card list stagger on initial load (50ms per child)
- Do **NOT** use Framer Motion for:
  - Every button click or interaction
  - Scroll-triggered animations
  - Decorative/unnecessary motion
  - Anything that delays user interaction
- All animations must be under **300ms** duration. Easing: `ease-out`.

---

## Phase 3: App Architecture

### Project Structure

```
src/
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx              # Collapsible sidebar nav
│   │   ├── TopBar.tsx               # Top bar with search + user avatar + theme toggle
│   │   ├── Breadcrumbs.tsx          # Breadcrumb navigation
│   │   ├── ThemeToggle.tsx          # Sun/Moon toggle button for light/dark mode
│   │   └── AppLayout.tsx            # Main layout wrapper
│   ├── events/
│   │   ├── EventCard.tsx            # Event card for grid display
│   │   ├── EventFilters.tsx         # Category, date range, search filters
│   │   ├── EventForm.tsx            # Create/edit event form
│   │   └── RegistrationButton.tsx   # Register/check-in button with logic
│   ├── sessions/
│   │   ├── SessionCard.tsx          # Session card
│   │   ├── SessionTimeline.tsx      # Timeline view of sessions
│   │   └── AttendanceButton.tsx     # Session attendance button
│   ├── venues/
│   │   ├── VenueCard.tsx            # Venue card
│   │   └── RoomList.tsx             # Room list within venue
│   ├── contacts/
│   │   ├── ContactCard.tsx          # Contact card
│   │   └── ContactHistory.tsx       # Registration + attendance history
│   └── shared/
│       ├── EmptyState.tsx           # Reusable empty state with icon + CTA
│       ├── PageTransition.tsx       # Framer Motion page transition wrapper
│       ├── StatsCard.tsx            # Dashboard stat card
│       └── CategoryBadge.tsx        # Color-coded category badge
├── hooks/
│   ├── useEvents.ts
│   ├── useSessions.ts
│   ├── useRegistrations.ts
│   ├── useSessionAttendance.ts
│   ├── useVenues.ts
│   ├── useRooms.ts
│   ├── useContacts.ts
│   └── useTheme.ts                  # Theme toggle hook (localStorage + system preference)
├── pages/
│   ├── Dashboard.tsx
│   ├── EventsList.tsx
│   ├── EventDetail.tsx
│   ├── SessionDetail.tsx
│   ├── VenuesList.tsx
│   ├── VenueDetail.tsx
│   ├── ContactsList.tsx
│   └── ContactDetail.tsx
├── lib/
│   └── utils.ts                     # cn() helper, date formatters, etc.
├── App.tsx                           # Router setup
└── main.tsx                          # Entry point (existing)
```

### Routing (React Router v6)

| Path | Page Component | Description |
|---|---|---|
| `/` | `Dashboard` | Overview: upcoming events, recent registrations, quick stats cards |
| `/events` | `EventsList` | All events with filtering (category, date range) and search |
| `/events/:id` | `EventDetail` | Full event info, session list, registration action, attendee count |
| `/events/:id/sessions/:sessionId` | `SessionDetail` | Session info, speaker card, attendees, register/check-in |
| `/venues` | `VenuesList` | All venues with room count and event count |
| `/venues/:id` | `VenueDetail` | Venue info, room list, events hosted at this venue |
| `/contacts` | `ContactsList` | Browsable contact directory, searchable |
| `/contacts/:id` | `ContactDetail` | Contact info, their event registrations, session attendance history |

### Layout Design

- **Sidebar** (left, collapsible):
  - Width: 260px expanded, 64px collapsed
  - Background: slate-900 (#0f172a) — **same in both light and dark mode**
  - Text: slate-300 (zinc-400 when inactive)
  - Active item: white text with accent-colored left border (3px)
  - Navigation items: Dashboard (LayoutDashboard icon), Events (Calendar icon), Venues (MapPin icon), Contacts (Users icon)
  - Collapse button at bottom of sidebar
  - Smooth width transition on collapse/expand (Framer Motion, 200ms)

- **Top bar** (fixed top, right of sidebar):
  - Background: white (light) / zinc-900 (dark), bottom border zinc-200 (light) / zinc-800 (dark)
  - Left: Breadcrumbs
  - Right: Search trigger button (Cmd+K shortcut hint), theme toggle (Sun/Moon), user avatar dropdown
  - Height: 56px

- **Content area:**
  - Background: zinc-50 (#fafafa) in light mode, zinc-950 (#09090b) in dark mode
  - Padding: 24px (desktop), 16px (mobile)
  - Max content width: 1280px, centered

- **Responsive behavior:**
  - < 768px: sidebar collapses to hidden, hamburger menu in top bar
  - 768px–1024px: sidebar collapsed (icons only)
  - > 1024px: sidebar expanded

### Theme (Light / Dark Mode)

- **Toggle:** Sun/Moon icon button in the top bar (use `Sun` and `Moon` from lucide-react)
- **Implementation:** shadcn/ui CSS variable-based theming. Toggle adds/removes `class="dark"` on the `<html>` element. Tailwind's `dark:` variant handles all component styles.
- **Persistence:** Store preference in `localStorage` key `"theme"` with values `"light"`, `"dark"`, or `"system"`.
- **Default:** On first visit, default to system preference via `window.matchMedia("(prefers-color-scheme: dark)")`. Listen for system changes when set to `"system"`.
- **`useTheme()` hook:** Exposes `{ theme, setTheme, resolvedTheme }` where `theme` is the stored preference and `resolvedTheme` is the actual applied mode.
- **Sidebar:** Stays slate-900 in both modes — it's already dark, no change needed.
- **Content area:** zinc-50 (light) → zinc-950 (dark)
- **Cards:** white with border-zinc-200 (light) → zinc-900 with border-zinc-800 (dark)
- **Text:** zinc-900 (light) → zinc-50 (dark). Secondary text: zinc-500 (light) → zinc-400 (dark).
- **Inputs/forms:** white bg with border-zinc-300 (light) → zinc-900 bg with border-zinc-700 (dark)
- All shadcn/ui components already support dark mode via CSS variables — do NOT write custom dark: overrides for shadcn components. Only add `dark:` classes for custom components and layout elements.

### Design Tokens & Visual Language

- **Accent color:** `blue-600` (#2563eb) for primary CTAs, active states, links. Use consistently in both modes.
- **Destructive color:** `red-600` for cancel, delete actions
- **Success color:** `emerald-600` for check-in confirmations, badges
- **Warning color:** `amber-500` for "almost full" indicators
- **Typography:** System font stack (`-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`) or Inter if loaded. Headings: `font-semibold`. Body: `font-normal`. Sizes: page title (h1) = `text-2xl`, section heading (h2) = `text-xl`, card title (h3) = `text-lg`.
- **Spacing:** Use Tailwind spacing scale consistently. Content padding: `p-6`. Card gap: `gap-4`. Section gap: `gap-6`.
- **Border radius:** `rounded-lg` on cards. `rounded-md` on buttons and inputs.
- **Shadows:** Cards: `shadow-sm` default in light mode, `shadow-none` with border-zinc-800 in dark mode. Hover: `shadow-md` in light mode, `border-zinc-700` in dark mode. Transition: 200ms.
- **Category badge colors (consistent across app, same in both modes):**
  - Conference → blue
  - Workshop → violet
  - Webinar → cyan
  - Hackathon → orange
  - Meetup → green
  - Social → pink
  - Training → amber

### Data Layer

- Use the generated TypeScript services from `./generated/services/` to interact with Dataverse
- Create one custom React hook per entity: `useEvents()`, `useSessions()`, `useRegistrations()`, `useVenues()`, `useRooms()`, `useContacts()`, `useSessionAttendance()`
- Each hook should expose: `{ data, isLoading, error, create, update, remove, refetch }`
- For single-record views, support: `useEvents(id)` → returns single event
- Implement **optimistic UI updates** for:
  - Registration creation (immediately show "Registered" state, revert on error)
  - Check-in (immediately show timestamp, revert on error)
- Enforce all business rules in the hooks:
  - Block registration if event is full: active registration count >= `cr_maxattendees`
  - Block session attendance if session is full
  - Require active event registration before allowing session attendance
  - Validate cr_enddate >= cr_startdate before submitting event forms
  - Validate cr_endtime > cr_starttime before submitting session forms

### Key UI Interactions

1. **Dashboard:**
   - 4 stat cards: Total Events (active), Upcoming Events (next 30 days), Total Registrations, Total Contacts
   - "Upcoming Events" list (next 5 events, sorted by start date)
   - "Recent Registrations" list (last 10, showing contact name + event name + date)

2. **Event card** → click navigates to `/events/:id` with page transition
   - Shows: name, date range, category badge, venue name, attendee count / max (progress bar if max is set), image thumbnail if cr_imageurl exists

3. **Register for Event** → button on event detail page
   - If full: button disabled, tooltip "This event has reached maximum capacity"
   - If already registered: button shows "Registered ✓" in green, with option to cancel
   - On success: toast "You've been registered for [Event Name]" + checkmark animation

4. **Register for Session** → button on session card or session detail
   - Same full/blocked logic as event registration
   - If contact is NOT registered for the parent event: show dialog "You need to register for [Event Name] first" with a "Register for Event" CTA button
   - On success: toast "You've been added to [Session Title]"

5. **Check-in** → button that sets `cr_checkedinon` to `new Date().toISOString()` and updates statuscode
   - Show confirmation toast with timestamp

6. **Global search (Cmd+K)** → opens shadcn Command palette
   - Search across: events (by name), sessions (by title), contacts (by name/email), venues (by name)
   - Group results by entity type
   - Select result → navigate to detail page

7. **Event filtering** → filter bar on EventsList page
   - Category: dropdown (multi-select) using shadcn Select
   - Date range: calendar range picker using shadcn Calendar + Popover
   - Search: text input with debounce (300ms)
   - Filters update URL search params so filtered views are shareable/bookmarkable

8. **Empty states** → every list page
   - Events: "No events yet — create your first event" with Calendar icon
   - Sessions: "No sessions for this event" with Clock icon
   - Registrations: "No registrations yet" with UserPlus icon
   - Use the shared `EmptyState` component consistently

---

## Phase 4: Build & Deploy

After building all components and pages:

```bash
npm run build
pac code push --solutionName EventManagement
```

Verify the app loads in Power Apps and all Dataverse connector calls work.

---

## Hard Constraints — Do NOT Violate

1. Do NOT use Chakra UI, MUI, Ant Design, or any component library besides shadcn/ui.
2. Do NOT use CSS-in-JS (styled-components, Emotion). Use Tailwind utility classes only.
3. Support light + dark mode using shadcn/ui CSS variables and Tailwind's `dark:` variant. Persist preference in `localStorage`. Default to system preference. Do NOT use a separate CSS-in-JS theme provider.
4. Do NOT create custom choice columns for status tracking. Use native statecode/statuscode.
5. Do NOT create native N:N relationships. All M:N = custom intersection tables.
6. Do NOT add waitlist functionality. Block registration when capacity is reached.
7. Do NOT re-scaffold the Vite project. Build on the existing template.
8. All dates/times displayed in the user's local timezone.
9. TypeScript strict mode. No `any` types anywhere.
10. All components must be accessible (keyboard navigation, ARIA labels). shadcn/ui + Radix handles most of this — do not break it.
