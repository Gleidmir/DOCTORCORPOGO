import { toast } from "sonner";
import { supabase, isSupabaseConfigured } from "./supabase";

export interface Service {
  id: string;
  name: string;
  price: number;
  duration: number; // in minutes
  description?: string;
  imageUrl?: string;
  isActive?: boolean;
}

export const MAX_PROFESSIONALS = 6;

export interface Barber {
  id: string;
  name: string;
  avatar: string;
  phone?: string;
  commissionRate?: number; // 0 to 100, default 100
  workDays?: number[]; // array of numbers [0-6] where 0 is Sunday, 1 is Monday...
  startTime?: string; // e.g. "08:00"
  endTime?: string; // e.g. "19:00"
  blockedDates?: string[]; // array of dates formatted YYYY-MM-DD
  workHours?: string[]; // array of times formatted HH:MM e.g. ["08:00", "08:30"]
}

export interface PublicOccupiedSlot {
  barberId: string;
  date: string;
  time: string;
  duration: number;
}

export interface BarberMonthlyPerformanceItem {
  barberId: string;
  name: string;
  bruto: number;
  liquido: number;
  clinica: number;
  commissionRate: number;
  atendimentos: number;
}

export interface BarberMonthlyPerformanceSummary {
  year: number;
  monthIndex: number;
  monthLabel: string;
  shortMonthLabel: string;
  startDateLabel: string;
  endDateLabel: string;
  items: BarberMonthlyPerformanceItem[];
  totalBruto: number;
  totalLiquido: number;
  totalClinica: number;
}

export const sanitizeSlug = (input: string): string => {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
};

export const normalizePhone = (phone: string): string => {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length >= 12 && digits.startsWith("55")) {
    return digits.slice(2);
  }
  return digits;
};

export const timeToMinutes = (time: string): number => {
  const [hStr, mStr] = (time || "00:00").split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (isNaN(h) || isNaN(m)) return 0;
  return h * 60 + m;
};

export const getAppointmentDurationMinutes = (
  apt: { serviceId?: string; serviceName?: string },
  services: Service[]
): number => {
  if (!services || services.length === 0) return 30;
  const ids = (apt.serviceId || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (ids.length > 0) {
    const matched = services.filter((s) => ids.includes(s.id));
    if (matched.length > 0) {
      const total = matched.reduce((acc, s) => acc + (Number(s.duration) || 30), 0);
      return Math.max(15, total);
    }
  }
  if (apt.serviceName) {
    const byName = services.find((s) => s.name === apt.serviceName);
    if (byName) return Math.max(15, Number(byName.duration) || 30);
  }
  return 30;
};

export const isSlotAvailable = (
  slotTime: string,
  requestedDuration: number,
  barberId: string,
  date: string,
  occupiedSlots: PublicOccupiedSlot[]
): boolean => {
  const reqStart = timeToMinutes(slotTime);
  const reqEnd = reqStart + Math.max(15, Number(requestedDuration) || 30);

  for (const slot of occupiedSlots) {
    if (slot.barberId !== barberId || slot.date !== date) continue;
    const exStart = timeToMinutes(slot.time);
    const exEnd = exStart + Math.max(15, Number(slot.duration) || 30);
    if (reqStart < exEnd && reqEnd > exStart) {
      return false;
    }
  }
  return true;
};

export const findClientConflict = (
  clientPhone: string,
  date: string,
  slotTime: string,
  requestedDuration: number,
  clientAppointments: Appointment[],
  services: Service[],
  excludeAppointmentId?: string
): Appointment | null => {
  const normTarget = normalizePhone(clientPhone);
  if (!normTarget) return null;

  const reqStart = timeToMinutes(slotTime);
  const reqEnd = reqStart + Math.max(15, Number(requestedDuration) || 30);

  for (const apt of clientAppointments) {
    if (excludeAppointmentId && apt.id === excludeAppointmentId) continue;
    if (apt.status !== "pending") continue;
    if (apt.date !== date) continue;
    if (normalizePhone(apt.clientPhone) !== normTarget) continue;

    const exStart = timeToMinutes(apt.time);
    const exDur = getAppointmentDurationMinutes(apt, services);
    const exEnd = exStart + exDur;

    if (reqStart < exEnd && reqEnd > exStart) {
      return apt;
    }
  }
  return null;
};

export const getLogoVersionToken = (logoUrl?: string): string => {
  const clean = (logoUrl || "").trim();
  if (!clean) return "";
  try {
    const parsed = new URL(clean, "https://doctorcorpogo.netlify.app");
    const vParam = parsed.searchParams.get("v");
    if (vParam) return vParam;
  } catch (e) {}
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
};

export const DEFAULT_WORK_HOURS = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00"
];


export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  registeredAt: string;
}

export interface Appointment {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  serviceId: string;
  serviceName: string;
  price: number;
  barberId: string;
  barberName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  status: "pending" | "completed" | "cancelled";
  createdAt: string;
}

export interface BarberShopProfile {
  tenantId: string;
  name: string;
  slug?: string;
  logoUrl?: string;
  createdAt?: string;
  subscriptionPlan?: "mensal" | "trimestral" | "semestral" | "anual" | "master";
  subscriptionStatus?: "trial" | "active" | "expired";
  subscriptionExpiresAt?: string;
}

const isServer = typeof window === "undefined";

export const getCurrentTenantId = (): string => {
  if (isServer) return "default";

  // Se estiver na rota do cliente, prioriza o tenant da barbearia selecionada (mbg_client_tenant)
  const isClientRoute = typeof window !== "undefined" && window.location.pathname.includes("/client");
  if (isClientRoute) {
    const clientTenant = window.localStorage.getItem("mbg_client_tenant");
    if (clientTenant) {
      if (!clientTenant.includes("@")) {
        const canonical = window.localStorage.getItem(`mbg_canonical_tenant_${clientTenant}`);
        if (canonical) return canonical;
        const profileStr = window.localStorage.getItem(`mbg_profile_${clientTenant}`);
        if (profileStr) {
          try {
            const prof = JSON.parse(profileStr);
            if (prof?.tenantId) return prof.tenantId;
          } catch (e) {}
        }
      }
      return clientTenant;
    }
  }

  const sessionItem = window.localStorage.getItem("mbg_session");
  if (sessionItem) {
    try {
      const session = JSON.parse(sessionItem);
      if (session && session.role === "admin" && session.email) {
        return session.email;
      }
    } catch (e) {
      console.error("Erro ao ler sessão:", e);
    }
  }
  const clientTenant = window.localStorage.getItem("mbg_client_tenant");
  if (clientTenant && !clientTenant.includes("@")) {
    const canonical = window.localStorage.getItem(`mbg_canonical_tenant_${clientTenant}`);
    if (canonical) return canonical;
  }
  return clientTenant || "default";
};

export const resolveTenantId = async (inputTenantId?: string): Promise<string> => {
  const tid = inputTenantId || getCurrentTenantId();
  if (!tid || tid === "default") return tid;

  if (tid.includes("@")) return tid;

  if (typeof window !== "undefined") {
    const canonical = window.localStorage.getItem(`mbg_canonical_tenant_${tid}`);
    if (canonical) return canonical;

    const profileStr = window.localStorage.getItem(`mbg_profile_${tid}`);
    if (profileStr) {
      try {
        const prof = JSON.parse(profileStr);
        if (prof?.tenantId) return prof.tenantId;
      } catch (e) {}
    }
  }

  if (isSupabaseConfigured) {
    try {
      const lowerTid = tid.toLowerCase();
      let { data, error } = await supabase
        .from("barber_shops")
        .select("tenant_id")
        .or(`tenant_id.eq.${tid},tenant_id.like.${tid}@%,slug.eq.${lowerTid}`)
        .maybeSingle();

      if (error && (error.code === "42703" || error.message?.includes("slug"))) {
        const fallbackRes = await supabase
          .from("barber_shops")
          .select("tenant_id")
          .or(`tenant_id.eq.${tid},tenant_id.like.${tid}@%`)
          .maybeSingle();
        data = fallbackRes.data;
      }

      if (data?.tenant_id) {
        if (typeof window !== "undefined") {
          window.localStorage.setItem(`mbg_canonical_tenant_${tid}`, data.tenant_id);
          if (window.location.pathname.includes("/client")) {
            window.localStorage.setItem("mbg_client_tenant", data.tenant_id);
          }
        }
        return data.tenant_id;
      }
    } catch (e) {
      console.warn("Erro ao resolver canonical tenantId:", e);
    }
  }

  return tid;
};

const getTenantKey = (key: string): string => {
  if (key === "mbg_session" || key === "mbg_client_tenant") {
    return key;
  }
  const tenantId = getCurrentTenantId();
  return `${key}_${tenantId}`;
};

const getStorageItem = <T>(key: string, defaultValue: T): T => {
  if (isServer) return defaultValue;
  try {
    const tenantKey = getTenantKey(key);
    const item = window.localStorage.getItem(tenantKey);
    if (item === null || item === "null" || item === "undefined") {
      return defaultValue;
    }
    const parsed = JSON.parse(item);
    if (parsed === null || parsed === undefined) {
      return defaultValue;
    }
    if (Array.isArray(defaultValue) && !Array.isArray(parsed)) {
      return defaultValue;
    }
    return parsed as T;
  } catch (error) {
    console.error("Erro ao ler localStorage:", key, error);
    return defaultValue;
  }
};

