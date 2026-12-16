# Jovix Frontend Shared Design System & Integration Guide

**Owner:** Junaid Akhtar (Frontend Lead)  
**Collaborator:** Dharitrii (Trainer & Customer Dashboards)

All dashboards in the Jovix Gym Management System share one consistent theme, layout shell, Axios client, and reusable UI primitives. Do not create a second design system or duplicate components.

---

## 1. Mandatory Theme Tokens (`tailwind.config.js`)

| Token | Hex | Tailwind / Usage |
| :--- | :--- | :--- |
| Primary Navy | `#14263D` | `bg-[#14263D]` / `navy` — sidebar, modal headers, headings |
| Action Blue | `#2563EB` | `bg-[#2563EB]` / `brand-blue` — primary CTAs, active nav, links |
| Fitness Teal | `#0F766E` | `bg-[#0F766E]` / `brand-teal` — fitness/tenant accents |
| Background | `#F8FAFC` | `bg-[#F8FAFC]` / `app-bg` — page canvas |
| Cards | `#FFFFFF` | `bg-white` — `12px` radius (`rounded-card`) |
| Borders | `#E2E8F0` | `border-[#E2E8F0]` / `app-border` |
| Success / Warning / Danger | `#15803D` / `#D97706` / `#B91C1C` | Status badges & alerts only |

---

## 2. Shared UI Primitives (`src/components/ui/index.js`)

Import directly from `../components/ui`:

```jsx
import {
  Button,
  Input,
  Select,
  Textarea,
  Card,
  KpiCard,
  Badge,
  Modal,
  Table,
  LoadingState,
  EmptyState,
  ErrorState,
} from '../components/ui';
```

### Toast Notifications
```jsx
import { useToast } from '../context/ToastContext';

const toast = useToast();
toast.success('Workout plan saved.');
toast.error('Invalid or expired QR token.');
```

---

## 3. Shared Axios Client & Auth (`src/api/client.js`, `src/context/AuthContext.jsx`)

- Always import `apiClient` from `../api/client` or add typed calls inside `src/api/endpoints.js`.
- `apiClient` automatically attaches `Authorization: Bearer <access_token>` and rotates refresh tokens on `401` via `POST /api/v1/auth/refresh`.
- Errors are normalized (`{ status, isNetworkError, message }`) for `401`, `403`, `404`, `422`, and `500`.
- **Multi-Tenancy Rule:** Never send or trust a client-selected `gym_id` for authorization. Use `currentUser` and `activeGym` from `useAuth()`.

---

## 4. Integrating Trainer & Customer Dashboards (For Dharitrii)

When building the Trainer and Customer dashboards on `feature/frontend-trainer` and `feature/frontend-customer`:
1. Wrap your routes inside `<ProtectedRoute allowedRoles={['TRAINER']}>` or `<ProtectedRoute allowedRoles={['CUSTOMER']}>` using `<AppLayout />`.
2. Add your role navigation items to `navItemsByRole` in `src/components/Sidebar.jsx` and map the default routes in `getDefaultRouteForRole` in `src/routes/ProtectedRoute.jsx`.
3. Reuse `Card`, `KpiCard`, `Table`, `Modal`, `Badge`, `Button`, and `Input` from `src/components/ui`.
