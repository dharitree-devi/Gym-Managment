import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TOKEN_STORAGE_KEYS } from '../api/client';
import {
  attendanceApi,
  authApi,
  gymsApi,
  membersApi,
  membershipPlansApi,
  notificationsApi,
  paymentsApi,
  trainerAssignmentsApi,
  trainersApi,
} from '../api/endpoints';
import {
  DEMO_ACCOUNTS,
  INITIAL_ATTENDANCE,
  INITIAL_AUDIT_LOGS,
  INITIAL_GYMS,
  INITIAL_GYM_OWNERS,
  INITIAL_MEMBERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_PLANS,
  INITIAL_TRAINERS,
} from '../api/demoStore';

const AuthContext = createContext(null);
const DEMO_STORAGE_KEY = 'jovix_demo_workspace_v1';

function loadPersistedDemoState() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function validateLogoFile(file) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!file) return 'Please select an image file.';
  if (!allowed.includes(file.type)) {
    return `Invalid file type (${file.type || 'unknown'}). Allowed: PNG, JPG, WebP.`;
  }
  const maxBytes = 2 * 1024 * 1024;
  if (file.size > maxBytes) {
    return `File exceeds 2MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`;
  }
  return null;
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const cached = localStorage.getItem(TOKEN_STORAGE_KEYS.USER);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [apiMode, setApiMode] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEYS.MODE) || 'demo'
  );
  const [isInitializing, setIsInitializing] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Multi-tenant platform state (persisted in localStorage for demo mode across reloads)
  const [persistedDemo] = useState(() => loadPersistedDemoState());
  const [gyms, setGyms] = useState(() => persistedDemo?.gyms || INITIAL_GYMS);
  const [gymOwners, setGymOwners] = useState(() => persistedDemo?.gymOwners || INITIAL_GYM_OWNERS);
  const [demoAccounts, setDemoAccounts] = useState(
    () => persistedDemo?.demoAccounts || DEMO_ACCOUNTS
  );
  const [members, setMembers] = useState(() => persistedDemo?.members || INITIAL_MEMBERS);
  const [trainers, setTrainers] = useState(() => persistedDemo?.trainers || INITIAL_TRAINERS);
  const [plans, setPlans] = useState(() => persistedDemo?.plans || INITIAL_PLANS);
  const [payments, setPayments] = useState(() => persistedDemo?.payments || INITIAL_PAYMENTS);
  const [attendance, setAttendance] = useState(() => persistedDemo?.attendance || INITIAL_ATTENDANCE);
  const [notifications, setNotifications] = useState(
    () => persistedDemo?.notifications || INITIAL_NOTIFICATIONS
  );
  const [auditLogs, setAuditLogs] = useState(() => persistedDemo?.auditLogs || INITIAL_AUDIT_LOGS);

  useEffect(() => {
    try {
      localStorage.setItem(
        DEMO_STORAGE_KEY,
        JSON.stringify({
          gyms,
          gymOwners,
          demoAccounts,
          members,
          trainers,
          plans,
          payments,
          attendance,
          notifications,
          auditLogs,
        })
      );
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [
    gyms,
    gymOwners,
    demoAccounts,
    members,
    trainers,
    plans,
    payments,
    attendance,
    notifications,
    auditLogs,
  ]);

  const appendAuditLog = useCallback(
    (action, entityType, details, gymOverride = null) => {
      const targetGymId = gymOverride?.id ?? currentUser?.gym_id ?? null;
      const targetGym = gyms.find((g) => g.id === targetGymId);
      setAuditLogs((prev) => [
        {
          id: `LOG-${Date.now().toString().slice(-4)}`,
          gym_id: targetGymId,
          gym_name: gymOverride?.name || targetGym?.name || 'Platform Global',
          actor_email: currentUser?.email || 'system@jovixgym.com',
          actor_role: currentUser?.role || 'SYSTEM',
          action,
          entity_type: entityType,
          status: 'SUCCESS',
          created_at: new Date().toISOString(),
          details,
        },
        ...prev,
      ]);
    },
    [currentUser, gyms]
  );

  // Sync live backend data when authenticated in live mode
  const syncLiveTenantData = useCallback(async (user) => {
    if (!user) return;
    try {
      if (user.role !== 'SUPER_ADMIN') {
        const gymRes = await gymsApi.getMyGym();
        setGyms((prev) => {
          const exists = prev.some((g) => g.id === gymRes.data.id);
          return exists
            ? prev.map((g) => (g.id === gymRes.data.id ? { ...g, ...gymRes.data } : g))
            : [gymRes.data, ...prev];
        });
      }
      if (user.role === 'GYM_ADMIN') {
        const [mRes, tRes, pRes, payRes, attRes, notifRes] = await Promise.allSettled([
          membersApi.list(),
          trainersApi.list(),
          membershipPlansApi.list(),
          paymentsApi.list(),
          attendanceApi.list(),
          notificationsApi.list(),
        ]);
        if (mRes.status === 'fulfilled' && Array.isArray(mRes.value.data)) {
          setMembers((prev) => [
            ...prev.filter((m) => m.gym_id !== user.gym_id),
            ...mRes.value.data,
          ]);
        }
        if (tRes.status === 'fulfilled' && Array.isArray(tRes.value.data)) {
          setTrainers((prev) => [
            ...prev.filter((t) => t.gym_id !== user.gym_id),
            ...tRes.value.data,
          ]);
        }
        if (pRes.status === 'fulfilled' && Array.isArray(pRes.value.data)) {
          setPlans((prev) => [
            ...prev.filter((p) => p.gym_id !== user.gym_id),
            ...pRes.value.data,
          ]);
        }
        if (payRes.status === 'fulfilled' && Array.isArray(payRes.value.data)) {
          setPayments((prev) => [
            ...prev.filter((p) => p.gym_id !== user.gym_id),
            ...payRes.value.data,
          ]);
        }
        if (attRes.status === 'fulfilled' && Array.isArray(attRes.value.data)) {
          setAttendance((prev) => [
            ...prev.filter((a) => a.gym_id !== user.gym_id),
            ...attRes.value.data,
          ]);
        }
        if (notifRes.status === 'fulfilled' && Array.isArray(notifRes.value.data)) {
          setNotifications((prev) => [
            ...prev.filter((n) => n.gym_id !== user.gym_id),
            ...notifRes.value.data,
          ]);
        }
      } else if (user.role === 'CUSTOMER') {
        const notifRes = await notificationsApi.list();
        if (Array.isArray(notifRes.data)) {
          setNotifications((prev) => [
            ...prev.filter((n) => !(n.gym_id === user.gym_id && n.user_id === user.id)),
            ...notifRes.data,
          ]);
        }
      }
    } catch {
      // Non-fatal: partial sync keeps UI usable
    }
  }, []);

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem(TOKEN_STORAGE_KEYS.ACCESS);
      const mode = localStorage.getItem(TOKEN_STORAGE_KEYS.MODE);
      if (token && mode === 'live') {
        try {
          const meRes = await authApi.me();
          setCurrentUser(meRes.data);
          setApiMode('live');
          localStorage.setItem(TOKEN_STORAGE_KEYS.USER, JSON.stringify(meRes.data));
          await syncLiveTenantData(meRes.data);
        } catch {
          localStorage.removeItem(TOKEN_STORAGE_KEYS.ACCESS);
          localStorage.removeItem(TOKEN_STORAGE_KEYS.REFRESH);
          localStorage.removeItem(TOKEN_STORAGE_KEYS.USER);
          setCurrentUser(null);
        }
      }
      setIsInitializing(false);
    };

    restoreSession();

    const onExpired = () => {
      setCurrentUser(null);
      localStorage.removeItem(TOKEN_STORAGE_KEYS.USER);
    };
    window.addEventListener('jovix:session-expired', onExpired);
    return () => window.removeEventListener('jovix:session-expired', onExpired);
  }, [syncLiveTenantData]);

  const login = useCallback(
    async (email, password) => {
      const normalizedEmail = email.trim().toLowerCase();

      // 1. Try real FastAPI backend first
      try {
        const res = await authApi.login(normalizedEmail, password);
        const { access_token, refresh_token } = res.data;
        localStorage.setItem(TOKEN_STORAGE_KEYS.ACCESS, access_token);
        localStorage.setItem(TOKEN_STORAGE_KEYS.REFRESH, refresh_token);
        localStorage.setItem(TOKEN_STORAGE_KEYS.MODE, 'live');
        setApiMode('live');

        const meRes = await authApi.me();
        setCurrentUser(meRes.data);
        localStorage.setItem(TOKEN_STORAGE_KEYS.USER, JSON.stringify(meRes.data));
        await syncLiveTenantData(meRes.data);
        return { user: meRes.data, mode: 'live' };
      } catch (err) {
        // If backend returned a real 401/403/422, surface that exact auth error!
        if (!err.isNetworkError) {
          throw err;
        }
      }

      // 2. Backend unreachable -> check Demo Accounts (including newly created tenants/owners)
      const demoUser = demoAccounts.find(
        (acc) => acc.email.toLowerCase() === normalizedEmail && acc.password === password
      );
      if (!demoUser) {
        throw new Error(
          'Backend is offline and credentials do not match any saved or demo account.'
        );
      }
      if (!demoUser.is_active) {
        throw new Error('This account has been suspended by the administrator.');
      }
      if (demoUser.gym_id) {
        const userGym = gyms.find((g) => g.id === demoUser.gym_id);
        if (userGym && !userGym.is_active) {
          throw new Error(`Tenant "${userGym.name}" is currently suspended.`);
        }
      }

      const { password: _pwd, ...safeUser } = demoUser;
      localStorage.setItem(TOKEN_STORAGE_KEYS.MODE, 'demo');
      localStorage.setItem(TOKEN_STORAGE_KEYS.USER, JSON.stringify(safeUser));
      setApiMode('demo');
      setCurrentUser(safeUser);
      return { user: safeUser, mode: 'demo' };
    },
    [syncLiveTenantData, demoAccounts, gyms]
  );

  const logout = useCallback(async () => {
    const refresh = localStorage.getItem(TOKEN_STORAGE_KEYS.REFRESH);
    if (apiMode === 'live' && refresh) {
      try {
        await authApi.logout(refresh);
      } catch {
        // Proceed with local cleanup regardless
      }
    }
    localStorage.removeItem(TOKEN_STORAGE_KEYS.ACCESS);
    localStorage.removeItem(TOKEN_STORAGE_KEYS.REFRESH);
    localStorage.removeItem(TOKEN_STORAGE_KEYS.USER);
    setCurrentUser(null);
    setSearchQuery('');
  }, [apiMode]);

  // Tenant resolution: NEVER trust arbitrary gym_id from client input for GYM_ADMIN/TRAINER/CUSTOMER.
  const activeGym = useMemo(() => {
    if (!currentUser || currentUser.role === 'SUPER_ADMIN') return null;
    return gyms.find((g) => g.id === currentUser.gym_id) || gyms[0] || null;
  }, [currentUser, gyms]);

  // Tenant-isolated views (derived from currentUser.gym_id)
  const tenantMembers = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'SUPER_ADMIN') return members;
    return members.filter((m) => m.gym_id === currentUser.gym_id);
  }, [currentUser, members]);

  const tenantTrainers = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'SUPER_ADMIN') return trainers;
    return trainers.filter((t) => t.gym_id === currentUser.gym_id);
  }, [currentUser, trainers]);

  const tenantPlans = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'SUPER_ADMIN') return plans;
    return plans.filter((p) => p.gym_id === currentUser.gym_id);
  }, [currentUser, plans]);

  const tenantPayments = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'SUPER_ADMIN') return payments;
    return payments.filter((p) => p.gym_id === currentUser.gym_id);
  }, [currentUser, payments]);

  const tenantAttendance = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'SUPER_ADMIN') return attendance;
    return attendance.filter((a) => a.gym_id === currentUser.gym_id);
  }, [currentUser, attendance]);

  const tenantNotifications = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'SUPER_ADMIN') return notifications;
    if (currentUser.role === 'CUSTOMER') {
      return notifications.filter(
        (n) => n.gym_id === currentUser.gym_id && n.user_id === currentUser.id
      );
    }
    return notifications.filter((n) => n.gym_id === currentUser.gym_id);
  }, [currentUser, notifications]);

  // Actions
  const createGymWithOwner = useCallback(
    async ({ name, address, contact_email, contact_phone, owner_name, owner_email, owner_password, logoFile }) => {
      let logoUrl = null;
      let logoStorageKey = null;
      if (logoFile) {
        logoUrl = await fileToDataUrl(logoFile);
        logoStorageKey = `gym_logos/pending/${logoFile.name}`;
      }

      if (apiMode === 'live') {
        const gymRes = await gymsApi.create({
          name,
          address: address || null,
          contact_email: contact_email || owner_email,
          contact_phone: contact_phone || null,
          is_active: true,
        });
        const createdGym = gymRes.data;
        if (owner_email && owner_password) {
          await gymsApi.createOwnerAdmin(createdGym.id, {
            email: owner_email,
            full_name: owner_name || `${name} Owner`,
            phone: contact_phone || null,
            role: 'GYM_ADMIN',
            password: owner_password,
          });
        }
        const merged = { ...createdGym, owner_name, logo_url: logoUrl || createdGym.logo_url };
        setGyms((prev) => [merged, ...prev]);
        appendAuditLog('CREATE_GYM', 'GYM', `Created gym ${name} with owner ${owner_email}`, merged);
        return merged;
      }

      const newGymId = Math.max(0, ...gyms.map((g) => g.id)) + 1;
      const normalizedOwnerEmail = owner_email.trim().toLowerCase();
      if (demoAccounts.some((a) => a.email.toLowerCase() === normalizedOwnerEmail)) {
        throw new Error('An account with this owner email already exists.');
      }

      const newGym = {
        id: newGymId,
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        address: address || 'Bhubaneswar, Odisha',
        contact_email: contact_email || normalizedOwnerEmail,
        contact_phone: contact_phone || '+91 98000 00000',
        owner_name: owner_name || 'Gym Owner',
        timezone: 'Asia/Kolkata',
        attendance_grace_minutes: 15,
        is_active: true,
        logo_url: logoUrl,
        logo_storage_key: logoStorageKey,
        created_at: new Date().toISOString(),
      };
      const newOwnerId = Math.max(10, ...gymOwners.map((o) => o.id), ...demoAccounts.map((a) => a.id)) + 1;
      const newOwnerRecord = {
        id: newOwnerId,
        gym_id: newGym.id,
        full_name: newGym.owner_name,
        email: normalizedOwnerEmail,
        phone: newGym.contact_phone,
        role: 'GYM_ADMIN',
        is_active: true,
        created_at: new Date().toISOString(),
      };

      setGyms((prev) => [newGym, ...prev]);
      setGymOwners((prev) => [newOwnerRecord, ...prev]);
      setDemoAccounts((prev) => [
        ...prev,
        {
          ...newOwnerRecord,
          password: owner_password || 'GymAdmin123!',
        },
      ]);
      // Seed starter plans for the newly onboarded gym so its Gym Admin dashboard is ready immediately
      setPlans((prev) => [
        ...prev,
        {
          id: Math.max(0, ...prev.map((p) => p.id)) + 1,
          gym_id: newGym.id,
          name: 'Monthly Starter',
          price: 1499,
          duration_days: 30,
          is_active: true,
          popular: false,
          features: ['Gym Floor Access', 'QR Check-in Access'],
        },
        {
          id: Math.max(0, ...prev.map((p) => p.id)) + 2,
          gym_id: newGym.id,
          name: 'Quarterly Pro',
          price: 3999,
          duration_days: 90,
          is_active: true,
          popular: true,
          features: ['Full Gym Access', 'Group Sessions', 'Diet Guidance'],
        },
      ]);
      appendAuditLog('CREATE_GYM', 'GYM', `Created gym ${name} with owner ${normalizedOwnerEmail}`, newGym);
      return newGym;
    },
    [apiMode, gyms, gymOwners, demoAccounts, appendAuditLog]
  );

  const provisionGymOwner = useCallback(
    async ({ gym_id, full_name, email, phone, password }) => {
      const targetGym = gyms.find((g) => g.id === Number(gym_id));
      if (!targetGym) throw new Error('Selected gym not found.');

      if (apiMode === 'live') {
        const res = await gymsApi.createOwnerAdmin(targetGym.id, {
          email,
          full_name,
          phone: phone || null,
          role: 'GYM_ADMIN',
          password,
        });
        const createdOwner = {
          id: res.data.id,
          gym_id: targetGym.id,
          full_name,
          email,
          phone: phone || '—',
          role: 'GYM_ADMIN',
          is_active: true,
          created_at: new Date().toISOString(),
        };
        setGymOwners((prev) => [createdOwner, ...prev]);
        appendAuditLog('CREATE_GYM_OWNER', 'USER', `Provisioned GYM_ADMIN ${email} for ${targetGym.name}`, targetGym);
        return createdOwner;
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (
        gymOwners.some((o) => o.email.toLowerCase() === normalizedEmail) ||
        demoAccounts.some((a) => a.email.toLowerCase() === normalizedEmail)
      ) {
        throw new Error('An owner account with this email already exists.');
      }

      const createdOwner = {
        id: Math.max(10, ...gymOwners.map((o) => o.id), ...demoAccounts.map((a) => a.id)) + 1,
        gym_id: targetGym.id,
        full_name: full_name.trim(),
        email: normalizedEmail,
        phone: phone?.trim() || '+91 98000 00000',
        role: 'GYM_ADMIN',
        is_active: true,
        created_at: new Date().toISOString(),
      };
      setGymOwners((prev) => [createdOwner, ...prev]);
      setDemoAccounts((prev) => [
        ...prev,
        {
          ...createdOwner,
          password: password || 'GymAdmin123!',
        },
      ]);
      appendAuditLog('CREATE_GYM_OWNER', 'USER', `Provisioned GYM_ADMIN ${createdOwner.email} for ${targetGym.name}`, targetGym);
      return createdOwner;
    },
    [apiMode, gyms, gymOwners, demoAccounts, appendAuditLog]
  );

  const toggleOwnerStatus = useCallback(
    (ownerId) => {
      const target = gymOwners.find((o) => o.id === ownerId);
      if (!target) return;
      const next = !target.is_active;
      setGymOwners((prev) =>
        prev.map((o) => (o.id === ownerId ? { ...o, is_active: next } : o))
      );
      setDemoAccounts((prev) =>
        prev.map((a) => (a.email.toLowerCase() === target.email.toLowerCase() ? { ...a, is_active: next } : a))
      );
      appendAuditLog(
        next ? 'ACTIVATE_OWNER' : 'SUSPEND_OWNER',
        'USER',
        `${next ? 'Activated' : 'Suspended'} owner ${target.email}`
      );
    },
    [gymOwners, appendAuditLog]
  );

  const updateGym = useCallback(
    async (gymId, updates) => {
      if (apiMode === 'live' && currentUser?.role !== 'SUPER_ADMIN') {
        const res = await gymsApi.updateMyGym(updates);
        setGyms((prev) => prev.map((g) => (g.id === res.data.id ? { ...g, ...res.data } : g)));
        appendAuditLog('UPDATE_GYM', 'GYM', `Updated gym profile for ${res.data.name}`);
        return res.data;
      }
      setGyms((prev) => prev.map((g) => (g.id === gymId ? { ...g, ...updates } : g)));
      const target = gyms.find((g) => g.id === gymId);
      appendAuditLog('UPDATE_GYM', 'GYM', `Updated gym ${target?.name || gymId}`, target);
      return { ...target, ...updates };
    },
    [apiMode, currentUser, gyms, appendAuditLog]
  );

  const uploadGymLogo = useCallback(
    async (gymId, file) => {
      const validationError = validateLogoFile(file);
      if (validationError) throw new Error(validationError);

      if (apiMode === 'live' && currentUser?.role !== 'SUPER_ADMIN') {
        const res = await gymsApi.uploadMyLogo(file);
        setGyms((prev) => prev.map((g) => (g.id === res.data.id ? { ...g, ...res.data } : g)));
        appendAuditLog('UPLOAD_LOGO', 'GYM', 'Uploaded new gym logo to storage adapter');
        return res.data;
      }

      const dataUrl = await fileToDataUrl(file);
      const storageKey = `gym_logos/${gymId}/${Date.now()}-${file.name}`;
      setGyms((prev) =>
        prev.map((g) =>
          g.id === gymId ? { ...g, logo_url: dataUrl, logo_storage_key: storageKey } : g
        )
      );
      const target = gyms.find((g) => g.id === gymId);
      appendAuditLog('UPLOAD_LOGO', 'GYM', `Updated logo for ${target?.name || gymId}`, target);
      return { logo_url: dataUrl, logo_storage_key: storageKey };
    },
    [apiMode, currentUser, gyms, appendAuditLog]
  );

  const addMember = useCallback(
    async (payload) => {
      const gymId = currentUser?.gym_id || 1;
      if (apiMode === 'live' && payload.user_id) {
        const res = await membersApi.create({
          user_id: Number(payload.user_id),
          membership_plan: payload.membership_plan,
          membership_start: new Date(payload.membership_start).toISOString(),
          membership_end: payload.membership_end
            ? new Date(payload.membership_end).toISOString()
            : null,
          is_active: true,
        });
        const created = { ...payload, ...res.data };
        setMembers((prev) => [created, ...prev]);
        appendAuditLog('ADD_MEMBER', 'MEMBER', `Added member ${created.full_name || created.id}`);
        return created;
      }

      const newMember = {
        id: Math.max(0, ...members.map((m) => m.id)) + 1,
        gym_id: gymId,
        user_id: payload.user_id || Math.floor(100 + Math.random() * 900),
        member_code: `MEM-${String(members.length + 1).padStart(3, '0')}`,
        is_active: true,
        ...payload,
      };
      setMembers((prev) => [newMember, ...prev]);
      appendAuditLog('ADD_MEMBER', 'MEMBER', `Added member ${newMember.full_name}`);
      return newMember;
    },
    [apiMode, currentUser, members, appendAuditLog]
  );

  const updateMember = useCallback(
    async (memberId, updates) => {
      if (apiMode === 'live') {
        const apiUpdates = {};
        if (updates.membership_plan !== undefined) apiUpdates.membership_plan = updates.membership_plan;
        if (updates.membership_start !== undefined) {
          apiUpdates.membership_start = new Date(updates.membership_start).toISOString();
        }
        if (updates.membership_end !== undefined) {
          apiUpdates.membership_end = updates.membership_end
            ? new Date(updates.membership_end).toISOString()
            : null;
        }
        if (updates.is_active !== undefined) apiUpdates.is_active = updates.is_active;
        if (Object.keys(apiUpdates).length > 0) {
          await membersApi.update(memberId, apiUpdates);
        }
      }
      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId && (currentUser?.role === 'SUPER_ADMIN' || m.gym_id === currentUser?.gym_id)
            ? { ...m, ...updates }
            : m
        )
      );
      appendAuditLog('UPDATE_MEMBER', 'MEMBER', `Updated member #${memberId}`);
    },
    [apiMode, currentUser, appendAuditLog]
  );

  const addTrainer = useCallback(
    async (payload) => {
      const gymId = currentUser?.gym_id || 1;
      if (apiMode === 'live' && payload.user_id) {
        const res = await trainersApi.create({
          user_id: Number(payload.user_id),
          specialization: payload.specialization || null,
          experience_years:
            payload.experience_years !== undefined ? Number(payload.experience_years) : null,
          is_active: true,
        });
        const created = { ...payload, ...res.data };
        setTrainers((prev) => [created, ...prev]);
        appendAuditLog('ADD_TRAINER', 'TRAINER', `Onboarded trainer ${created.full_name || created.id}`);
        return created;
      }

      const newTrainer = {
        id: Math.max(100, ...trainers.map((t) => t.id)) + 1,
        gym_id: gymId,
        user_id: payload.user_id || Math.floor(200 + Math.random() * 900),
        is_active: true,
        created_at: new Date().toISOString(),
        ...payload,
      };
      setTrainers((prev) => [newTrainer, ...prev]);
      appendAuditLog('ADD_TRAINER', 'TRAINER', `Onboarded trainer ${newTrainer.full_name}`);
      return newTrainer;
    },
    [apiMode, currentUser, trainers, appendAuditLog]
  );

  const updateTrainer = useCallback(
    async (trainerId, updates) => {
      if (apiMode === 'live') {
        const apiUpdates = {};
        if (updates.specialization !== undefined) apiUpdates.specialization = updates.specialization;
        if (updates.experience_years !== undefined) {
          apiUpdates.experience_years = Number(updates.experience_years);
        }
        if (updates.is_active !== undefined) apiUpdates.is_active = updates.is_active;
        if (Object.keys(apiUpdates).length > 0) {
          await trainersApi.update(trainerId, apiUpdates);
        }
      }
      setTrainers((prev) =>
        prev.map((t) =>
          t.id === trainerId && (currentUser?.role === 'SUPER_ADMIN' || t.gym_id === currentUser?.gym_id)
            ? { ...t, ...updates }
            : t
        )
      );
      appendAuditLog('UPDATE_TRAINER', 'TRAINER', `Updated trainer #${trainerId}`);
    },
    [apiMode, currentUser, appendAuditLog]
  );

  const savePlan = useCallback(
    async (planData) => {
      const gymId = currentUser?.gym_id || 1;
      if (apiMode === 'live') {
        const apiPayload = {
          name: planData.name,
          description: planData.description || (planData.features || []).join(', '),
          price: String(Number(planData.price).toFixed(2)),
          duration_days: Number(planData.duration_days),
          is_active: planData.is_active ?? true,
        };
        const res = planData.id
          ? await membershipPlansApi.update(planData.id, apiPayload)
          : await membershipPlansApi.create(apiPayload);
        const saved = { ...planData, ...res.data };
        setPlans((prev) =>
          planData.id
            ? prev.map((p) => (p.id === saved.id ? saved : p))
            : [...prev, saved]
        );
        appendAuditLog(
          planData.id ? 'UPDATE_PLAN' : 'CREATE_PLAN',
          'MEMBERSHIP_PLAN',
          `${planData.id ? 'Updated' : 'Created'} plan ${saved.name}`
        );
        return saved;
      }

      if (planData.id) {
        setPlans((prev) =>
          prev.map((p) => (p.id === planData.id && p.gym_id === gymId ? { ...p, ...planData } : p))
        );
        appendAuditLog('UPDATE_PLAN', 'MEMBERSHIP_PLAN', `Updated plan ${planData.name}`);
      } else {
        const created = {
          ...planData,
          id: Math.max(0, ...plans.map((p) => p.id)) + 1,
          gym_id: gymId,
          is_active: true,
        };
        setPlans((prev) => [...prev, created]);
        appendAuditLog('CREATE_PLAN', 'MEMBERSHIP_PLAN', `Created plan ${planData.name}`);
      }
    },
    [apiMode, currentUser, plans, appendAuditLog]
  );

  const assignTrainerToMember = useCallback(
    async (memberId, trainerId) => {
      if (apiMode === 'live') {
        await trainerAssignmentsApi.create({
          member_id: Number(memberId),
          trainer_id: Number(trainerId),
        });
      }
      setMembers((prev) =>
        prev.map((m) =>
          m.id === Number(memberId) && (currentUser?.role === 'SUPER_ADMIN' || m.gym_id === currentUser?.gym_id)
            ? { ...m, trainer_id: Number(trainerId) }
            : m
        )
      );
      appendAuditLog('ASSIGN_TRAINER', 'TRAINER_ASSIGNMENT', `Assigned trainer #${trainerId} to member #${memberId}`);
    },
    [apiMode, currentUser, appendAuditLog]
  );

  const recordPayment = useCallback(
    async (paymentData) => {
      const gymId = currentUser?.gym_id || 1;
      if (apiMode === 'live') {
        const res = await paymentsApi.createManual({
          member_id: Number(paymentData.member_id),
          membership_id: paymentData.membership_id ? Number(paymentData.membership_id) : null,
          amount: String(Number(paymentData.amount).toFixed(2)),
          currency: paymentData.currency || 'INR',
          payment_method: paymentData.payment_method,
          reference_no: paymentData.reference_no || null,
          idempotency_key: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          notes: paymentData.plan_name ? `Plan: ${paymentData.plan_name}` : null,
        });
        const created = { ...paymentData, ...res.data };
        setPayments((prev) => [created, ...prev]);
        appendAuditLog(
          'RECORD_PAYMENT',
          'PAYMENT',
          `Recorded ${created.payment_method} payment ${created.currency} ${created.amount}`
        );
        return created;
      }

      const newPayment = {
        id: Math.max(9000, ...payments.map((p) => Number(p.id) || 0)) + 1,
        gym_id: gymId,
        currency: 'INR',
        payment_source: 'MANUAL',
        status: 'PAID',
        paid_at: new Date().toISOString(),
        ...paymentData,
      };
      setPayments((prev) => [newPayment, ...prev]);
      appendAuditLog(
        'RECORD_PAYMENT',
        'PAYMENT',
        `Recorded ${newPayment.payment_method} payment ₹${newPayment.amount} for ${newPayment.member_name}`
      );
      return newPayment;
    },
    [apiMode, currentUser, payments, appendAuditLog]
  );

  const refundPayment = useCallback(
    async (paymentId, reason = 'Admin refund') => {
      if (apiMode === 'live') {
        const res = await paymentsApi.refund(paymentId, reason);
        setPayments((prev) => prev.map((p) => (p.id === paymentId ? { ...p, ...res.data } : p)));
      } else {
        setPayments((prev) =>
          prev.map((p) =>
            p.id === paymentId
              ? { ...p, status: 'REFUNDED', refunded_at: new Date().toISOString() }
              : p
          )
        );
      }
      appendAuditLog('REFUND_PAYMENT', 'PAYMENT', `Refunded payment #${paymentId}`);
    },
    [apiMode, appendAuditLog]
  );

  const generateMemberQrToken = useCallback(
    async (member) => {
      if (!member) throw new Error('Select a member first.');
      if (!member.is_active) {
        throw new Error(`Inactive membership: ${member.full_name} cannot generate a QR token.`);
      }
      if (apiMode === 'live') {
        const res = await attendanceApi.generateQrToken(member.id);
        return res.data;
      }
      const gymId = currentUser?.gym_id || 1;
      const jti = `jti-${Math.random().toString(36).slice(2, 10)}`;
      return {
        qr_token: `JOVIX-QR.GYM${gymId}.MEM${member.id}.${jti.toUpperCase()}`,
        jti,
        gym_id: gymId,
        member_id: member.id,
        expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      };
    },
    [apiMode, currentUser]
  );

  const checkInWithQrToken = useCallback(
    async (qrToken, memberHint = null) => {
      if (apiMode === 'live') {
        const res = await attendanceApi.checkIn(qrToken);
        const created = {
          ...res.data,
          member_name: memberHint?.full_name || `Member #${res.data.member_id}`,
          member_code: memberHint?.member_code || `MEM-${res.data.member_id}`,
        };
        setAttendance((prev) => [created, ...prev]);
        appendAuditLog('QR_CHECKIN', 'ATTENDANCE', `Verified QR check-in for ${created.member_name}`);
        return created;
      }

      const gymId = currentUser?.gym_id || 1;
      // Parse member_id from token or use memberHint
      const match = /MEM(\d+)/.exec(qrToken || '');
      const targetMemberId = match ? Number(match[1]) : memberHint?.id;
      const member = members.find((m) => m.id === targetMemberId && m.gym_id === gymId);
      if (!member) {
        throw new Error('QR token is invalid or belongs to another gym.');
      }
      if (!member.is_active) {
        throw new Error(`Inactive membership: ${member.full_name} cannot check in.`);
      }
      const openSession = attendance.find(
        (a) => a.gym_id === gymId && a.member_id === member.id && a.status === 'CHECKED_IN'
      );
      if (openSession) {
        throw new Error(`Open session exists: ${member.full_name} is already checked in.`);
      }
      const entry = {
        id: Math.max(100, ...attendance.map((a) => Number(a.id) || 0)) + 1,
        gym_id: gymId,
        member_id: member.id,
        member_name: member.full_name,
        member_code: member.member_code,
        token_jti: qrToken.split('.').pop() || `jti-${Date.now()}`,
        check_in_at: new Date().toISOString(),
        check_out_at: null,
        status: 'CHECKED_IN',
      };
      setAttendance((prev) => [entry, ...prev]);
      appendAuditLog('QR_CHECKIN', 'ATTENDANCE', `Verified QR check-in for ${member.full_name}`);
      return entry;
    },
    [apiMode, currentUser, members, attendance, appendAuditLog]
  );

  const checkOutAttendance = useCallback(
    async (attendanceId) => {
      if (apiMode === 'live') {
        const res = await attendanceApi.checkOut(attendanceId);
        setAttendance((prev) =>
          prev.map((a) => (a.id === attendanceId ? { ...a, ...res.data } : a))
        );
      } else {
        setAttendance((prev) =>
          prev.map((a) =>
            a.id === attendanceId
              ? { ...a, status: 'CHECKED_OUT', check_out_at: new Date().toISOString() }
              : a
          )
        );
      }
      appendAuditLog('QR_CHECKOUT', 'ATTENDANCE', `Checked out attendance session #${attendanceId}`);
    },
    [apiMode, appendAuditLog]
  );

  const refreshNotifications = useCallback(async () => {
    if (apiMode !== 'live' || !currentUser) return [];
    const res = await notificationsApi.list();
    const list = Array.isArray(res.data) ? res.data : [];
    setNotifications((prev) =>
      currentUser.role === 'CUSTOMER'
        ? [
            ...prev.filter(
              (n) => !(n.gym_id === currentUser.gym_id && n.user_id === currentUser.id)
            ),
            ...list,
          ]
        : [
            ...prev.filter((n) => n.gym_id !== currentUser.gym_id),
            ...list,
          ]
    );
    return list;
  }, [apiMode, currentUser]);

  const markNotificationRead = useCallback(
    async (id) => {
      const isCustomer = currentUser?.role === 'CUSTOMER';
      let updatedRecord = null;
      if (apiMode === 'live') {
        try {
          const res = await notificationsApi.markRead(id);
          updatedRecord = res?.data || null;
        } catch (err) {
          if (isCustomer) {
            return { ok: false, error: err };
          }
          // ignore non-fatal for existing callers
        }
      }
      const now = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((n) => {
          if (n.id !== id) return n;
          if (
            isCustomer &&
            (n.gym_id !== currentUser?.gym_id || n.user_id !== currentUser?.id)
          ) {
            return n;
          }
          return {
            ...n,
            ...(updatedRecord || {}),
            is_read: true,
            read_at: updatedRecord?.read_at || n.read_at || now,
          };
        })
      );
      return { ok: true };
    },
    [apiMode, currentUser]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const isCustomer = currentUser?.role === 'CUSTOMER';
    if (apiMode === 'live') {
      try {
        await notificationsApi.markAllRead();
      } catch (err) {
        if (isCustomer) {
          return { ok: false, error: err };
        }
        // ignore non-fatal for existing callers
      }
    }
    const now = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) => {
        const shouldMark = isCustomer
          ? n.gym_id === currentUser?.gym_id && n.user_id === currentUser?.id
          : currentUser?.role === 'SUPER_ADMIN' || n.gym_id === currentUser?.gym_id;
        return shouldMark ? { ...n, is_read: true, read_at: n.read_at || now } : n;
      })
    );
    return { ok: true };
  }, [apiMode, currentUser]);

  const value = {
    currentUser,
    isInitializing,
    apiMode,
    activeGym,
    gyms,
    gymOwners,
    members: tenantMembers,
    allMembersCount: members.length,
    allPayments: payments,
    allAttendance: attendance,
    trainers: tenantTrainers,
    plans: tenantPlans,
    payments: tenantPayments,
    attendance: tenantAttendance,
    notifications: tenantNotifications,
    auditLogs:
      currentUser?.role === 'SUPER_ADMIN'
        ? auditLogs
        : auditLogs.filter((l) => l.gym_id === currentUser?.gym_id),
    searchQuery,
    setSearchQuery,
    login,
    logout,
    createGymWithOwner,
    provisionGymOwner,
    toggleOwnerStatus,
    updateGym,
    uploadGymLogo,
    addMember,
    updateMember,
    addTrainer,
    updateTrainer,
    assignTrainerToMember,
    savePlan,
    recordPayment,
    refundPayment,
    generateMemberQrToken,
    checkInWithQrToken,
    checkOutAttendance,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