const setStorageItem = <T>(key: string, value: T): void => {
  if (isServer) return;
  try {
    const tenantKey = getTenantKey(key);
    window.localStorage.setItem(tenantKey, JSON.stringify(value));
  } catch (error) {
    console.error("Erro ao gravar localStorage:", key, error);
  }
};

// MAPPERS FOR SUPABASE -> DTO
const mapServiceFromDB = (s: any): Service => ({
  id: s.id,
  name: s.name,
  price: Number(s.price),
  duration: s.duration,
  isActive: s.is_active !== false,
});

const mapAppointmentFromDB = (a: any): Appointment => ({
  id: a.id,
  clientId: a.client_id,
  clientName: a.client_name,
  clientPhone: a.client_phone,
  serviceId: a.service_id,
  serviceName: a.service_name,
  price: Number(a.price),
  barberId: a.barber_id,
  barberName: a.barber_name,
  date: a.date,
  time: a.time,
  status: a.status as any,
  createdAt: a.created_at,
});

const mapClientFromDB = (c: any): Client => ({
  id: c.id,
  name: c.name,
  phone: c.phone,
  email: c.email || undefined,
  registeredAt: c.registered_at,
});

const mapBarberFromDB = (b: any): Barber => {
  let workDays = [1, 2, 3, 4, 5, 6];
  if (b.work_days) {
    try {
      workDays = typeof b.work_days === "string" ? JSON.parse(b.work_days) : b.work_days;
    } catch (e) {
      if (typeof b.work_days === "string") {
        workDays = b.work_days.split(",").map(Number).filter((n: any) => !isNaN(n));
      }
    }
  }

  let blockedDates: string[] = [];
  if (b.blocked_dates) {
    try {
      blockedDates = typeof b.blocked_dates === "string" ? JSON.parse(b.blocked_dates) : b.blocked_dates;
    } catch (e) {
      if (typeof b.blocked_dates === "string") {
        blockedDates = b.blocked_dates.split(",").map((s: string) => s.trim()).filter(Boolean);
      }
    }
  }

  let workHours = DEFAULT_WORK_HOURS;
  if (b.work_hours) {
    try {
      workHours = typeof b.work_hours === "string" ? JSON.parse(b.work_hours) : b.work_hours;
    } catch (e) {
      if (typeof b.work_hours === "string") {
        workHours = b.work_hours.split(",").map((s: string) => s.trim()).filter(Boolean);
      }
    }
  }

  const rawCommission = b.commission_rate ?? b.commissionRate;
  const parsedCommission =
    rawCommission !== null && rawCommission !== undefined && !isNaN(Number(rawCommission))
      ? Math.min(100, Math.max(0, Number(rawCommission)))
      : 100;

  return {
    id: b.id,
    name: b.name,
    avatar: b.avatar,
    phone: b.phone || undefined,
    commissionRate: parsedCommission,
    workDays: Array.isArray(workDays) ? workDays : [1, 2, 3, 4, 5, 6],
    startTime: b.start_time || "08:00",
    endTime: b.end_time || "19:00",
    blockedDates: Array.isArray(blockedDates) ? blockedDates : [],
    workHours: Array.isArray(workHours) ? workHours : DEFAULT_WORK_HOURS,
  };
};

// Default data
const defaultBarbers: Barber[] = [
  { id: "b1", name: "DRA. MARIANA SILVA", avatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&h=150&fit=crop&crop=face", phone: "5562993299120", workDays: [1, 2, 3, 4, 5, 6], startTime: "08:00", endTime: "19:00", blockedDates: [], workHours: DEFAULT_WORK_HOURS },
  { id: "b2", name: "DRA. BEATRIZ SANTOS", avatar: "https://images.unsplash.com/photo-1594824813573-246434de83fb?w=150&h=150&fit=crop&crop=face", phone: "5562993299120", workDays: [1, 2, 3, 4, 5, 6], startTime: "08:00", endTime: "19:00", blockedDates: [], workHours: DEFAULT_WORK_HOURS },
  { id: "b3", name: "DR. CARLOS OLIVEIRA", avatar: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&h=150&fit=crop&crop=face", phone: "5562993299120", workDays: [1, 2, 3, 4, 5, 6], startTime: "08:00", endTime: "19:00", blockedDates: [], workHours: DEFAULT_WORK_HOURS },
  { id: "b4", name: "DRA. ANA COSTA", avatar: "https://images.unsplash.com/photo-1527613426441-4da17471b66d?w=150&h=150&fit=crop&crop=face", phone: "5562993299120", workDays: [1, 2, 3, 4, 5, 6], startTime: "08:00", endTime: "19:00", blockedDates: [], workHours: DEFAULT_WORK_HOURS },
];

const defaultServices: Service[] = [
  { id: "s1", name: "Limpeza Dentária (Profilaxia)", price: 150, duration: 30, isActive: true },
  { id: "s2", name: "Clareamento Dental", price: 400, duration: 60, isActive: true },
  { id: "s3", name: "Aplicação de Botox (1 Área)", price: 600, duration: 30, isActive: true },
  { id: "s4", name: "Preenchimento Labial", price: 1200, duration: 45, isActive: true },
  { id: "s5", name: "Harmonização Facial", price: 2500, duration: 60, isActive: true },
  { id: "s6", name: "Lente de Contato Dental (Unidade)", price: 1800, duration: 60, isActive: true },
  { id: "s7", name: "Consulta de Avaliação", price: 100, duration: 30, isActive: true },
  { id: "s8", name: "Bichectomia", price: 1800, duration: 60, isActive: true },
];

const defaultClients: Client[] = [];

export const DEFAULT_ADMIN_PHONE = "5562993299120";

export const initDB = () => {
  if (isServer) return;
  const tenantId = getCurrentTenantId();
  if (!window.localStorage.getItem(`mbg_barbers_${tenantId}`)) {
    window.localStorage.setItem(`mbg_barbers_${tenantId}`, JSON.stringify(defaultBarbers));
  }
  if (!window.localStorage.getItem(`mbg_services_${tenantId}`)) {
    window.localStorage.setItem(`mbg_services_${tenantId}`, JSON.stringify(defaultServices));
  }
  if (!window.localStorage.getItem(`mbg_clients_${tenantId}`)) {
    window.localStorage.setItem(`mbg_clients_${tenantId}`, JSON.stringify([]));
  }
  if (!window.localStorage.getItem(`mbg_appointments_${tenantId}`)) {
    window.localStorage.setItem(`mbg_appointments_${tenantId}`, JSON.stringify([]));
  }
};

let isSeedingServices: Promise<any> | null = null;

// --- SERVICES ---
export const getServices = async (): Promise<Service[]> => {
  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("name", { ascending: true });
      if (error) throw error;
      
      // Se for o tenant 'default' (demo) e não houver nenhum serviço cadastrado no Supabase,
      // popula com os serviços padrões do sistema de forma segura contra concorrência
      if (data && data.length === 0 && tenantId === "default") {
        if (isSeedingServices) {
          await isSeedingServices;
          const { data: refetchedData } = await supabase
            .from("services")
            .select("*")
            .eq("tenant_id", tenantId)
            .order("name", { ascending: true });
          return (refetchedData || []).map(mapServiceFromDB);
        }

        isSeedingServices = (async () => {
          const servicesToInsert = defaultServices.map(s => ({
            id: `${s.id}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            name: s.name,
            price: s.price,
            duration: s.duration,
            is_active: s.isActive,
            tenant_id: tenantId
          }));
          
          const { error: insertError } = await supabase
            .from("services")
            .insert(servicesToInsert);
            
          if (insertError) throw insertError;
          return servicesToInsert;
        })();

        try {
          const inserted = await isSeedingServices;
          return inserted.map(mapServiceFromDB);
        } finally {
          isSeedingServices = null;
        }
      }
      
      return (data || []).map(mapServiceFromDB);
    } catch (e) {
      console.warn("Erro ao buscar serviços no Supabase, usando localStorage:", e);
    }
  }
  initDB();
  return getStorageItem<Service[]>("mbg_services", defaultServices);
};

export const addService = async (service: Omit<Service, "id">): Promise<Service> => {
  const newService: Service = {
    ...service,
    id: `s_${Date.now()}`,
    isActive: true,
  };

  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { error } = await supabase.from("services").insert({
        id: newService.id,
        name: newService.name,
        price: newService.price,
        duration: newService.duration,
        is_active: newService.isActive,
        tenant_id: tenantId,
      });
      if (error) throw error;
      toast.success("Serviço adicionado ao Supabase!");
      return newService;
    } catch (e) {
      console.error("Erro ao adicionar serviço no Supabase:", e);
      toast.error("Erro ao salvar no banco online, salvando local...");
    }
  }

  const services = await getServices();
  services.push(newService);
  setStorageItem("mbg_services", services);
  toast.success("Serviço adicionado localmente!");
  return newService;
};

export const updateService = async (updatedService: Service): Promise<void> => {
  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { error } = await supabase
        .from("services")
        .update({
          name: updatedService.name,
          price: updatedService.price,
          duration: updatedService.duration,
          is_active: updatedService.isActive,
        })
        .eq("id", updatedService.id)
        .eq("tenant_id", tenantId);
      if (error) throw error;
      toast.success("Serviço atualizado no Supabase!");
      return;
    } catch (e) {
      console.error("Erro ao atualizar serviço no Supabase:", e);
    }
  }

  const services = await getServices();
  const index = services.findIndex((s) => s.id === updatedService.id);
  if (index !== -1) {
    services[index] = updatedService;
    setStorageItem("mbg_services", services);
    toast.success("Serviço atualizado localmente!");
  }
};

export const deleteService = async (id: string): Promise<void> => {
  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { error } = await supabase
        .from("services")
        .delete()
        .eq("id", id)
        .eq("tenant_id", tenantId);
      if (error) throw error;
      toast.success("Serviço removido do Supabase!");
      return;
    } catch (e) {
      console.error("Erro ao excluir serviço no Supabase:", e);
    }
  }

  const services = await getServices();
  const filtered = services.filter((s) => s.id !== id);
  setStorageItem("mbg_services", filtered);
  toast.success("Serviço removido localmente!");
};

let isSeedingBarbers: Promise<any> | null = null;

// --- BARBERS ---
export const getBarbers = async (): Promise<Barber[]> => {
  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { data, error } = await supabase
        .from("barbers")
        .select("*")
        .eq("tenant_id", tenantId);
      if (error) throw error;

      // Se o tenant for canônico (contém @), remove registros de barbeiros mock auto-gerados sob a chave curta
      if (tenantId.includes("@")) {
        const rawShortTenant = tenantId.split("@")[0];
        if (rawShortTenant && rawShortTenant !== tenantId) {
          supabase
            .from("barbers")
            .delete()
            .eq("tenant_id", rawShortTenant)
            .then(({ error: delErr }) => {
              if (delErr) console.warn("Erro ao limpar barbeiros de teste antigos:", delErr);
            });
        }
      }
      
      // Se for o tenant 'default' (demo) e não houver nenhum barbeiro cadastrado no Supabase,
      // popula com os barbeiros padrões do sistema de forma segura contra concorrência
      if (data && data.length === 0 && tenantId === "default") {
        if (isSeedingBarbers) {
          await isSeedingBarbers;
          const { data: refetchedData } = await supabase
            .from("barbers")
            .select("*")
            .eq("tenant_id", tenantId);
          return (refetchedData || []).map(mapBarberFromDB);
        }

        isSeedingBarbers = (async () => {
          const barbersToInsert = defaultBarbers.map(b => ({
            id: `${b.id}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            name: b.name,
            avatar: b.avatar,
            phone: b.phone,
            work_days: JSON.stringify(b.workDays),
            start_time: b.startTime,
            end_time: b.endTime,
            blocked_dates: JSON.stringify(b.blockedDates),
            tenant_id: tenantId
          }));
          
          const { error: insertError } = await supabase
            .from("barbers")
            .insert(barbersToInsert);
            
          if (insertError) throw insertError;
          return barbersToInsert;
        })();

        try {
          const inserted = await isSeedingBarbers;
          return inserted.map(mapBarberFromDB);
        } finally {
          isSeedingBarbers = null;
        }
      }
      
      if (data) {
        return data.map(mapBarberFromDB);
      }
    } catch (e) {
      console.warn("Erro ao buscar barbeiros no Supabase, usando localStorage:", e);
    }
  }
  initDB();
  return getStorageItem<Barber[]>("mbg_barbers", defaultBarbers);
};

