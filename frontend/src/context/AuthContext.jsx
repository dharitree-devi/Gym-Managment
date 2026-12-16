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

const AuthContext = createContext(null);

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
  const [isInitializing, setIsInitializing] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Multi-tenant platform state (synced from backend)
  const [gyms, setGyms] = useState([]);
  const [gymOwners, setGymOwners] = useState([]);
  const [members, setMembers] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [payments, setPayments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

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

  // Sync live backend data when authenticated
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
      }
    } catch {
      // Non-fatal: partial sync keeps UI usable
    }
  }, []);

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem(TOKEN_STORAGE_KEYS.ACCESS);
      const refresh = localStorage.getItem(TOKEN_STORAGE_KEYS.REFRESH);
      if (token && refresh) {
        try {
          const meRes = await authApi.me();
          setCurrentUser(meRes.data);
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

      const res = await authApi.login(normalizedEmail, password);
      const { access_token, refresh_token } = res.data;
      localStorage.setItem(TOKEN_STORAGE_KEYS.ACCESS, access_token);
      localStorage.setItem(TOKEN_STORAGE_KEYS.REFRESH, refresh_token);
      localStorage.setItem(TOKEN_STORAGE_KEYS.MODE, 'live');

      const meRes = await authApi.me();
      setCurrentUser(meRes.data);
      localStorage.setItem(TOKEN_STORAGE_KEYS.USER, JSON.stringify(meRes.data));
      await syncLiveTenantData(meRes.data);
      return { user: meRes.data, mode: 'live' };
    },
    [syncLiveTenantData]
  );

  const logout = useCallback(async () => {
    const refresh = localStorage.getItem(TOKEN_STORAGE_KEYS.REFRESH);
    if (refresh) {
      try {
        await authApi.logout(refresh);
      } catch {
        // Proceed with local cleanup regardless
      }
    }
    localStorage.removeItem(TOKEN_STORAGE_KEYS.ACCESS);
    localStorage.removeItem(TOKEN_STORAGE_KEYS.REFRESH);
    localStorage.removeItem(TOKEN_STORAGE_KEYS.USER);
    localStorage.removeItem(TOKEN_STORAGE_KEYS.MODE);
    setCurrentUser(null);
    setSearchQuery('');
    // Reset tenant data
    setGyms([]);
    setGymOwners([]);
    setMembers([]);
    setTrainers([]);
    setPlans([]);
    setPayments([]);
    setAttendance([]);
    setNotifications([]);
    setAuditLogs([]);
  }, []);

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
    },
    [gyms, appendAuditLog]
  );

  const provisionGymOwner = useCallback(
    async ({ gym_id, full_name, email, phone, password }) => {
      const targetGym = gyms.find((g) => g.id === Number(gym_id));
      if (!targetGym) throw new Error('Selected gym not found.');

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
    },
    [gyms, appendAuditLog]
  );

  const toggleOwnerStatus = useCallback(
    (ownerId) => {
      const target = gymOwners.find((o) => o.id === ownerId);
      if (!target) return;
      const next = !target.is_active;
      setGymOwners((prev) =>
        prev.map((o) => (o.id === ownerId ? { ...o, is_active: next } : o))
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
      if (currentUser?.role !== 'SUPER_ADMIN') {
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
    [currentUser, gyms, appendAuditLog]
  );

  const uploadGymLogo = useCallback(
    async (gymId, file) => {
      const validationError = validateLogoFile(file);
      if (validationError) throw new Error(validationError);

      if (currentUser?.role !== 'SUPER_ADMIN') {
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
    [currentUser, gyms, appendAuditLog]
  );

  const addMember = useCallback(
    async (payload) => {
      const gymId = currentUser?.gym_id || 1;
      if (payload.user_id) {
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
    [currentUser, members, appendAuditLog]
  );

  const updateMember = useCallback(
    async (memberId, updates) => {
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
      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId && (currentUser?.role === 'SUPER_ADMIN' || m.gym_id === currentUser?.gym_id)
            ? { ...m, ...updates }
            : m
        )
      );
      appendAuditLog('UPDATE_MEMBER', 'MEMBER', `Updated member #${memberId}`);
    },
    [currentUser, appendAuditLog]
  );

  const addTrainer = useCallback(
    async (payload) => {
      const gymId = currentUser?.gym_id || 1;
      if (payload.user_id) {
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
    [currentUser, trainers, appendAuditLog]
  );

  const updateTrainer = useCallback(
    async (trainerId, updates) => {
      const apiUpdates = {};
      if (updates.specialization !== undefined) apiUpdates.specialization = updates.specialization;
      if (updates.experience_years !== undefined) {
        apiUpdates.experience_years = Number(updates.experience_years);
      }
      if (updates.is_active !== undefined) apiUpdates.is_active = updates.is_active;
      if (Object.keys(apiUpdates).length > 0) {
        await trainersApi.update(trainerId, apiUpdates);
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
    [currentUser, appendAuditLog]
  );

  const savePlan = useCallback(
    async (planData) => {
      const gymId = currentUser?.gym_id || 1;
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
    },
    [currentUser, plans, appendAuditLog]
  );

  const assignTrainerToMember = useCallback(
    async (memberId, trainerId) => {
      await trainerAssignmentsApi.create({
        member_id: Number(memberId),
        trainer_id: Number(trainerId),
      });
      setMembers((prev) =>
        prev.map((m) =>
          m.id === Number(memberId) && (currentUser?.role === 'SUPER_ADMIN' || m.gym_id === currentUser?.gym_id)
            ? { ...m, trainer_id: Number(trainerId) }
            : m
        )
      );
      appendAuditLog('ASSIGN_TRAINER', 'TRAINER_ASSIGNMENT', `Assigned trainer #${trainerId} to member #${memberId}`);
    },
    [currentUser, appendAuditLog]
  );

  const recordPayment = useCallback(
    async (paymentData) => {
      const gymId = currentUser?.gym_id || 1;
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
    },
    [currentUser, payments, appendAuditLog]
  );

  const refundPayment = useCallback(
    async (paymentId, reason = 'Admin refund') => {
      const res = await paymentsApi.refund(paymentId, reason);
      setPayments((prev) => prev.map((p) => (p.id === paymentId ? { ...p, ...res.data } : p)));
      appendAuditLog('REFUND_PAYMENT', 'PAYMENT', `Refunded payment #${paymentId}`);
    },
    [appendAuditLog]
  );

  const generateMemberQrToken = useCallback(
    async (member) => {
      if (!member) throw new Error('Select a member first.');
      if (!member.is_active) {
        throw new Error(`Inactive membership: ${member.full_name} cannot generate a QR token.`);
      }
      const res = await attendanceApi.generateQrToken(member.id);
      return res.data;
    },
    [currentUser]
  );

  const checkInWithQrToken = useCallback(
    async (qrToken, memberHint = null) => {
      const res = await attendanceApi.checkIn(qrToken);
      const created = {
        ...res.data,
        member_name: memberHint?.full_name || `Member #${res.data.member_id}`,
        member_code: memberHint?.member_code || `MEM-${res.data.member_id}`,
      };
      setAttendance((prev) => [created, ...prev]);
      appendAuditLog('QR_CHECKIN', 'ATTENDANCE', `Verified QR check-in for ${created.member_name}`);
      return created;
    },
    [currentUser, members, attendance, appendAuditLog]
  );

  const checkOutAttendance = useCallback(
    async (attendanceId) => {
      const res = await attendanceApi.checkOut(attendanceId);
      setAttendance((prev) =>
        prev.map((a) => (a.id === attendanceId ? { ...a, ...res.data } : a))
      );
      appendAuditLog('QR_CHECKOUT', 'ATTENDANCE', `Checked out attendance session #${attendanceId}`);
    },
    [appendAuditLog]
  );

  const markNotificationRead = useCallback(
    async (id) => {
      try {
        await notificationsApi.markRead(id);
      } catch {
        // ignore non-fatal
      }
      const now = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true, read_at: n.read_at || now } : n))
      );
    },
    []
  );

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await notificationsApi.markAllRead();
    } catch {
      // ignore non-fatal
    }
    const now = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) =>
        currentUser?.role === 'SUPER_ADMIN' || n.gym_id === currentUser?.gym_id
          ? { ...n, is_read: true, read_at: n.read_at || now }
          : n
      )
    );
  }, [currentUser]);

  const value = {
    currentUser,
    isInitializing,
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