export const addBarber = async (barber: Omit<Barber, "id"> & { id?: string }): Promise<Barber> => {
  const currentBarbers = await getBarbers();
  if (currentBarbers.length >= MAX_PROFESSIONALS) {
    toast.error(`Limite máximo de ${MAX_PROFESSIONALS} especialistas atingido.`);
    throw new Error(`Limite de ${MAX_PROFESSIONALS} especialistas atingido.`);
  }

  const commissionRate =
    barber.commissionRate !== undefined && !isNaN(Number(barber.commissionRate))
      ? Math.min(100, Math.max(0, Number(barber.commissionRate)))
      : 100;

  const newBarber: Barber = {
    ...barber,
    id: barber.id || `b_${Date.now()}`,
    commissionRate,
    workHours: barber.workHours || DEFAULT_WORK_HOURS,
  };

  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const basePayload: Record<string, any> = {
        id: newBarber.id,
        name: newBarber.name,
        avatar: newBarber.avatar,
        phone: newBarber.phone,
        work_days: JSON.stringify(newBarber.workDays || [1, 2, 3, 4, 5, 6]),
        start_time: newBarber.startTime || "08:00",
        end_time: newBarber.endTime || "19:00",
        blocked_dates: JSON.stringify(newBarber.blockedDates || []),
        work_hours: JSON.stringify(newBarber.workHours || DEFAULT_WORK_HOURS),
        commission_rate: commissionRate,
        tenant_id: tenantId,
      };

      let { error } = await supabase.from("barbers").insert(basePayload);
      if (error && (error.code === "P0002" || error.code === "42703" || error.message?.includes("commission_rate") || error.message?.includes("work_hours"))) {
        const retryPayload = { ...basePayload };
        if (error.message?.includes("commission_rate")) delete retryPayload.commission_rate;
        if (error.message?.includes("work_hours")) delete retryPayload.work_hours;
        let retry = await supabase.from("barbers").insert(retryPayload);
        if (retry.error && (retry.error.code === "P0002" || retry.error.code === "42703")) {
          delete retryPayload.commission_rate;
          delete retryPayload.work_hours;
          retry = await supabase.from("barbers").insert(retryPayload);
        }
        error = retry.error;
      }
      if (error) throw error;
      toast.success("Especialista adicionado ao Supabase!");
      return newBarber;
    } catch (e) {
      console.error("Erro ao adicionar especialista no Supabase:", e);
      toast.error("Erro ao salvar no banco online, salvando local...");
    }
  }

  const barbers = await getBarbers();
  barbers.push(newBarber);
  setStorageItem("mbg_barbers", barbers);
  toast.success("Especialista adicionado localmente!");
  return newBarber;
};

export const updateBarber = async (updatedBarber: Barber): Promise<void> => {
  const commissionRate =
    updatedBarber.commissionRate !== undefined && !isNaN(Number(updatedBarber.commissionRate))
      ? Math.min(100, Math.max(0, Number(updatedBarber.commissionRate)))
      : 100;

  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const basePayload: Record<string, any> = {
        name: updatedBarber.name,
        avatar: updatedBarber.avatar,
        phone: updatedBarber.phone,
        work_days: JSON.stringify(updatedBarber.workDays || [1, 2, 3, 4, 5, 6]),
        start_time: updatedBarber.startTime || "08:00",
        end_time: updatedBarber.endTime || "19:00",
        blocked_dates: JSON.stringify(updatedBarber.blockedDates || []),
        work_hours: JSON.stringify(updatedBarber.workHours || DEFAULT_WORK_HOURS),
        commission_rate: commissionRate,
      };

      let { error } = await supabase
        .from("barbers")
        .update(basePayload)
        .eq("id", updatedBarber.id)
        .eq("tenant_id", tenantId);

      if (error && (error.code === "P0002" || error.code === "42703" || error.message?.includes("commission_rate") || error.message?.includes("work_hours"))) {
        const retryPayload = { ...basePayload };
        if (error.message?.includes("commission_rate")) delete retryPayload.commission_rate;
        if (error.message?.includes("work_hours")) delete retryPayload.work_hours;
        let retry = await supabase
          .from("barbers")
          .update(retryPayload)
          .eq("id", updatedBarber.id)
          .eq("tenant_id", tenantId);
        if (retry.error && (retry.error.code === "P0002" || retry.error.code === "42703")) {
          delete retryPayload.commission_rate;
          delete retryPayload.work_hours;
          retry = await supabase
            .from("barbers")
            .update(retryPayload)
            .eq("id", updatedBarber.id)
            .eq("tenant_id", tenantId);
        }
        error = retry.error;
      }

      if (error) throw error;
      toast.success("Especialista atualizado no Supabase!");
      return;
    } catch (e) {
      console.error("Erro ao atualizar especialista no Supabase:", e);
    }
  }

  const barbers = await getBarbers();
  const index = barbers.findIndex((b) => b.id === updatedBarber.id);
  if (index !== -1) {
    barbers[index] = { ...updatedBarber, commissionRate };
    setStorageItem("mbg_barbers", barbers);
    toast.success("Especialista atualizado localmente!");
  }
};

export const deleteBarber = async (id: string): Promise<void> => {
  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { error } = await supabase
        .from("barbers")
        .delete()
        .eq("id", id)
        .eq("tenant_id", tenantId);
      if (error) throw error;

      // Remove a foto do especialista do Supabase Storage para economizar espaço no plano gratuito
      try {
        const safeTenant = tenantId.replace(/[^a-zA-Z0-9]/g, "_");
        const safeBarber = id.replace(/[^a-zA-Z0-9_-]/g, "_");
        await supabase.storage
          .from("clinic-logos")
          .remove([
            `avatars/avatar_${safeTenant}_${safeBarber}.webp`,
            `avatars/avatar_${safeTenant}_${safeBarber}.png`,
          ]);
      } catch (storageErr) {
        console.warn("Aviso ao limpar avatar no Storage:", storageErr);
      }

      toast.success("Especialista removido do Supabase!");
      return;
    } catch (e) {
      console.error("Erro ao excluir especialista no Supabase:", e);
    }
  }

  const barbers = await getBarbers();
  const filtered = barbers.filter((b) => b.id !== id);
  setStorageItem("mbg_barbers", filtered);
  toast.success("Especialista removido localmente!");
};

// --- CLIENTS ---
export const getClients = async (): Promise<Client[]> => {
  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { data, error } = await supabase
        .from("clients")
        .select("*")
        .eq("tenant_id", tenantId);
      if (error) throw error;
      return (data || []).map(mapClientFromDB);
    } catch (e) {
      console.warn("Erro ao buscar clientes no Supabase:", e);
    }
  }
  initDB();
  return getStorageItem<Client[]>("mbg_clients", defaultClients);
};

export const addClient = async (name: string, phone: string, email?: string): Promise<Client> => {
  const tenantId = await resolveTenantId();
  const newClient: Client = {
    id: `c_${Date.now()}`,
    name,
    phone,
    email,
    registeredAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured) {
    try {
      // Tenta primeiro via RPC segura (funciona mesmo após fechar SELECT público em clients)
      const { data: rpcData, error: rpcError } = await supabase.rpc("upsert_client_public", {
        target_id: newClient.id,
        target_tenant_id: tenantId,
        target_name: newClient.name,
        target_phone: newClient.phone,
        target_email: newClient.email || null,
      });

      if (!rpcError && rpcData) {
        const row = Array.isArray(rpcData) ? rpcData[0] : rpcData;
        if (row) return mapClientFromDB(row);
      }

      // Fallback automático caso o SQL das RPCs ainda não tenha sido aplicado no Supabase
      const { data: existing } = await supabase
        .from("clients")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("phone", phone)
        .maybeSingle();

      if (existing) {
        return mapClientFromDB(existing);
      }

      const { error } = await supabase.from("clients").upsert({
        id: newClient.id,
        name: newClient.name,
        phone: newClient.phone,
        email: newClient.email,
        registered_at: newClient.registeredAt,
        tenant_id: tenantId,
      }, {
        onConflict: 'tenant_id,phone'
      });

      if (error) throw error;
      return newClient;
    } catch (e) {
      console.error("Erro ao cadastrar cliente no Supabase:", e);
    }
  }

  const clients = await getClients();
  const existing = clients.find((c) => c.phone === phone);
  if (existing) return existing;

  clients.push(newClient);
  setStorageItem("mbg_clients", clients);
  return newClient;
};

export const updateClient = async (updatedClient: Client): Promise<void> => {
  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { error } = await supabase
        .from("clients")
        .update({
          name: updatedClient.name,
          phone: updatedClient.phone,
          email: updatedClient.email,
        })
        .eq("id", updatedClient.id)
        .eq("tenant_id", tenantId);
      if (error) throw error;
      toast.success("Cliente atualizado no servidor!");
      return;
    } catch (e) {
      console.error("Erro ao atualizar cliente no Supabase:", e);
    }
  }

  const clients = await getClients();
  const index = clients.findIndex((c) => c.id === updatedClient.id);
  if (index !== -1) {
    clients[index] = updatedClient;
    setStorageItem("mbg_clients", clients);
    toast.success("Cliente atualizado localmente!");
  }
};

export const deleteClient = async (id: string): Promise<void> => {
  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { error } = await supabase
        .from("clients")
        .delete()
        .eq("id", id)
        .eq("tenant_id", tenantId);
      if (error) throw error;
      toast.success("Cliente excluído no servidor!");
      return;
    } catch (e) {
      console.error("Erro ao excluir cliente no Supabase:", e);
    }
  }

  const clients = await getClients();
  const filtered = clients.filter((c) => c.id !== id);
  setStorageItem("mbg_clients", filtered);
  toast.success("Cliente excluído localmente!");
};

// --- APPOINTMENTS ---
export const getAppointments = async (): Promise<Appointment[]> => {
  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const rawShortTenant = tenantId.includes("@") ? tenantId.split("@")[0] : tenantId;

      let query = supabase.from("appointments").select("*");
      if (tenantId.includes("@")) {
        query = query.or(`tenant_id.eq.${tenantId},tenant_id.eq.${rawShortTenant}`);
      } else {
        query = query.or(`tenant_id.eq.${tenantId},tenant_id.like.${tenantId}@%`);
      }

      const { data, error } = await query
        .order("date", { ascending: false })
        .order("time", { ascending: false });

      if (error) throw error;
      return (data || []).map(mapAppointmentFromDB);
    } catch (e) {
      console.warn("Erro ao buscar agendamentos no Supabase:", e);
    }
  }
  initDB();
  return getStorageItem<Appointment[]>("mbg_appointments", []);
};

export const getPublicOccupiedSlots = async (date?: string): Promise<PublicOccupiedSlot[]> => {
  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { data, error } = await supabase.rpc("get_public_occupied_slots", {
        target_tenant_id: tenantId,
        target_date: date || null,
      });

      if (!error && Array.isArray(data)) {
        return data.map((row: any) => ({
          barberId: row.barber_id,
          date: row.date,
          time: row.time,
          duration: Math.max(15, Number(row.duration) || 30),
        }));
      }
    } catch (e) {
      console.warn("RPC get_public_occupied_slots indisponível, usando fallback:", e);
    }
  }

  // Fallback automático enquanto o SQL das RPCs não for executado no Supabase
  const [apts, services] = await Promise.all([getAppointments(), getServices()]);
  return apts
    .filter((a) => a.status !== "cancelled" && (!date || a.date === date))
    .map((a) => ({
      barberId: a.barberId,
      date: a.date,
      time: a.time,
      duration: getAppointmentDurationMinutes(a, services),
    }));
};

export const getClientAppointments = async (clientPhone: string): Promise<Appointment[]> => {
  const cleanPhone = (clientPhone || "").replace(/\D/g, "");
  const normTarget = normalizePhone(clientPhone);
  if (!normTarget) return [];

  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { data, error } = await supabase.rpc("get_client_appointments", {
        target_tenant_id: tenantId,
        target_phone: cleanPhone,
      });

      if (!error && Array.isArray(data)) {
        return data.map(mapAppointmentFromDB);
      }
    } catch (e) {
      console.warn("RPC get_client_appointments indisponível, usando fallback:", e);
    }
  }

  // Fallback automático
  const all = await getAppointments();
  return all.filter((a) => normalizePhone(a.clientPhone) === normTarget);
};

export const cancelClientAppointment = async (id: string, clientPhone: string): Promise<void> => {
  const cleanPhone = (clientPhone || "").replace(/\D/g, "");
  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { data, error } = await supabase.rpc("cancel_client_appointment", {
        target_tenant_id: tenantId,
        target_phone: cleanPhone,
        target_apt_id: id,
      });

      if (!error && data === true) {
        toast.error("Agendamento cancelado!");
        return;
      }
      if (!error && data === false) {
        throw new Error("Não foi possível cancelar este agendamento.");
      }
    } catch (e: any) {
      if (e?.message === "Não foi possível cancelar este agendamento.") throw e;
      console.warn("RPC cancel_client_appointment indisponível, usando fallback:", e);
    }
  }

  await updateAppointmentStatus(id, "cancelled");
};

export const addAppointment = async (
  appointment: Omit<Appointment, "id" | "createdAt" | "status">
): Promise<Appointment> => {
  const [services, occupiedSlots, clientApts] = await Promise.all([
    getServices(),
    getPublicOccupiedSlots(appointment.date),
    getClientAppointments(appointment.clientPhone),
  ]);

  const requestedDuration = getAppointmentDurationMinutes(appointment, services);

  // 1. Valida conflito de intervalo real na agenda do especialista escolhido
  if (!isSlotAvailable(appointment.time, requestedDuration, appointment.barberId, appointment.date, occupiedSlots)) {
    throw new Error("Este horário conflita com outro agendamento já existente para este especialista! Escolha outro horário.");
  }

  // 2. Valida conflito de duplo agendamento do mesmo cliente (com qualquer especialista)
  const clientConflict = findClientConflict(
    appointment.clientPhone,
    appointment.date,
    appointment.time,
    requestedDuration,
    clientApts,
    services
  );
  if (clientConflict) {
    throw new Error(
      `Você já possui um agendamento às ${clientConflict.time} com ${clientConflict.barberName} neste horário! Escolha outro horário.`
    );
  }

  // Register client
  await addClient(appointment.clientName, appointment.clientPhone);

  const newApt: Appointment = {
    ...appointment,
    id: `apt_${Date.now()}`,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured) {
    try {
      const tenantId = await resolveTenantId();
      const { error } = await supabase.from("appointments").insert({
        id: newApt.id,
        client_id: newApt.clientId,
        client_name: newApt.clientName,
        client_phone: newApt.clientPhone,
        service_id: newApt.serviceId,
        service_name: newApt.serviceName,
        price: newApt.price,
        barber_id: newApt.barberId,
        barber_name: newApt.barberName,
        date: newApt.date,
        time: newApt.time,
        status: newApt.status,
        created_at: newApt.createdAt,
        tenant_id: tenantId,
      });
      if (error) {
        if (error.code === "P0001") {
          throw new Error(error.message || "Horário indisponível para agendamento.");
        }
        throw error;
      }
      toast.success("Agendamento efetuado com sucesso!");
      triggerWhatsAppNotification(newApt);
      return newApt;
    } catch (e: any) {
      if (e instanceof Error && (e.message.includes("horário") || e.message.includes("agendamento"))) {
        throw e;
      }
      console.warn("Erro ao adicionar agendamento no Supabase, salvando localmente:", e);
    }
  }

  const apts = await getAppointments();
  apts.unshift(newApt);
  setStorageItem("mbg_appointments", apts);
  toast.success("Agendamento efetuado localmente!");
  triggerWhatsAppNotification(newApt);
  return newApt;
};

export const triggerWhatsAppNotification = async (appointment: Appointment) => {
  const apiUrl = import.meta.env.VITE_WHATSAPP_API_URL;
  const apiToken = import.meta.env.VITE_WHATSAPP_API_TOKEN;

  if (apiUrl && apiToken) {
    try {
      const barbers = await getBarbers();
      const barber = barbers.find((b) => b.id === appointment.barberId);
      const targetPhone = barber?.phone || DEFAULT_ADMIN_PHONE;

      const dateStr = new Date(appointment.date + "T12:00:00").toLocaleDateString("pt-BR");
      const messageText = `Olá, ${appointment.barberName}! Você tem um novo agendamento:\n\n` +
        `👤 Cliente: ${appointment.clientName}\n` +
        `📞 Telefone: ${appointment.clientPhone}\n` +
        `💇 Serviço: ${appointment.serviceName}\n` +
        `💰 Preço: R$ ${appointment.price.toFixed(2)}\n` +
        `📅 Data: ${dateStr}\n` +
        `⏰ Horário: ${appointment.time}`;

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiToken}`,
          "Client-Token": apiToken,
          "x-api-key": apiToken,
        },
        body: JSON.stringify({
          number: targetPhone,
          to: targetPhone,
          phone: targetPhone,
          message: messageText,
          text: messageText,
        }),
      });

      if (!response.ok) {
        console.warn("Falha ao enviar notificação automática via gateway:", response.statusText);
      } else {
        console.log("Notificação automática enviada com sucesso!");
      }
    } catch (error) {
      console.error("Erro na notificação automática de WhatsApp:", error);
    }
  }
};

export const updateAppointmentStatus = async (
  id: string,
  status: "completed" | "cancelled" | "pending"
): Promise<void> => {
  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase
        .from("appointments")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
      
      if (status === "completed") {
        toast.success("Agendamento concluído!");
      } else if (status === "cancelled") {
        toast.error("Agendamento cancelado!");
      }
      return;
    } catch (e) {
      console.error("Erro ao atualizar agendamento no Supabase:", e);
      throw e;
    }
  }

  const apts = await getAppointments();
  const index = apts.findIndex((a) => a.id === id);
  if (index !== -1) {
    apts[index].status = status;
    setStorageItem("mbg_appointments", apts);
    if (status === "completed") {
      toast.success("Agendamento concluído localmente!");
    } else if (status === "cancelled") {
      toast.error("Agendamento cancelado localmente.");
    }
  }
};

// --- AUTH ---
export interface UserSession {
  role: "admin" | "client";
  name: string;
  phone?: string;
  email?: string;
}

export const getCurrentUser = (): UserSession | null => {
  return getStorageItem<UserSession | null>("mbg_session", null);
};

export const setCurrentUser = (session: UserSession) => {
  setStorageItem("mbg_session", session);
};

export const logout = () => {
  if (isServer) return;
  window.localStorage.removeItem("mbg_session");
  toast.info("Sessão encerrada.");
};

export const resetLocalDB = async () => {
  if (isServer) return;
  const tenantId = await resolveTenantId();
  const rawShortTenant = tenantId.includes("@") ? tenantId.split("@")[0] : tenantId;

  if (isSupabaseConfigured) {
    try {
      const anonKey = "sb_publishable_D-2zZjJok7kV7V4-cvu9Wg_azYUv1tc";
      const supabaseUrl = "https://jivbwqghmiwxgrljkmrp.supabase.co";

      // Purga completa no Supabase via REST API para todas as chaves de tenant
      await fetch(
        `${supabaseUrl}/rest/v1/appointments?or=(tenant_id.eq.${encodeURIComponent(tenantId)},tenant_id.eq.${encodeURIComponent(rawShortTenant)},tenant_id.eq.default)`,
        {
          method: "DELETE",
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${anonKey}`,
          },
        }
      );

      await supabase.from("appointments").delete().eq("tenant_id", tenantId);
      if (rawShortTenant && rawShortTenant !== tenantId) {
        await supabase.from("appointments").delete().eq("tenant_id", rawShortTenant);
      }
    } catch (e) {
      console.error("Erro ao zerar agendamentos no Supabase:", e);
    }
  }

  window.localStorage.setItem(`mbg_appointments_${tenantId}`, JSON.stringify([]));
  window.localStorage.setItem(`mbg_appointments_${rawShortTenant}`, JSON.stringify([]));
  window.localStorage.setItem("mbg_appointments_default", JSON.stringify([]));
  window.localStorage.setItem("mbg_appointments", JSON.stringify([]));
  toast.success("Histórico de atendimentos e faturamento zerados com sucesso!");
};

export const deleteAppointment = async (id: string): Promise<void> => {
  if (isSupabaseConfigured) {
    try {
      const anonKey = "sb_publishable_D-2zZjJok7kV7V4-cvu9Wg_azYUv1tc";
      const supabaseUrl = "https://jivbwqghmiwxgrljkmrp.supabase.co";

      await fetch(`${supabaseUrl}/rest/v1/appointments?id=eq.${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
      });

      await supabase.from("appointments").delete().eq("id", id);
      toast.success("Agendamento excluído com sucesso!");
      return;
    } catch (e) {
      console.error("Erro ao excluir agendamento:", e);
    }
  }

  const apts = await getAppointments();
  const filtered = apts.filter((a) => a.id !== id);
  setStorageItem("mbg_appointments", filtered);
  toast.success("Agendamento excluído!");
};

export const deleteClientAppointments = async (clientPhone: string): Promise<void> => {
  const cleanPhone = clientPhone.replace(/\D/g, "");
  const shortPhone = cleanPhone.length > 10 && cleanPhone.startsWith("55") ? cleanPhone.slice(2) : cleanPhone;
  const fullPhone = cleanPhone.length <= 11 ? "55" + cleanPhone : cleanPhone;

  const tenantId = await resolveTenantId();
  const rawShortTenant = tenantId.includes("@") ? tenantId.split("@")[0] : tenantId;

  if (isSupabaseConfigured) {
    try {
      const { error: rpcError } = await supabase.rpc("delete_client_appointments_by_phone", {
        target_tenant_id: tenantId,
        target_phone: cleanPhone,
      });

      if (!rpcError) {
        toast.success("Histórico de agendamentos limpo!");
        return;
      }

      // Fallback automático enquanto o SQL das RPCs não for aplicado
      const { error } = await supabase
        .from("appointments")
        .delete()
        .or(`tenant_id.eq.${tenantId},tenant_id.eq.${rawShortTenant}`)
        .or(`client_phone.eq.${cleanPhone},client_phone.eq.${shortPhone},client_phone.eq.${fullPhone}`)
        .neq("status", "completed");

      if (error) throw error;
      toast.success("Histórico de agendamentos limpo!");
      return;
    } catch (e) {
      console.error("Erro ao limpar histórico no Supabase:", e);
      throw e;
    }
  }

  const appointmentsKey = `mbg_appointments_${tenantId}`;
  const appointmentsStr = window.localStorage.getItem(appointmentsKey);
  if (appointmentsStr) {
    try {
      const appointments = JSON.parse(appointmentsStr) as Appointment[];
      const filtered = appointments.filter((a) => {
        if (a.status === "completed") return true;
        const aPhone = a.clientPhone.replace(/\D/g, "");
        return aPhone !== cleanPhone && aPhone !== shortPhone && aPhone !== fullPhone;
      });
      window.localStorage.setItem(appointmentsKey, JSON.stringify(filtered));
      toast.success("Histórico limpo localmente!");
    } catch (e) {
      console.error("Erro ao limpar histórico local:", e);
    }
  }
};

// --- SUBSCRIPTION & TRIAL ---
export interface TenantConfig {
  registeredAt: string;
  subscriptionPlan?: "mensal" | "trimestral" | "semestral" | "anual" | "master";
  subscriptionStatus: "trial" | "active" | "expired";
  subscriptionExpiresAt?: string;
}

export const getTenantConfig = (): TenantConfig => {
  if (isServer) {
    return { registeredAt: new Date().toISOString(), subscriptionStatus: "expired" };
  }
  const tenantId = getCurrentTenantId();
  const key = `mbg_tenant_config_${tenantId}`;
  
  // Tenta carregar do localStorage
  const stored = window.localStorage.getItem(key);
  let config: TenantConfig | null = null;
  if (stored) {
    try {
      config = JSON.parse(stored) as TenantConfig;
    } catch (e) {
      console.error("Erro ao parsear TenantConfig:", e);
    }
  }

  // Tenta obter a data de criação real do perfil da barbearia para sincronizar registeredAt
  const profileKey = `mbg_profile_${tenantId}`;
  const profileStored = window.localStorage.getItem(profileKey);
  let dbRegisteredAt: string | null = null;
  if (profileStored) {
    try {
      const prof = JSON.parse(profileStored);
      if (prof && prof.createdAt) {
        dbRegisteredAt = prof.createdAt;
      }
    } catch (e) {
      console.error("Erro ao ler data de registro do perfil:", e);
    }
  }

  const finalRegisteredAt = dbRegisteredAt || (config ? config.registeredAt : null) || new Date().toISOString();

  const finalConfig: TenantConfig = {
    registeredAt: finalRegisteredAt,
    subscriptionStatus: config ? config.subscriptionStatus : "expired",
    subscriptionPlan: config ? config.subscriptionPlan : undefined,
    subscriptionExpiresAt: config ? config.subscriptionExpiresAt : undefined,
  };

  window.localStorage.setItem(key, JSON.stringify(finalConfig));
  return finalConfig;
};

export const updateTenantConfig = (config: TenantConfig) => {
  if (isServer) return;
  const tenantId = getCurrentTenantId();
  const key = `mbg_tenant_config_${tenantId}`;
  window.localStorage.setItem(key, JSON.stringify(config));
};

export interface SubscriptionCheck {
  status: "trial" | "active" | "expired";
  daysLeft: number;
  plan?: "mensal" | "trimestral" | "semestral" | "anual" | "master";
}

export const checkSubscriptionStatus = (): SubscriptionCheck => {
  const config = getTenantConfig();
  const now = new Date();

  // Se for master/premium permanente
  if (config.subscriptionStatus === "active" && config.subscriptionPlan === "master") {
    return { status: "active", daysLeft: 9999, plan: "master" };
  }

  // Se possuir assinatura ativa
  if (config.subscriptionStatus === "active" && config.subscriptionExpiresAt) {
    const expiresAt = new Date(config.subscriptionExpiresAt);
    if (now > expiresAt) {
      // Expirou
      const expiredConfig: TenantConfig = {
        ...config,
        subscriptionStatus: "expired",
      };
      updateTenantConfig(expiredConfig);
      return { status: "expired", daysLeft: 0, plan: config.subscriptionPlan };
    } else {
      const diffTime = Math.abs(expiresAt.getTime() - now.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return { status: "active", daysLeft: diffDays, plan: config.subscriptionPlan };
    }
  }

  // Se estiver no período de testes (trial)
  if (config.subscriptionStatus === "trial") {
    const regDate = new Date(config.registeredAt);
    const trialEndDate = new Date(regDate.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 dias

    if (now > trialEndDate) {
      // O período de testes acabou
      const expiredConfig: TenantConfig = {
        ...config,
        subscriptionStatus: "expired",
      };
      updateTenantConfig(expiredConfig);
      return { status: "expired", daysLeft: 0, plan: config.subscriptionPlan };
    } else {
      const diffTime = Math.abs(trialEndDate.getTime() - now.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return { status: "trial", daysLeft: diffDays, plan: config.subscriptionPlan };
    }
  }

  return { status: config.subscriptionStatus, daysLeft: 0, plan: config.subscriptionPlan };
};

export const activateSubscription = async (code: string): Promise<boolean> => {
  const cleanCode = code.trim().toUpperCase();
  const config = getTenantConfig();
  let daysToAdd = 0;
  let plan: "mensal" | "trimestral" | "semestral" | "anual" | "master" | null = null;

  switch (cleanCode) {
    case "ATIVA_MEN_MBG":
      daysToAdd = 30;
      plan = "mensal";
      break;
    case "ATIVA_TRI_MBG":
      daysToAdd = 90;
      plan = "trimestral";
      break;
    case "ATIVA_SEM_MBG":
      daysToAdd = 180;
      plan = "semestral";
      break;
    case "ATIVA_ANU_MBG":
      daysToAdd = 365;
      plan = "anual";
      break;
    case "MASTER_MBG_VIP":
      plan = "master";
      break;
    default:
      return false; // Código inválido
  }

  const now = new Date();
  let baseDate = now;

  // Se o cliente já tiver uma licença ativa no futuro, acumula e soma a partir da expiração atual.
  // Caso contrário (Inativo, Expirado ou Trial expirado), começa a contar exatamente a partir de hoje.
  if (
    config.subscriptionStatus === "active" &&
    config.subscriptionExpiresAt &&
    new Date(config.subscriptionExpiresAt) > now
  ) {
    baseDate = new Date(config.subscriptionExpiresAt);
  } else if (config.subscriptionStatus === "trial" && config.registeredAt) {
    const regDate = new Date(config.registeredAt);
    const trialEndDate = new Date(regDate.getTime() + 30 * 24 * 60 * 60 * 1000);
    if (trialEndDate > now) {
      baseDate = trialEndDate;
    }
  }

  let expiresAtStr: string | undefined;
  if (plan !== "master") {
    const newExpiry = new Date(baseDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000);
    expiresAtStr = newExpiry.toISOString();
  }

  const updatedConfig: TenantConfig = {
    ...config,
    subscriptionStatus: "active",
    subscriptionPlan: plan!,
    subscriptionExpiresAt: expiresAtStr,
  };

  updateTenantConfig(updatedConfig);

  // Sincroniza com o Supabase se estiver configurado
  if (isSupabaseConfigured) {
    try {
      const tenantId = getCurrentTenantId();
      await supabase
        .from("barber_shops")
        .update({
          subscription_plan: plan,
          subscription_status: "active",
          subscription_expires_at: expiresAtStr,
        })
        .eq("tenant_id", tenantId);
    } catch (e) {
      console.error("Erro ao sincronizar ativação de assinatura com Supabase:", e);
    }
  }

  return true;
};

// --- STATS ---
export interface DashboardStats {
  dailyEarnings: number;
  weeklyEarnings: number;
  monthlyEarnings: number;
  yearlyEarnings: number;
  registeredClients: number;
  completedServices: number;
  monthlyHistory: { name: string; faturamento: number }[];
  barberPerformance: { name: string; faturamento: number; atendimentos: number }[];
  servicePopularity: { name: string; valor: number }[];
}

export const getDashboardStats = async (
  preFetchedAppointments?: Appointment[],
  preFetchedClients?: Client[],
  preFetchedBarbers?: Barber[]
): Promise<DashboardStats> => {
  const appointments = preFetchedAppointments || await getAppointments();
  const clients = preFetchedClients || await getClients();
  const barbers = preFetchedBarbers || await getBarbers();

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const todayStr = `${year}-${month}-${day}`;

  let dailyEarnings = 0;
  let weeklyEarnings = 0;
  let monthlyEarnings = 0;
  let yearlyEarnings = 0;
  let completedServices = 0;

  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(now.getDate() - 7);
  oneWeekAgo.setHours(0, 0, 0, 0);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const monthlySums: { [key: string]: number } = {};
  const barberSums: { [key: string]: { value: number; count: number } } = {};
  const servicePopularity: { [key: string]: number } = {};

  const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().substring(2)}`;
    monthlySums[key] = 0;
  }

  barbers.forEach((b) => {
    barberSums[b.name] = { value: 0, count: 0 };
  });

  appointments.forEach((apt) => {
    if (apt.status !== "completed") return;

    completedServices++;
    const aptPrice = apt.price || 0;
    const aptDateStr = apt.date;
    const aptDate = new Date(aptDateStr + "T12:00:00");

    if (aptDateStr === todayStr) {
      dailyEarnings += aptPrice;
    }
    if (aptDate >= oneWeekAgo && aptDateStr <= todayStr) {
      weeklyEarnings += aptPrice;
    }
    if (aptDate >= startOfMonth && aptDate.getFullYear() === now.getFullYear() && aptDate.getMonth() === now.getMonth()) {
      monthlyEarnings += aptPrice;
    }
    if (aptDate >= startOfYear && aptDate.getFullYear() === now.getFullYear()) {
      yearlyEarnings += aptPrice;
    }

    const mKey = `${monthNames[aptDate.getMonth()]} ${aptDate.getFullYear().toString().substring(2)}`;
    if (mKey in monthlySums) {
      monthlySums[mKey] += aptPrice;
    }

    const bName = apt.barberName;
    if (barberSums[bName]) {
      barberSums[bName].value += aptPrice;
      barberSums[bName].count += 1;
    } else {
      barberSums[bName] = { value: aptPrice, count: 1 };
    }

    const sName = apt.serviceName;
    servicePopularity[sName] = (servicePopularity[sName] || 0) + 1;
  });

  const monthlyHistory = Object.entries(monthlySums).map(([name, faturamento]) => ({
    name,
    faturamento,
  }));

  const barberPerformance = Object.entries(barberSums).map(([name, stats]) => ({
    name,
    faturamento: stats.value,
    atendimentos: stats.count,
  }));

  const popularServices = Object.entries(servicePopularity)
    .map(([name, valor]) => ({ name, valor }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 5);

  return {
    dailyEarnings,
    weeklyEarnings,
    monthlyEarnings,
    yearlyEarnings,
    registeredClients: clients.length,
    completedServices,
    monthlyHistory,
    barberPerformance,
    servicePopularity: popularServices,
  };
};

export const calculateBarberMonthlyPerformance = (
  appointments: Appointment[],
  barbers: Barber[],
  year: number,
  monthIndex: number // 0 = Jan, 11 = Dez
): BarberMonthlyPerformanceSummary => {
  const fullMonthNames = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
  ];
  const shortMonthNames = [
    "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
    "Jul", "Ago", "Set", "Out", "Nov", "Dez",
  ];

  // Fechamento exato do mês calendário real (28/29 em fev bissexto, 30 ou 31 nos demais)
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const mm = String(monthIndex + 1).padStart(2, "0");
  const ddLast = String(lastDay).padStart(2, "0");
  const startIso = `${year}-${mm}-01`;
  const endIso = `${year}-${mm}-${ddLast}`;

  const barberMap = new Map<string, BarberMonthlyPerformanceItem>();
  const barberById = new Map<string, Barber>();
  const barberByName = new Map<string, Barber>();

  barbers.forEach((b) => {
    const rate =
      b.commissionRate !== undefined && !isNaN(Number(b.commissionRate))
        ? Math.min(100, Math.max(0, Number(b.commissionRate)))
        : 100;
    barberById.set(b.id, b);
    barberByName.set(b.name.toLowerCase(), b);
    barberMap.set(b.id, {
      barberId: b.id,
      name: b.name,
      bruto: 0,
      liquido: 0,
      clinica: 0,
      commissionRate: rate,
      atendimentos: 0,
    });
  });

  appointments.forEach((apt) => {
    if (apt.status !== "completed") return;
    if (!apt.date || apt.date < startIso || apt.date > endIso) return;

    const matched =
      barberById.get(apt.barberId) ||
      barberByName.get((apt.barberName || "").toLowerCase());
    const key = matched ? matched.id : `removed_${apt.barberId || apt.barberName}`;

    if (!barberMap.has(key)) {
      barberMap.set(key, {
        barberId: key,
        name: apt.barberName || "Especialista",
        bruto: 0,
        liquido: 0,
        clinica: 0,
        commissionRate: 100,
        atendimentos: 0,
      });
    }

    const entry = barberMap.get(key)!;
    const price = Number(apt.price) || 0;
    entry.bruto = Number((entry.bruto + price).toFixed(2));
    entry.atendimentos += 1;
  });

  let totalBruto = 0;
  let totalLiquido = 0;
  let totalClinica = 0;

  const items = Array.from(barberMap.values()).map((entry) => {
    const bruto = Number(entry.bruto.toFixed(2));
    const liquido = Number((bruto * (entry.commissionRate / 100)).toFixed(2));
    const clinica = Number((bruto - liquido).toFixed(2));
    totalBruto += bruto;
    totalLiquido += liquido;
    totalClinica += clinica;
    return { ...entry, bruto, liquido, clinica };
  });

  return {
    year,
    monthIndex,
    monthLabel: `${fullMonthNames[monthIndex]}/${year}`,
    shortMonthLabel: `${shortMonthNames[monthIndex]}/${year}`,
    startDateLabel: `01/${mm}`,
    endDateLabel: `${ddLast}/${mm}/${year}`,
    items,
    totalBruto: Number(totalBruto.toFixed(2)),
    totalLiquido: Number(totalLiquido.toFixed(2)),
    totalClinica: Number(totalClinica.toFixed(2)),
  };
};

// --- BARBER SHOP PROFILE ---
export const getBarberShopProfile = async (tenantId: string): Promise<BarberShopProfile | null> => {
  const targetTenantId = (!tenantId || tenantId === "default") ? getCurrentTenantId() : tenantId;
  if (isSupabaseConfigured) {
    try {
      let query = supabase.from("barber_shops").select("*");
      if (targetTenantId.includes("@")) {
        query = query.eq("tenant_id", targetTenantId);
      } else {
        const lowerTid = targetTenantId.toLowerCase();
        query = query.or(`tenant_id.eq.${targetTenantId},tenant_id.like.${targetTenantId}@%,slug.eq.${lowerTid}`);
      }
      let { data, error } = await query.maybeSingle();

      if (error && (error.code === "42703" || error.message?.includes("slug"))) {
        let fallbackQuery = supabase.from("barber_shops").select("*");
        if (targetTenantId.includes("@")) {
          fallbackQuery = fallbackQuery.eq("tenant_id", targetTenantId);
        } else {
          fallbackQuery = fallbackQuery.or(`tenant_id.eq.${targetTenantId},tenant_id.like.${targetTenantId}@%`);
        }
        const fallbackRes = await fallbackQuery.maybeSingle();
        data = fallbackRes.data;
        error = fallbackRes.error;
      }

      if (error) throw error;

      if (data) {
        const prof: BarberShopProfile = {
          tenantId: data.tenant_id,
          name: data.name,
          slug: data.slug?.trim() || undefined,
          logoUrl: data.logo_url?.trim() || undefined,
          createdAt: data.created_at,
          subscriptionPlan: data.subscription_plan || "mensal",
          subscriptionStatus: data.subscription_status || "expired",
          subscriptionExpiresAt: data.subscription_expires_at || undefined,
        };
        if (!isServer) {
          window.localStorage.setItem(`mbg_canonical_tenant_${targetTenantId}`, data.tenant_id);
          if (prof.slug) {
            window.localStorage.setItem(`mbg_canonical_tenant_${prof.slug}`, data.tenant_id);
          }
          if (window.location.pathname.includes("/client")) {
            window.localStorage.setItem("mbg_client_tenant", data.tenant_id);
          }
          const configKey = `mbg_tenant_config_${targetTenantId}`;
          const canonicalConfigKey = `mbg_tenant_config_${data.tenant_id}`;
          const currentConfigStr = window.localStorage.getItem(configKey) || window.localStorage.getItem(canonicalConfigKey);
          let isRecreated = false;
          if (currentConfigStr) {
            try {
              const currentConfig = JSON.parse(currentConfigStr);
              if (currentConfig.registeredAt && data.created_at) {
                const localRegTime = new Date(currentConfig.registeredAt).getTime();
                const dbRegTime = new Date(data.created_at).getTime();
                if (Math.abs(dbRegTime - localRegTime) > 5000) {
                  isRecreated = true;
                }
              }
            } catch (e) {}
          }

          if (isRecreated) {
            console.log("Tenant foi recriado no servidor. Limpando cache local antigo...");
            window.localStorage.removeItem(`mbg_profile_${targetTenantId}`);
            window.localStorage.removeItem(`mbg_tenant_config_${targetTenantId}`);
            window.localStorage.removeItem(`mbg_barbers_${targetTenantId}`);
            window.localStorage.removeItem(`mbg_services_${targetTenantId}`);
            window.localStorage.removeItem(`mbg_clients_${targetTenantId}`);
            window.localStorage.removeItem(`mbg_appointments_${targetTenantId}`);
            
            const localSessionStr = window.localStorage.getItem("mbg_session");
            if (localSessionStr) {
              try {
                const localSession = JSON.parse(localSessionStr);
                if (localSession && localSession.role === "client") {
                  window.localStorage.removeItem("mbg_session");
                }
              } catch (e) {}
            }
          }

          window.localStorage.setItem(`mbg_profile_${targetTenantId}`, JSON.stringify(prof));
          window.localStorage.setItem(`mbg_profile_${data.tenant_id}`, JSON.stringify(prof));
          if (prof.slug) {
            window.localStorage.setItem(`mbg_profile_${prof.slug}`, JSON.stringify(prof));
          }
          
          const updatedConfig: TenantConfig = {
            registeredAt: data.created_at || new Date().toISOString(),
            subscriptionPlan: data.subscription_plan || undefined,
            subscriptionStatus: data.subscription_status || "expired",
            subscriptionExpiresAt: data.subscription_expires_at || undefined,
          };
          window.localStorage.setItem(configKey, JSON.stringify(updatedConfig));
          window.localStorage.setItem(canonicalConfigKey, JSON.stringify(updatedConfig));
        }
        return prof;
      } else {
        // Se foi excluído do servidor, limpa as chaves locais associadas a esse tenant
        if (!isServer) {
          window.localStorage.removeItem(`mbg_profile_${targetTenantId}`);
          window.localStorage.removeItem(`mbg_tenant_config_${targetTenantId}`);
          window.localStorage.removeItem(`mbg_barbers_${targetTenantId}`);
          window.localStorage.removeItem(`mbg_services_${targetTenantId}`);
          window.localStorage.removeItem(`mbg_clients_${targetTenantId}`);
          window.localStorage.removeItem(`mbg_appointments_${targetTenantId}`);
        }
      }
      return null;
    } catch (e) {
      console.warn("Erro ao buscar perfil da clínica no Supabase:", e);
    }
  }

  // Fallback local
  if (!isServer) {
    const stored = window.localStorage.getItem(`mbg_profile_${targetTenantId}`);
    if (stored) {
      try {
        return JSON.parse(stored) as BarberShopProfile;
      } catch (e) {
        console.error("Erro ao ler perfil local:", e);
      }
    }
  }
  return null;
};

// Espelho PNG otimizado da foto da clínica no próprio site — usado como
// apple-touch-icon (ícone do iOS ao adicionar à tela de início, que não aceita WebP).
// Retorna a URL absoluta se o arquivo existir; null caso contrário.
export const getClinicPngMirror = async (profile: BarberShopProfile | null): Promise<string | null> => {
  if (!profile?.tenantId) return null;
  const prefix = profile.tenantId.split("@")[0].toLowerCase().replace(/[^a-z0-9_-]/g, "");
  if (!prefix) return null;
  // Logo do Supabase Storage (upload novo): converte para PNG via weserv.
  // Nunca retorna o espelho antigo — senão o ícone instalado mostraria a foto anterior.
  if (profile.logoUrl?.includes(".supabase.co/storage")) {
    try {
      const u = new URL(profile.logoUrl);
      const logoVer = u.searchParams.get("v");
      const verSuffix = logoVer ? `&v=${encodeURIComponent(logoVer)}` : "";
      return `https://images.weserv.nl/?url=ssl:${u.host}${u.pathname}&w=512&output=png${verSuffix}`;
    } catch (e) {
      return null;
    }
  }
  try {
    const res = await fetch(`https://doctorcorpogo.netlify.app/clinics/${prefix}.png`, { method: "HEAD" });
    return res.ok ? `https://doctorcorpogo.netlify.app/clinics/${prefix}.png` : null;
  } catch (e) {
    return null;
  }
};

export const updateBarberShopProfile = async (profile: BarberShopProfile): Promise<void> => {
  const targetTenantId = (!profile.tenantId || profile.tenantId === "default") ? getCurrentTenantId() : profile.tenantId;
  const cleanLogoUrl = profile.logoUrl?.trim() || undefined;
  const cleanSlug = profile.slug ? sanitizeSlug(profile.slug) : undefined;

  const cleanProfile: BarberShopProfile = {
    ...profile,
    tenantId: targetTenantId,
    name: profile.name.trim(),
    slug: cleanSlug || undefined,
    logoUrl: cleanLogoUrl,
  };

  if (isSupabaseConfigured) {
    try {
      const payload: Record<string, any> = {
        tenant_id: targetTenantId,
        name: cleanProfile.name,
        logo_url: cleanLogoUrl || null,
        slug: cleanSlug || null,
      };
      let { error } = await supabase.from("barber_shops").upsert(payload);

      if (error && (error.code === "42703" || error.message?.includes("slug"))) {
        delete payload.slug;
        const retry = await supabase.from("barber_shops").upsert(payload);
        error = retry.error;
      }

      if (error) {
        if (error.code === "23505" && (error.message?.includes("slug") || error.details?.includes("slug"))) {
          toast.error("Este link amigável já está em uso por outra clínica. Escolha outro nome.");
          throw error;
        }
        throw error;
      }
      toast.success("Perfil da clínica atualizado no servidor!");
    } catch (e: any) {
      if (e?.code === "23505") throw e;
      console.error("Erro ao salvar perfil no Supabase:", e);
      toast.error("Erro ao salvar no servidor, atualizando localmente...");
    }
  }

  // Sempre salva localmente como fallback/sincronização
  if (!isServer) {
    window.localStorage.setItem(`mbg_profile_${targetTenantId}`, JSON.stringify(cleanProfile));
    if (cleanSlug) {
      window.localStorage.setItem(`mbg_profile_${cleanSlug}`, JSON.stringify(cleanProfile));
    }
    toast.success("Perfil da clínica atualizado com sucesso!");
  }
};

export const uploadLogoToSupabase = async (dataUrl: string, tenantId: string): Promise<string | null> => {
  if (!isSupabaseConfigured) return null;
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    // Nome FIXO por clínica: cada novo upload sobrescreve o arquivo anterior
    // (upsert), então o storage nunca acumula cópias — 1 objeto por clínica.
    const isPng = blob.type === "image/png";
    const fileExt = isPng ? "png" : "webp";
    const fileName = `logo_${tenantId.replace(/[^a-zA-Z0-9]/g, "_")}.${fileExt}`;
    const filePath = `logos/${fileName}`;

    const { error } = await supabase.storage
      .from("clinic-logos")
      .upload(filePath, blob, {
        contentType: isPng ? "image/png" : "image/webp",
        upsert: true,
      });

    if (error) {
      console.warn("Upload no Supabase Storage falhou ou bucket 'clinic-logos' não existe:", error);
      return null;
    }

    const { data: publicUrlData } = supabase.storage
      .from("clinic-logos")
      .getPublicUrl(filePath);

    if (!publicUrlData?.publicUrl) return null;
    // ?v=<timestamp>: como o arquivo é sobrescrito no mesmo endereço, a versão
    // na URL força WhatsApp/navegador a buscar a foto nova em vez da em cache.
    return `${publicUrlData.publicUrl}?v=${Date.now()}`;
  } catch (e) {
    console.error("Erro ao subir imagem no Supabase Storage:", e);
    return null;
  }
};

export const uploadBarberAvatarToSupabase = async (
  dataUrl: string,
  tenantId: string,
  barberId: string
): Promise<string | null> => {
  if (!isSupabaseConfigured) return null;
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const isPng = blob.type === "image/png";
    const fileExt = isPng ? "png" : "webp";
    const safeTenant = tenantId.replace(/[^a-zA-Z0-9]/g, "_");
    const safeBarber = barberId.replace(/[^a-zA-Z0-9_-]/g, "_");
    // Nome FIXO por especialista: trocar a foto sobrescreve a anterior (upsert: true)
    const filePath = `avatars/avatar_${safeTenant}_${safeBarber}.${fileExt}`;

    const { error } = await supabase.storage
      .from("clinic-logos")
      .upload(filePath, blob, {
        contentType: isPng ? "image/png" : "image/webp",
        upsert: true,
      });

    if (error) {
      console.warn("Upload de foto do especialista falhou:", error);
      return null;
    }

    const { data: publicUrlData } = supabase.storage
      .from("clinic-logos")
      .getPublicUrl(filePath);

    if (!publicUrlData?.publicUrl) return null;
    return `${publicUrlData.publicUrl}?v=${Date.now()}`;
  } catch (e) {
    console.error("Erro ao subir foto do especialista no Supabase Storage:", e);
    return null;
  }
};


// --- MASTER ADMIN ACTIONS ---
export const getAllBarberShops = async (): Promise<BarberShopProfile[]> => {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from("barber_shops")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((d: any) => ({
        tenantId: d.tenant_id,
        name: d.name,
        slug: d.slug || undefined,
        logoUrl: d.logo_url || undefined,
        createdAt: d.created_at,
        subscriptionPlan: d.subscription_plan || "mensal",
        subscriptionStatus: d.subscription_status || "expired",
        subscriptionExpiresAt: d.subscription_expires_at || undefined,
      }));
    } catch (e) {
      console.error("Erro ao buscar todas as clínicas:", e);
      return [];
    }
  }
  return [];
};

export const updateBarberShopSubscription = async (
  tenantId: string,
  plan: "mensal" | "trimestral" | "semestral" | "anual" | "master",
  status: "trial" | "active" | "expired",
  expiresAt: string | null
): Promise<boolean> => {
  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase
        .from("barber_shops")
        .update({
          subscription_plan: plan,
          subscription_status: status,
          subscription_expires_at: expiresAt,
        })
        .eq("tenant_id", tenantId);
      if (error) throw error;
      toast.success("Assinatura da clínica atualizada com sucesso!");
      return true;
    } catch (e) {
      console.error("Erro ao atualizar assinatura no Supabase:", e);
      toast.error("Erro ao salvar alterações no banco online.");
      return false;
    }
  }
  return false;
};

export const deleteBarberShop = async (tenantId: string): Promise<boolean> => {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc("delete_barber_shop_cascade", {
        target_tenant_id: tenantId,
      });
      if (error) throw error;
      toast.success("Clínica e todos os dados associados foram excluídos com sucesso!");
      return true;
    } catch (e) {
      console.error("Erro ao excluir clínica:", e);
      toast.error("Erro ao excluir clínica no servidor.");
      return false;
    }
  }
  return false;
};

