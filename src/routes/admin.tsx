import { useState, useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BarberGoLogo } from "../components/ui/logo";
import {
  Scissors,
  DollarSign,
  Users,
  CalendarCheck,
  TrendingUp,
  LogOut,
  Trash2,
  Edit2,
  Plus,
  Check,
  X,
  Search,
  Sliders,
  Calendar,
  Layers,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  UserCheck,
  Clock,
  RotateCcw,
  Copy,
  Lock,
  KeyRound,
  RefreshCw,
  Store,
  Upload,
  Image as ImageIcon,
  Link2,
} from "lucide-react";
import { updatePageMeta } from "../lib/meta";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { toast } from "sonner";
import {
  getCurrentUser,
  setCurrentUser,
  logout,
  getAppointments,
  addAppointment,
  getClients,
  getServices,
  getDashboardStats,
  calculateBarberMonthlyPerformance,
  getAppointmentDurationMinutes,
  isSlotAvailable,
  findClientConflict,
  sanitizeSlug,
  updateAppointmentStatus,
  deleteAppointment,
  addService,
  updateService,
  deleteService,
  Service,
  Appointment,
  Client,
  getBarbers,
  addBarber,
  updateBarber,
  deleteBarber,
  Barber,
  MAX_PROFESSIONALS,
  type PublicOccupiedSlot,
  resetLocalDB,
  addClient,
  updateClient,
  deleteClient,
  checkSubscriptionStatus,
  activateSubscription,
  getTenantConfig,
  getBarberShopProfile,
  updateBarberShopProfile,
  uploadLogoToSupabase,
  uploadBarberAvatarToSupabase,
  type BarberShopProfile,
  type SubscriptionCheck,
  DEFAULT_WORK_HOURS,
} from "../lib/db";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { MasterAdminPanel } from "../components/MasterAdminPanel";
import { InstallAppButton } from "../components/InstallAppButton";

const weekdaysList = [
  { label: "Dom", value: 0 },
  { label: "Seg", value: 1 },
  { label: "Ter", value: 2 },
  { label: "Qua", value: 3 },
  { label: "Qui", value: 4 },
  { label: "Sex", value: 5 },
  { label: "Sáb", value: 6 }
];

const hourOptions = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00"
];

// Helper compartilhado de compressão leve no navegador (WebP) para logo da clínica e fotos dos especialistas
const compressImageFile = (
  file: File,
  maxSize: number,
  quality: number,
  squareCrop = false
): Promise<Blob> => {
  return new Promise<Blob>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          return reject(new Error("Canvas context failed"));
        }

        if (squareCrop) {
          const side = Math.min(img.width, img.height);
          const sx = Math.floor((img.width - side) / 2);
          const sy = Math.floor((img.height - side) / 2);
          canvas.width = maxSize;
          canvas.height = maxSize;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
        } else {
          let { width, height } = img;
          if (width > height) {
            if (width > maxSize) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = Math.round((width * maxSize) / height);
              height = maxSize;
            }
          }
          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);
        }

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (blob) resolve(blob);
            else reject(new Error("Compression failed"));
          },
          "image/webp",
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Image load failed"));
    };
    img.src = objectUrl;
  });
};

const formatWhatsAppNumber = (phone: string): string => {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length >= 10 && digits.length <= 11 && !digits.startsWith("55")) {
    return `55${digits}`;
  }
  return digits;
};

const formatShortPhone = (phone: string): string => {
  let digits = (phone || "").replace(/\D/g, "");
  if (digits.length >= 12 && digits.startsWith("55")) {
    digits = digits.slice(2);
  }
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return phone;
};

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel da Clínica - DoctorCorpo GO" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const navigate = useNavigate();
  const [session, setSession] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"dashboard" | "agenda" | "clientes" | "servicos" | "barbeiros" | "perfil" | "master">("dashboard");
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);

  // Subscription management state
  const [subCheck, setSubCheck] = useState<SubscriptionCheck | null>(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"mensal" | "trimestral" | "semestral" | "anual">("mensal");

  const refreshSubscriptionStatus = () => {
    const check = checkSubscriptionStatus();
    setSubCheck(check);
  };

  const handleCopyPixKey = () => {
    try {
      navigator.clipboard.writeText("62993299120");
      toast.success("Chave Pix (Celular) copiada para a área de transferência!");
    } catch (e) {
      toast.error("Erro ao copiar. A chave é: 62993299120");
    }
  };

  // States for DB data
  const [stats, setStats] = useState<any>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);

  // States for Barber Shop Profile
  const [shopProfile, setShopProfile] = useState<BarberShopProfile | null>(null);
  const [shopName, setShopName] = useState("");
  const [shopSlug, setShopSlug] = useState("");
  const [shopLogoUrl, setShopLogoUrl] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Month selector for Bruto vs Líquido performance chart
  const [perfMonthDate, setPerfMonthDate] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  // Search filters
  const [clientSearch, setClientSearch] = useState("");
  const [agendaFilter, setAgendaFilter] = useState<"all" | "pending" | "completed" | "cancelled">("all");

  // Manual appointment (encaixe) form state
  const [showManualAptForm, setShowManualAptForm] = useState(false);
  const [manualSelectedClientId, setManualSelectedClientId] = useState("");
  const [manualClientName, setManualClientName] = useState("");
  const [manualClientPhone, setManualClientPhone] = useState("");
  const [manualServiceIds, setManualServiceIds] = useState<string[]>([]);
  const [manualBarberId, setManualBarberId] = useState("");
  const [manualDate, setManualDate] = useState("");
  const [manualTime, setManualTime] = useState("");
  const [savingManualApt, setSavingManualApt] = useState(false);

  // Edit/Add service form state
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [serviceName, setServiceName] = useState("");
  const [servicePrice, setServicePrice] = useState<number | string>("");
  const [serviceDuration, setServiceDuration] = useState<number | string>("");

  // Edit/Add barber form state
  const [showBarberForm, setShowBarberForm] = useState(false);
  const [editingBarber, setEditingBarber] = useState<Barber | null>(null);
  const [draftBarberId, setDraftBarberId] = useState("");
  const [barberName, setBarberName] = useState("");
  const [barberAvatar, setBarberAvatar] = useState("");
  const [barberPhone, setBarberPhone] = useState("");
  const [barberCommissionRate, setBarberCommissionRate] = useState<string>("100");
  const [uploadingBarberPhoto, setUploadingBarberPhoto] = useState(false);
  const [barberWorkDays, setBarberWorkDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [barberStartTime, setBarberStartTime] = useState("08:00");
  const [barberEndTime, setBarberEndTime] = useState("19:00");
  const [barberWorkHours, setBarberWorkHours] = useState<string[]>(DEFAULT_WORK_HOURS);
  const [barberBlockedDates, setBarberBlockedDates] = useState("");

  // Edit/Add client form state
  const [showClientForm, setShowClientForm] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");

  // Load session and data
  useEffect(() => {
    const checkAuth = async () => {
      if (isSupabaseConfigured) {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          navigate({ to: "/login" });
          return;
        }
        // Save session locally to support getCurrentUser() and getCurrentTenantId()
        setCurrentUser({
          role: "admin",
          name: session.user?.user_metadata?.name || "Administrador da Clínica",
          email: session.user?.email || "",
        });
        setSession(session.user);
      } else {
        const user = getCurrentUser();
        if (!user || user.role !== "admin") {
          navigate({ to: "/login" });
          return;
        }
        setSession(user);
      }
      await loadAllData();
      
      // Check subscription status
      const check = checkSubscriptionStatus();
      setSubCheck(check);

      setMounted(true);
    };

    checkAuth();
  }, [navigate]);

  // Periodic silent background refresh for appointments and stats every 10 seconds
  useEffect(() => {
    if (mounted) {
      const interval = setInterval(() => {
        loadAllData(true);
        refreshSubscriptionStatus();
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [mounted]);

  const loadAllData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const localUser = getCurrentUser();
      const sessionUser = isSupabaseConfigured ? (await supabase.auth.getSession()).data.session?.user?.email : null;
      const tenantEmail = sessionUser || localUser?.email || "default";

      const [a, c, svcs, barbs, prof] = await Promise.all([
        getAppointments(),
        getClients(),
        getServices(),
        getBarbers(),
        getBarberShopProfile(tenantEmail),
      ]);
      const s = await getDashboardStats(a, c, barbs);

      setStats(s);
      setAppointments(a);
      setClients(c);
      setServices(svcs);
      setBarbers(barbs);
      if (prof) {
        setShopProfile(prof);
        updatePageMeta(prof);
        if (!isSilent) {
          setShopName(prof.name);
          setShopSlug(prof.slug || "");
          setShopLogoUrl(prof.logoUrl || "");
        }
      }

      // Atualiza o status da assinatura na interface imediatamente
      refreshSubscriptionStatus();

      if (!isSilent) {
        toast.success("Dados atualizados com sucesso!");
      }
    } catch (e) {
      console.error("Erro ao carregar dados no admin:", e);
      if (!isSilent) toast.error("Erro ao sincronizar dados do servidor.");
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    logout();
    navigate({ to: "/" });
  };

  const handleResetData = async () => {
    if (confirm("ATENÇÃO: Isso irá apagar TODOS os agendamentos (pendentes, finalizados e cancelados) e o faturamento acumulado. Os especialistas, clientes cadastrados e procedimentos serão preservados. Deseja continuar?")) {
      await resetLocalDB();
      setTimeout(() => {
        window.location.reload();
      }, 800);
    }
  };

  // Appointment Actions
  const handleCompleteApt = async (id: string) => {
    setLoading(true);
    try {
      await updateAppointmentStatus(id, "completed");
      await loadAllData();
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  const handleCancelApt = async (id: string) => {
    if (confirm("Deseja realmente cancelar este agendamento?")) {
      setLoading(true);
      try {
        await updateAppointmentStatus(id, "cancelled");
        await loadAllData();
      } catch (e) {
        console.error(e);
        setLoading(false);
      }
    }
  };

  const handleDeleteApt = async (id: string) => {
    if (confirm("Deseja realmente apagar este agendamento permanentemente?")) {
      setLoading(true);
      try {
        await deleteAppointment(id);
        await loadAllData();
      } catch (e) {
        console.error(e);
        setLoading(false);
      }
    }
  };

  // Service Actions
  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceName.trim() || !servicePrice || !serviceDuration) {
      toast.error("Por favor, preencha todos os campos do serviço.");
      return;
    }

    const priceNum = Number(servicePrice);
    const durationNum = Number(serviceDuration);

    if (isNaN(priceNum) || priceNum <= 0) {
      toast.error("O preço deve ser um número positivo.");
      return;
    }
    if (isNaN(durationNum) || durationNum <= 0) {
      toast.error("A duração deve ser um número positivo de minutos.");
      return;
    }

    setLoading(true);
    try {
      if (editingService) {
        await updateService({
          ...editingService,
          name: serviceName,
          price: priceNum,
          duration: durationNum,
        });
        setEditingService(null);
      } else {
        await addService({
          name: serviceName,
          price: priceNum,
          duration: durationNum,
        });
      }

      // Reset Form
      setServiceName("");
      setServicePrice("");
      setServiceDuration("");
      setShowServiceForm(false);
      await loadAllData();
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  const handleEditServiceClick = (svc: Service) => {
    setEditingService(svc);
    setServiceName(svc.name);
    setServicePrice(svc.price);
    setServiceDuration(svc.duration);
    setShowServiceForm(true);
  };

  const handleDeleteServiceClick = async (id: string) => {
    if (confirm("Tem certeza que deseja excluir este serviço? Ele não aparecerá mais para agendamento.")) {
      setLoading(true);
      try {
        await deleteService(id);
        await loadAllData();
      } catch (e) {
        console.error(e);
        setLoading(false);
      }
    }
  };

  const handleBarberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barberName.trim()) {
      toast.error("Por favor, preencha o nome do especialista.");
      return;
    }

    const defaultAvatar = "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&h=150&fit=crop&crop=face";
    const avatarUrl = barberAvatar.trim() || defaultAvatar;
    const cleanPhone = barberPhone.replace(/\D/g, "");
    const rawCommission = Number(barberCommissionRate);
    const commissionRate = isNaN(rawCommission) ? 100 : Math.min(100, Math.max(0, rawCommission));

    const parsedBlocked = barberBlockedDates
      .split(",")
      .map((d) => d.trim())
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));

    // Check for conflicting appointments when editing an existing barber
    if (editingBarber) {
      const originalHours = editingBarber.workHours || DEFAULT_WORK_HOURS;
      const deselectedHours = originalHours.filter(h => !barberWorkHours.includes(h));
      
      if (deselectedHours.length > 0) {
        const todayStr = new Date().toISOString().split("T")[0];
        const conflictingApts = appointments.filter(apt => 
          apt.barberId === editingBarber.id &&
          apt.status !== "cancelled" &&
          apt.date >= todayStr &&
          deselectedHours.includes(apt.time)
        );

        if (conflictingApts.length > 0) {
          const aptDetails = conflictingApts.map(apt => {
            const formattedDate = new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR");
            return `- ${apt.clientName} no dia ${formattedDate} às ${apt.time}`;
          }).slice(0, 5).join("\n");
          
          const confirmMsg = `Atenção! Você está desativando horários que já possuem agendamentos ativos:\n\n${aptDetails}${conflictingApts.length > 5 ? `\n...e mais ${conflictingApts.length - 5} agendamento(s)` : ""}\n\nDeseja salvar as alterações mesmo assim? Lembre-se de avisar os clientes ou gerenciar os agendamentos na aba Agenda.`;
          
          if (!window.confirm(confirmMsg)) {
            return;
          }
        }
      }
    }

    setLoading(true);
    try {
      if (editingBarber) {
        await updateBarber({
          ...editingBarber,
          name: barberName,
          avatar: avatarUrl,
          phone: cleanPhone || undefined,
          commissionRate,
          workDays: barberWorkDays,
          startTime: barberStartTime,
          endTime: barberEndTime,
          blockedDates: parsedBlocked,
          workHours: barberWorkHours,
        });
        setEditingBarber(null);
      } else {
        if (barbers.length >= MAX_PROFESSIONALS) {
          toast.error(`Limite máximo de ${MAX_PROFESSIONALS} especialistas atingido! Se precisar de mais, entre em contato com o suporte.`);
          setLoading(false);
          return;
        }
        await addBarber({
          id: draftBarberId || `b_${Date.now()}`,
          name: barberName,
          avatar: avatarUrl,
          phone: cleanPhone || undefined,
          commissionRate,
          workDays: barberWorkDays,
          startTime: barberStartTime,
          endTime: barberEndTime,
          blockedDates: parsedBlocked,
          workHours: barberWorkHours,
        });
      }

      setDraftBarberId("");
      setBarberName("");
      setBarberAvatar("");
      setBarberPhone("");
      setBarberCommissionRate("100");
      setBarberWorkDays([1, 2, 3, 4, 5, 6]);
      setBarberStartTime("08:00");
      setBarberEndTime("19:00");
      setBarberWorkHours(DEFAULT_WORK_HOURS);
      setBarberBlockedDates("");
      setShowBarberForm(false);
      await loadAllData();
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  const handleEditBarberClick = (barber: Barber) => {
    setEditingBarber(barber);
    setDraftBarberId(barber.id);
    setBarberName(barber.name);
    setBarberAvatar(barber.avatar);
    setBarberPhone(barber.phone || "");
    setBarberCommissionRate(String(barber.commissionRate ?? 100));
    setBarberWorkDays(barber.workDays || [1, 2, 3, 4, 5, 6]);
    setBarberStartTime(barber.startTime || "08:00");
    setBarberEndTime(barber.endTime || "19:00");
    setBarberWorkHours(barber.workHours || DEFAULT_WORK_HOURS);
    setBarberBlockedDates((barber.blockedDates || []).join(", "));
    setShowBarberForm(true);
  };

  const handleManualAptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = manualClientPhone.replace(/\D/g, "");
    if (!manualClientName.trim() || cleanPhone.length < 10) {
      toast.error("Preencha o nome e um WhatsApp válido com DDD.");
      return;
    }
    const chosenServices = services.filter((s) => manualServiceIds.includes(s.id));
    const chosenBarber = barbers.find((b) => b.id === manualBarberId);
    if (chosenServices.length === 0 || !chosenBarber || !manualDate || !manualTime) {
      toast.error("Selecione ao menos um procedimento, especialista, data e horário.");
      return;
    }

    const totalPrice = chosenServices.reduce((sum, s) => sum + (Number(s.price) || 0), 0);
    const combinedIds = chosenServices.map((s) => s.id).join(",");
    const combinedNames = chosenServices.map((s) => s.name).join(" + ");

    setSavingManualApt(true);
    try {
      await addAppointment({
        clientId: manualSelectedClientId || `c_${cleanPhone}`,
        clientName: manualClientName.trim(),
        clientPhone: cleanPhone,
        serviceId: combinedIds,
        serviceName: combinedNames,
        price: totalPrice,
        barberId: chosenBarber.id,
        barberName: chosenBarber.name,
        date: manualDate,
        time: manualTime,
      });

      setManualSelectedClientId("");
      setManualClientName("");
      setManualClientPhone("");
      setManualServiceIds([]);
      setManualTime("");
      setShowManualAptForm(false);
      await loadAllData();
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Erro ao registrar agendamento.");
    } finally {
      setSavingManualApt(false);
    }
  };

  const handleDeleteBarberClick = async (id: string) => {
    if (confirm("Tem certeza que deseja remover este profissional?")) {
      setLoading(true);
      try {
        await deleteBarber(id);
        await loadAllData();
      } catch (e) {
        console.error(e);
        setLoading(false);
      }
    }
  };

  // Client Actions
  const handleClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientPhone.trim()) {
      toast.error("Por favor, preencha o nome e o celular do cliente.");
      return;
    }

    const cleanPhone = clientPhone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      toast.error("Por favor, preencha um número de celular válido com DDD.");
      return;
    }

    setLoading(true);
    try {
      if (editingClient) {
        await updateClient({
          ...editingClient,
          name: clientName,
          phone: cleanPhone,
          email: clientEmail.trim() || undefined,
        });
        setEditingClient(null);
      } else {
        await addClient(clientName, cleanPhone, clientEmail.trim() || undefined);
      }

      // Reset Form
      setClientName("");
      setClientPhone("");
      setClientEmail("");
      setShowClientForm(false);
      await loadAllData();
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  const handleEditClientClick = (cli: Client) => {
    setEditingClient(cli);
    setClientName(cli.name);
    setClientPhone(cli.phone);
    setClientEmail(cli.email || "");
    setShowClientForm(true);
  };

  const handleDeleteClientClick = async (id: string) => {
    if (confirm("Tem certeza que deseja excluir este cliente do cadastro?")) {
      setLoading(true);
      try {
        await deleteClient(id);
        await loadAllData();
      } catch (e) {
        console.error(e);
        setLoading(false);
      }
    }
  };

  const handleToggleServiceActive = async (svc: Service) => {
    setLoading(true);
    try {
      const updated = { ...svc, isActive: svc.isActive === false ? true : false };
      await updateService(updated);
      await loadAllData();
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(price);
  };

  const getClientReminderLink = (apt: Appointment) => {
    let cleanPhone = apt.clientPhone.replace(/\D/g, "");
    if (cleanPhone.length >= 10 && cleanPhone.length <= 11 && !cleanPhone.startsWith("55")) {
      cleanPhone = "55" + cleanPhone;
    }
    
    const dateStr = new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR");
    const nameToUse = shopName ? shopName.toUpperCase() : "NOSSA CLÍNICA";
    const message = `Olá, ${apt.clientName}! Passando para lembrar do seu agendamento na clínica *${nameToUse}*:\n\n` +
      `💇 *Procedimento:* ${apt.serviceName}\n` +
      `📅 *Data:* ${dateStr}\n` +
      `⏰ *Horário:* ${apt.time}\n` +
      `⚕️ *Profissional:* ${apt.barberName}\n\n` +
      `Confirmado? Te esperamos lá!`;
      
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  };

  const formatDuration = (mins: number) => {
    if (mins >= 60) {
      const hrs = Math.floor(mins / 60);
      const rem = mins % 60;
      return `${String(hrs).padStart(2, "0")}:${String(rem).padStart(2, "0")} h`;
    }
    return `${mins} min`;
  };

  // Filters for client list
  const filteredClients = clients.filter(
    (c) =>
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.phone.includes(clientSearch)
  );

  // Filters for agenda list
  const getLocalTodayStr = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  const todayStr = mounted ? getLocalTodayStr() : "";
  const filteredAppointments = appointments
    .filter((apt) => {
      if (agendaFilter === "all") return true;
      return apt.status === agendaFilter;
    })
    .sort((a, b) => {
      if (agendaFilter === "pending") {
        // Agendados: ordem cronológica crescente (mais próximo/antigo primeiro)
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;
        return a.time.localeCompare(b.time);
      } else if (agendaFilter === "completed" || agendaFilter === "cancelled") {
        // Realizados ou Cancelados: ordem cronológica decrescente (mais recente primeiro)
        const dateCompare = b.date.localeCompare(a.date);
        if (dateCompare !== 0) return dateCompare;
        return b.time.localeCompare(a.time);
      } else {
        // Todos: agrupa por status (pendente > realizado > cancelado) e ordena internamente
        const getStatusPriority = (status: string) => {
          if (status === "pending") return 1;
          if (status === "completed") return 2;
          if (status === "cancelled") return 3;
          return 4;
        };

        const priorityA = getStatusPriority(a.status);
        const priorityB = getStatusPriority(b.status);

        if (priorityA !== priorityB) {
          return priorityA - priorityB;
        }

        if (a.status === "pending") {
          // Dentro dos pendentes: crescente (mais próximo primeiro)
          const dateCompare = a.date.localeCompare(b.date);
          if (dateCompare !== 0) return dateCompare;
          return a.time.localeCompare(b.time);
        } else {
          // Dentro dos realizados/cancelados: decrescente (mais recente primeiro)
          const dateCompare = b.date.localeCompare(a.date);
          if (dateCompare !== 0) return dateCompare;
          return b.time.localeCompare(a.time);
        }
      }
    });

  // Today's appointments only
  const todaysAppointments = appointments.filter(
    (apt) => apt.date === todayStr && apt.status === "pending"
  );

  // Total pending appointments
  const totalPendingAppointments = appointments.filter(
    (apt) => apt.status === "pending"
  );

  if (!session || !stats) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500" />
      </div>
    );
  }

  const isMasterAdmin = session?.email === "gleidmircristino@hotmail.com";

  // Identificador público da clínica para compartilhamento (slug amigável ou prefixo do e-mail)
  const publicTenantSlug = shopProfile?.slug?.trim() || (session?.email ? session.email.split("@")[0] : "default");
  const getClientShareUrl = (useFreshTimestamp = false) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://doctorcorpogo.netlify.app";
    if (useFreshTimestamp) {
      return `${origin}/client?t=${encodeURIComponent(publicTenantSlug)}&v=${Date.now()}`;
    }
    const cleanLogo = shopLogoUrl ? shopLogoUrl.replace(/[^a-zA-Z0-9]/g, "").slice(-8) : "";
    const logoVersion = cleanLogo ? `&v=${cleanLogo}` : "";
    return `${origin}/client?t=${encodeURIComponent(publicTenantSlug)}${logoVersion}`;
  };

  // Fechamento mensal real por especialista (Bruto x Líquido)
  const monthlyPerf = calculateBarberMonthlyPerformance(
    appointments,
    barbers,
    perfMonthDate.year,
    perfMonthDate.month
  );

  const handlePrevPerfMonth = () => {
    setPerfMonthDate((prev) =>
      prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 }
    );
  };

  const handleNextPerfMonth = () => {
    setPerfMonthDate((prev) =>
      prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 }
    );
  };

  if (subCheck?.status === "expired" && !isMasterAdmin) {
    const planType = !subCheck?.plan || (subCheck.plan as string) === "gratuito" ? "gratuito" :
      subCheck.plan === "mensal" ? "mensal" :
      subCheck.plan === "trimestral" ? "trimestral" :
      subCheck.plan === "semestral" ? "semestral" :
      subCheck.plan === "anual" ? "anual" :
      (subCheck.plan as string);

    return (
      <div className="min-h-screen bg-zinc-950 text-white antialiased flex flex-col justify-between relative">
        {/* Top Header */}
        <header className="border-b border-zinc-900 bg-zinc-950 sticky top-0 z-40 pt-[calc(28px+env(safe-area-inset-top,0px))] sm:pt-4 pb-3">
          <div className="mx-auto max-w-7xl flex items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <BarberGoLogo className="w-10 h-10 shrink-0 animate-pulse" />
              <div className="min-w-0">
                <span className="text-base font-extrabold tracking-tight block truncate">DoctorCorpo <span className="text-[#39ff14]">GO</span></span>
                <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block truncate">Conta Inativa</span>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4 shrink-0">
              <button
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-red-400 px-3 sm:px-4 py-2 text-xs font-bold border border-zinc-800 transition-colors cursor-pointer"
                title="Sair"
              >
                <LogOut className="h-4 w-4 shrink-0" /> <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          </div>
        </header>

        {/* Block Body */}
        <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-8 flex flex-col justify-center">
          <div className="text-center max-w-2xl mx-auto mb-8 animate-fade-in">
            <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-[#39ff14]/10 text-[#39ff14] border border-[#39ff14]/20 mb-4 animate-bounce">
              <Lock className="h-8 w-8" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-black uppercase">
              Plano Encerrado
            </h1>
            <p className="text-zinc-300 text-sm mt-3 leading-relaxed max-w-md mx-auto font-medium">
              Seu plano <span className="font-extrabold text-[#39ff14] uppercase">{planType}</span> encerrou, entre em contato com o ADM do aplicativo e regularise um novo plano.
            </p>
            <div className="mt-6">
              <a
                href={`https://wa.me/5562993299120?text=${encodeURIComponent(
                  `Olá Gleidmir! Meu plano *${planType?.toUpperCase()}* no DoctorCorpo GO encerrou e gostaria de regularizar meu acesso.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3.5 text-xs font-black transition-all shadow-lg shadow-emerald-600/15 cursor-pointer active:scale-95 uppercase tracking-wider"
              >
                <WhatsAppIcon className="h-4 w-4 fill-current shrink-0" /> Falar com o ADM (62) 99329-9120
              </a>
            </div>
          </div>

          <SubscriptionSection
            selectedPlan={selectedPlan}
            setSelectedPlan={setSelectedPlan}
            handleCopyPixKey={handleCopyPixKey}
            shopName={shopName}
          />
        </main>

        {/* Footer */}
        <footer className="py-4 text-center text-[10px] text-zinc-600 border-t border-zinc-900 bg-zinc-950">
          Painel de Gerenciamento DoctorCorpo GO — Todos os direitos reservados.
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white antialiased flex flex-col justify-between relative">
      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-[1px] flex items-center justify-center z-50">
          <div className="bg-zinc-900 ring-1 ring-zinc-800 rounded-2xl p-4 flex items-center gap-3 shadow-2xl">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-amber-500" />
            <span className="text-xs text-zinc-300 font-semibold">Atualizando...</span>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="border-b border-zinc-900 bg-zinc-950 sticky top-0 z-40 pt-[calc(28px+env(safe-area-inset-top,0px))] sm:pt-4 pb-3">
        <div className="mx-auto max-w-7xl flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/logo.png" alt="DoctorCorpo GO" className="w-9 h-9 object-contain shrink-0 rounded-lg" />
            <div className="min-w-0">
              <span className="text-base font-extrabold tracking-tight block truncate">DoctorCorpo <span className="text-amber-500">GO</span></span>
              <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block truncate">Painel da Clínica</span>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 ring-1 ring-emerald-500/30">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-semibold text-emerald-300">Caixa Aberto</span>
            </div>
            <InstallAppButton clinicName={shopProfile?.name} />
            <button
              onClick={() => loadAllData(false)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-950/40 border border-amber-500/50 hover:bg-amber-600 hover:border-amber-400 text-amber-400 hover:text-white px-3 sm:px-4 py-2 text-xs font-black transition-all cursor-pointer shadow-lg shadow-amber-500/5 hover:shadow-amber-500/20 active:scale-95 disabled:opacity-50"
              title="Atualizar Dados"
            >
              <RefreshCw className={`h-4 w-4 shrink-0 ${loading ? 'animate-spin' : ''}`} /> <span className="hidden sm:inline">Atualizar</span>
            </button>
            <button
              onClick={handleResetData}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white px-3 sm:px-4 py-2 text-xs font-bold border border-red-500/20 hover:border-transparent transition-all cursor-pointer"
              title="Resetar Banco de Dados Local"
            >
              <RotateCcw className="h-4 w-4 shrink-0" /> <span className="hidden sm:inline">Resetar Dados</span>
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-950/30 border border-red-500/50 hover:bg-red-650 hover:border-red-500 text-red-400 hover:text-white px-3 sm:px-4 py-2 text-xs font-black transition-all cursor-pointer shadow-lg shadow-red-500/5 hover:shadow-red-500/20 active:scale-95"
              title="Sair"
            >
              <LogOut className="h-4 w-4 shrink-0" /> <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Banner de Status de Assinatura */}
      {subCheck && (subCheck.status === "trial" || subCheck.status === "active") && (
        <div className={`border-b py-2.5 px-4 text-center animate-in slide-in-from-top duration-300 ${
          subCheck.status === "trial"
            ? "bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-amber-500/20 border-amber-500/30"
            : "bg-gradient-to-r from-emerald-500/20 via-emerald-500/10 to-emerald-500/20 border-emerald-500/30"
        }`}>
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-2.5 text-xs">
            <span className={`font-semibold ${subCheck.status === "trial" ? "text-amber-300" : "text-emerald-300"}`}>
              {subCheck.status === "trial" ? (
                `Você está no período de teste grátis (restam ${subCheck.daysLeft} ${subCheck.daysLeft === 1 ? 'dia' : 'dias'}).`
              ) : subCheck.plan === "master" ? (
                "Seu plano é VIP / Vitalício (Acesso permanente)."
              ) : (
                `Seu plano é ${subCheck.plan ? subCheck.plan.charAt(0).toUpperCase() + subCheck.plan.slice(1) : ''} (restam ${subCheck.daysLeft} ${subCheck.daysLeft === 1 ? 'dia' : 'dias'}).`
              )}
            </span>
            {subCheck.status === "trial" && (
              <button
                onClick={() => setShowSubscriptionModal(true)}
                className="rounded-full bg-amber-500 text-zinc-950 px-4 py-1 font-extrabold text-[10px] hover:bg-amber-400 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-md shadow-amber-500/15"
              >
                Assinar um Plano
              </button>
            )}
            {subCheck.status === "active" && subCheck.plan !== "master" && (
              <button
                onClick={() => setShowSubscriptionModal(true)}
                className="rounded-full bg-emerald-500 text-zinc-950 px-4 py-1 font-extrabold text-[10px] hover:bg-emerald-400 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-md shadow-emerald-500/15"
              >
                Renovar / Alterar Plano
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="flex-1 mx-auto w-full max-w-7xl px-6 py-6 grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* Navigation Sidebar */}
        <aside className="lg:col-span-1 space-y-2">
          {[
            { id: "dashboard" as const, label: "Dashboard", icon: Sliders },
            { id: "agenda" as const, label: "Agenda / Agendamentos", icon: Calendar, badge: totalPendingAppointments.length },
            { id: "clientes" as const, label: "Clientes Cadastrados", icon: Users },
            { id: "servicos" as const, label: "Gerenciar Procedimentos", icon: Layers },
            { id: "barbeiros" as const, label: "Gerenciar Especialistas", icon: Users },
            { id: "perfil" as const, label: "Minha Clínica", icon: Store },
            ...(session?.email === "gleidmircristino@hotmail.com"
              ? [{ id: "master" as const, label: "Adm Master", icon: UserCheck }]
              : []),
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center justify-between rounded-xl px-4 py-3 text-xs font-bold transition-all border ${
                activeTab === tab.id
                  ? "bg-emerald-gradient text-zinc-950 border-transparent shadow-lg glow-emerald-sm font-black"
                  : "bg-zinc-900/40 text-zinc-400 border-amber-500/15 shadow-[0_0_10px_rgba(20,184,166,0.06)] hover:text-white hover:bg-zinc-800/60 hover:border-amber-500/30 hover:shadow-[0_0_12px_rgba(20,184,166,0.12)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <tab.icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </div>
              {tab.badge && tab.badge > 0 ? (
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                  activeTab === tab.id ? "bg-zinc-950 text-amber-500" : "bg-amber-500/20 text-amber-400"
                }`}>
                  {tab.badge}
                </span>
              ) : null}
            </button>
          ))}
        </aside>

        {/* Content Section */}
        <main className="lg:col-span-4 space-y-6">
          
          {/* TAB 1: DASHBOARD */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              
              {/* Link de Agendamento Card */}
              <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-zinc-900 border border-amber-500/20 rounded-2xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-left">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-500">Seu Link de Agendamento Online</h3>
                  <p className="text-xs text-zinc-300">
                    Compartilhe este link com seus clientes nas redes sociais ou WhatsApp para que eles agendem sozinhos:
                  </p>
                  <p className="text-[11px] font-mono text-zinc-500 mt-1 select-all break-all">
                    {typeof window !== "undefined" ? getClientShareUrl(false) : ""}
                  </p>
                  {!shopProfile?.slug && (
                    <p className="text-[10px] text-zinc-500">
                      Dica: você pode criar um link amigável personalizado sem expor seu e-mail na aba <strong className="text-amber-400">Minha Clínica</strong>.
                    </p>
                  )}
                </div>
                <div className="flex gap-2 w-full md:w-auto shrink-0">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(getClientShareUrl(false));
                      toast.success("Link de agendamento copiado com sucesso!");
                    }}
                    className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 px-4 py-2.5 text-xs font-bold transition-all shadow shadow-amber-500/10 cursor-pointer active:scale-95"
                  >
                    <Copy className="h-4 w-4" /> Copiar Link
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      shopName
                        ? `Olá! Agende sua avaliação na clínica: *${shopName.toUpperCase()}* online pelo link: ${getClientShareUrl(true)}`
                        : `Olá! Agende sua avaliação na nossa clínica online pelo link: ${getClientShareUrl(true)}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-green-600 hover:bg-green-500 text-white px-4 py-2.5 text-xs font-bold transition-all shadow shadow-green-500/10 cursor-pointer active:scale-95"
                  >
                    <WhatsAppIcon className="h-4 w-4 shrink-0" /> Divulgar
                  </a>
                </div>
              </div>

              {/* KPIs Row */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {[
                  { label: "Faturamento Hoje", value: formatPrice(stats.dailyEarnings), icon: DollarSign, trend: "Diário", color: "text-emerald-400" },
                  { label: "Faturamento Semanal", value: formatPrice(stats.weeklyEarnings), icon: TrendingUp, trend: "Últimos 7 dias", color: "text-amber-400" },
                  { label: "Faturamento Mensal", value: formatPrice(stats.monthlyEarnings), icon: DollarSign, trend: "Mês Corrente", color: "text-sky-400" },
                  { label: "Faturamento Anual", value: formatPrice(stats.yearlyEarnings), icon: TrendingUp, trend: "Ano Corrente", color: "text-indigo-400" },
                  { label: "Clientes Cadastrados", value: stats.registeredClients, icon: Users, trend: "Total histórico", color: "text-purple-400" },
                  { label: "Serviços Realizados", value: stats.completedServices, icon: CalendarCheck, trend: "Finalizados", color: "text-pink-400" },
                ].map((kpi) => (
                  <div key={kpi.label} className="glass-card rounded-2xl p-5 hover:scale-[1.02] hover:glow-emerald-sm transition-all duration-300 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">{kpi.label}</span>
                      <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
                    </div>
                    <div className="mt-4">
                      <p className="text-xl font-extrabold text-white tracking-tight">{kpi.value}</p>
                      <p className="text-[9px] text-zinc-500 font-semibold mt-1 uppercase">{kpi.trend}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts Grid */}
              {mounted && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 min-w-0 overflow-hidden">
                  
                  {/* Revenue History Chart */}
                  <div className="glass-card rounded-2xl p-5 min-w-0 overflow-hidden hover:glow-emerald-sm transition-all duration-300">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4">Evolução do Faturamento (Histórico 12 Meses)</h3>
                    <div className="h-64 min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={stats.monthlyHistory} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorFaturamento" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                          <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} />
                          <YAxis stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                          <Tooltip
                            contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "12px", fontSize: "11px" }}
                            labelClassName="font-bold text-white"
                          />
                          <Area type="monotone" dataKey="faturamento" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#colorFaturamento)" name="Faturamento (R$)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Barber Performance Chart (Bruto vs Líquido - Fechamento Mensal Real) */}
                  <div className="glass-card rounded-2xl p-5 min-w-0 overflow-hidden hover:glow-emerald-sm transition-all duration-300 flex flex-col justify-between">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                          Desempenho por Especialista (Bruto vs Líquido)
                        </h3>
                        <p className="text-[10px] text-zinc-500 font-semibold mt-0.5">
                          Fechamento: {monthlyPerf.startDateLabel} a {monthlyPerf.endDateLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 self-start sm:self-center bg-zinc-950/90 border border-zinc-800 rounded-xl px-2 py-1">
                        <button
                          type="button"
                          onClick={handlePrevPerfMonth}
                          className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                          title="Mês anterior"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-[11px] font-black text-amber-400 min-w-[68px] text-center uppercase">
                          {monthlyPerf.shortMonthLabel}
                        </span>
                        <button
                          type="button"
                          onClick={handleNextPerfMonth}
                          className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                          title="Próximo mês"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-[10px] font-bold mb-2">
                      <span className="inline-flex items-center gap-1.5 text-amber-400">
                        <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
                        Bruto (Produzido)
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-emerald-400">
                        <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                        Líquido (A Receber)
                      </span>
                    </div>

                    <div className="h-56 min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={monthlyPerf.items} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                          <XAxis dataKey="name" stroke="#71717a" fontSize={9} tickLine={false} interval={0} />
                          <YAxis stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                          <Tooltip
                            contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "12px", fontSize: "11px" }}
                            labelClassName="font-bold text-white"
                            formatter={(value: any, name: any) => [formatPrice(Number(value) || 0), name]}
                          />
                          <Bar dataKey="bruto" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Bruto (Produzido)" />
                          <Bar dataKey="liquido" fill="#10b981" radius={[4, 4, 0, 0]} name="Líquido (A Receber)" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Resumo por especialista + totais do mês */}
                    <div className="mt-4 pt-3 border-t border-zinc-800/80 space-y-2">
                      {monthlyPerf.items.length > 0 && (
                        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                          {monthlyPerf.items.map((item) => (
                            <div
                              key={item.barberId}
                              className="flex items-center justify-between gap-2 text-[11px] bg-zinc-950/60 border border-zinc-800/60 rounded-lg px-2.5 py-1.5"
                            >
                              <div className="min-w-0 flex items-center gap-1.5">
                                <span className="font-bold text-white truncate">{item.name}</span>
                                <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[9px] font-black text-emerald-400 shrink-0">
                                  {item.commissionRate}%
                                </span>
                              </div>
                              <div className="text-right shrink-0 font-mono text-[10px]">
                                <span className="text-amber-400 font-bold">{formatPrice(item.bruto)}</span>
                                <span className="text-zinc-500 mx-1">→</span>
                                <span className="text-emerald-400 font-black">{formatPrice(item.liquido)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div className="rounded-xl bg-zinc-950/80 border border-amber-500/20 p-2 text-center">
                          <span className="text-[9px] font-bold uppercase text-zinc-500 block">Bruto Mês</span>
                          <span className="text-xs font-black text-amber-400">{formatPrice(monthlyPerf.totalBruto)}</span>
                        </div>
                        <div className="rounded-xl bg-zinc-950/80 border border-emerald-500/20 p-2 text-center">
                          <span className="text-[9px] font-bold uppercase text-zinc-500 block">Pagar Equipe</span>
                          <span className="text-xs font-black text-emerald-400">{formatPrice(monthlyPerf.totalLiquido)}</span>
                        </div>
                        <div className="rounded-xl bg-zinc-950/80 border border-sky-500/20 p-2 text-center">
                          <span className="text-[9px] font-bold uppercase text-zinc-500 block">Fica Clínica</span>
                          <span className="text-xs font-black text-sky-400">{formatPrice(monthlyPerf.totalClinica)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* Service Popularity Grid */}
              <div className="glass-card rounded-2xl p-5 hover:glow-emerald-sm transition-all duration-300">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4">Serviços Mais Procurados (Top 5)</h3>
                <div className="space-y-3">
                  {stats.servicePopularity.map((svc: any, idx: number) => {
                    const maxVal = stats.servicePopularity[0]?.valor || 1;
                    const pct = (svc.valor / maxVal) * 100;
                    return (
                      <div key={svc.name} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-white">{idx + 1}. {svc.name}</span>
                          <span className="text-amber-400">{svc.valor} atendimentos</span>
                        </div>
                        <div className="h-2 rounded-full bg-zinc-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {stats.servicePopularity.length === 0 && (
                    <p className="text-center text-xs text-zinc-600">Nenhum atendimento realizado ainda.</p>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: AGENDA / APPOINTMENTS */}
          {activeTab === "agenda" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-card rounded-2xl p-4">
                <div>
                  <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Controle de Horários</h2>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Gerencie os atendimentos agendados pelos clientes ou faça encaixes manuais.</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!showManualAptForm && (
                    <button
                      type="button"
                      onClick={() => {
                        setManualSelectedClientId("");
                        setManualClientName("");
                        setManualClientPhone("");
                        const firstActive = services.find((s) => s.isActive !== false)?.id;
                        setManualServiceIds(firstActive ? [firstActive] : []);
                        setManualBarberId(barbers[0]?.id || "");
                        setManualDate(todayStr || getLocalTodayStr());
                        setManualTime("");
                        setShowManualAptForm(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 px-3.5 py-2 text-xs font-black transition-all shadow shadow-amber-500/10 cursor-pointer active:scale-95"
                    >
                      <Plus className="h-4 w-4" /> Novo Agendamento
                    </button>
                  )}

                  {/* Filter Selector */}
                  <div className="flex gap-1.5 rounded-lg bg-zinc-950 p-1 ring-1 ring-zinc-800">
                    {[
                      { id: "all" as const, label: "Todos" },
                      { id: "pending" as const, label: "Agendados" },
                      { id: "completed" as const, label: "Realizados" },
                      { id: "cancelled" as const, label: "Cancelados" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setAgendaFilter(f.id)}
                        className={`rounded px-2.5 py-1.5 text-[10px] font-black transition-all cursor-pointer ${
                          agendaFilter === f.id ? "bg-emerald-gradient text-zinc-950 font-bold shadow-md glow-emerald-sm" : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Manual Appointment (Encaixe) Form */}
              {showManualAptForm && (() => {
                const chosenServices = services.filter((s) => manualServiceIds.includes(s.id));
                const chosenBarber = barbers.find((b) => b.id === manualBarberId);
                const requestedDuration =
                  chosenServices.length > 0
                    ? chosenServices.reduce((sum, s) => sum + (Number(s.duration) || 30), 0)
                    : 30;
                const manualTotalPrice = chosenServices.reduce((sum, s) => sum + (Number(s.price) || 0), 0);
                const barberHours =
                  chosenBarber?.workHours && chosenBarber.workHours.length > 0
                    ? chosenBarber.workHours
                    : DEFAULT_WORK_HOURS;
                const occupiedForDate: PublicOccupiedSlot[] = appointments
                  .filter((a) => a.status !== "cancelled" && a.date === manualDate)
                  .map((a) => ({
                    barberId: a.barberId,
                    date: a.date,
                    time: a.time,
                    duration: getAppointmentDurationMinutes(a, services),
                  }));

                return (
                  <form
                    onSubmit={handleManualAptSubmit}
                    className="glass-card border border-amber-500/20 shadow-lg shadow-amber-500/5 rounded-2xl p-5 space-y-4 animate-in fade-in slide-in-from-top-3 duration-200"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Novo Agendamento Manual (Encaixe)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowManualAptForm(false)}
                        className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Cliente Cadastrado (Opcional)
                        </label>
                        <select
                          value={manualSelectedClientId}
                          onChange={(e) => {
                            const cid = e.target.value;
                            setManualSelectedClientId(cid);
                            const found = clients.find((c) => c.id === cid);
                            if (found) {
                              setManualClientName(found.name);
                              setManualClientPhone(found.phone);
                            }
                          }}
                          className="w-full rounded-xl bg-zinc-950 mt-1.5 px-3 py-3 text-xs text-white ring-2 ring-amber-500/50 focus:ring-amber-400 focus:outline-none"
                        >
                          <option value="">— Digitar novo cliente —</option>
                          {clients.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.phone})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Nome do Cliente
                        </label>
                        <input
                          type="text"
                          required
                          value={manualClientName}
                          onChange={(e) => {
                            setManualClientName(e.target.value);
                            setManualSelectedClientId("");
                          }}
                          placeholder="Ex: Maria Souza"
                          className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-amber-300 placeholder:text-zinc-600 ring-2 ring-amber-500/50 focus:ring-amber-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          WhatsApp (com DDD)
                        </label>
                        <input
                          type="tel"
                          required
                          value={manualClientPhone}
                          onChange={(e) => {
                            setManualClientPhone(e.target.value.replace(/\D/g, ""));
                            setManualSelectedClientId("");
                            setManualTime("");
                          }}
                          placeholder="Ex: 62999998888"
                          className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-amber-300 placeholder:text-zinc-600 ring-2 ring-amber-500/50 focus:ring-amber-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Procedimentos (selecione 1 ou mais)
                        </label>
                        {chosenServices.length > 0 && (
                          <span className="text-[10px] font-bold text-sky-400">
                            Total: {formatPrice(manualTotalPrice)} • {formatDuration(requestedDuration)}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 rounded-xl bg-zinc-950 ring-2 ring-amber-500/30">
                        {services
                          .filter((s) => s.isActive !== false)
                          .map((s) => {
                            const selected = manualServiceIds.includes(s.id);
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => {
                                  setManualServiceIds((prev) =>
                                    prev.includes(s.id) ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                                  );
                                  setManualTime("");
                                }}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold border transition-all cursor-pointer ${
                                  selected
                                    ? "bg-amber-500 text-zinc-950 border-amber-400 shadow-sm"
                                    : "bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-amber-500/40"
                                }`}
                              >
                                {selected && <Check className="h-3 w-3 stroke-[3]" />}
                                <span>{s.name}</span>
                                <span className="opacity-75 text-[10px]">({formatDuration(s.duration)})</span>
                              </button>
                            );
                          })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Especialista
                        </label>
                        <select
                          required
                          value={manualBarberId}
                          onChange={(e) => {
                            setManualBarberId(e.target.value);
                            setManualTime("");
                          }}
                          className="w-full rounded-xl bg-zinc-950 mt-1.5 px-3 py-3 text-xs text-white ring-2 ring-amber-500/50 focus:ring-amber-400 focus:outline-none"
                        >
                          <option value="">Selecione...</option>
                          {barbers.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Data
                        </label>
                        <input
                          type="date"
                          required
                          value={manualDate}
                          onChange={(e) => {
                            setManualDate(e.target.value);
                            setManualTime("");
                          }}
                          className="w-full rounded-xl bg-zinc-950 mt-1.5 px-3 py-3 text-xs text-white ring-2 ring-amber-500/50 focus:ring-amber-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Horário
                        </label>
                        <select
                          required
                          value={manualTime}
                          onChange={(e) => setManualTime(e.target.value)}
                          className="w-full rounded-xl bg-zinc-950 mt-1.5 px-3 py-3 text-xs text-white ring-2 ring-amber-500/50 focus:ring-amber-400 focus:outline-none"
                        >
                          <option value="">Escolha o horário...</option>
                          {barberHours.map((h) => {
                            const barberOk =
                              !manualBarberId ||
                              !manualDate ||
                              isSlotAvailable(h, requestedDuration, manualBarberId, manualDate, occupiedForDate);
                            const clientConflict =
                              manualClientPhone.replace(/\D/g, "").length >= 10 && manualDate
                                ? findClientConflict(
                                    manualClientPhone,
                                    manualDate,
                                    h,
                                    requestedDuration,
                                    appointments,
                                    services
                                  )
                                : null;
                            const disabled = !barberOk || !!clientConflict;
                            const suffix = clientConflict
                              ? ` (Cliente já tem com ${clientConflict.barberName})`
                              : !barberOk
                                ? " (Ocupado)"
                                : "";
                            return (
                              <option key={h} value={h} disabled={disabled}>
                                {h}
                                {suffix}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowManualAptForm(false)}
                        className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={savingManualApt}
                        className="rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 px-6 py-2.5 text-xs font-black transition-all shadow shadow-amber-500/10 cursor-pointer active:scale-95 disabled:opacity-50"
                      >
                        {savingManualApt ? "Agendando..." : "Confirmar Agendamento"}
                      </button>
                    </div>
                  </form>
                );
              })()}

              {/* Appointments List */}
              <div className="space-y-3">
                {filteredAppointments.length === 0 ? (
                  <div className="text-center py-12 rounded-2xl bg-zinc-900/40 border border-zinc-900 p-6">
                    <p className="text-xs text-zinc-600">Nenhum agendamento correspondente encontrado.</p>
                  </div>
                ) : (
                  filteredAppointments.slice(0, 100).map((apt) => (
                    <div
                      key={apt.id}
                      className="glass-card hover:scale-[1.01] hover:glow-emerald-sm rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-950 border border-zinc-800 text-amber-500">
                          <Calendar className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-black text-white">{apt.clientName}</h4>
                            <a
                              href={`https://wa.me/${formatWhatsAppNumber(apt.clientPhone)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-zinc-500 hover:text-green-400 transition-colors font-mono"
                            >
                              ({formatShortPhone(apt.clientPhone)})
                            </a>
                          </div>
                          <p className="text-xs text-zinc-300 font-semibold mt-1">
                            {apt.serviceName} • <span className="text-zinc-500">com {apt.barberName}</span>
                          </p>
                          <p className="text-[10px] text-zinc-500 font-bold mt-1">
                            Data: {new Date(apt.date + "T12:00:00").toLocaleDateString("pt-BR")} às{" "}
                            <span className="text-amber-400 font-black">{apt.time}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-3 border-t md:border-0 border-zinc-800 pt-3 md:pt-0">
                        {/* Price */}
                        <div className="text-left md:text-right">
                          <span className="text-[9px] text-zinc-500 uppercase font-bold block">Valor</span>
                          <span className="text-xs font-black text-sky-400 block">{formatPrice(apt.price)}</span>
                        </div>

                        {/* Status / Controls */}
                        <div className="flex items-center gap-2">
                          {apt.status === "completed" && (
                            <span className="rounded bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[9px] font-black text-emerald-400">
                              Realizado
                            </span>
                          )}
                          {apt.status === "cancelled" && (
                            <span className="rounded bg-red-500/10 border border-red-500/20 px-2.5 py-1 text-[9px] font-black text-red-400">
                              Cancelado
                            </span>
                          )}
                          {apt.status === "pending" && (
                            <>
                              <button
                                onClick={() => handleCancelApt(apt.id)}
                                className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-sm flex items-center justify-center cursor-pointer"
                                title="Cancelar Agendamento"
                              >
                                <X className="h-5 w-5" />
                              </button>
                              <a
                                href={getClientReminderLink(apt)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 hover:bg-green-500 text-white px-3.5 py-2 text-xs font-bold transition-all shadow shadow-green-500/10 active:scale-95"
                                title="Enviar Lembrete via WhatsApp"
                              >
                                <WhatsAppIcon className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Lembrete</span>
                              </a>
                              <button
                                onClick={() => handleCompleteApt(apt.id)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 px-3.5 py-2 text-xs font-bold transition-all shadow shadow-emerald-500/10 cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" /> Concluir
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleDeleteApt(apt.id)}
                            className="p-2 rounded-xl bg-zinc-900/80 border border-zinc-800 text-zinc-400 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/30 transition-all shadow-sm flex items-center justify-center cursor-pointer ml-1"
                            title="Apagar Agendamento da Lista"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: CLIENTS */}
          {activeTab === "clientes" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-card rounded-2xl p-4">
                <div>
                  <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Clientes Cadastrados</h2>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Veja a lista de clientes cadastrados no sistema.</p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                  {!showClientForm && (
                    <button
                      onClick={() => {
                        setEditingClient(null);
                        setClientName("");
                        setClientPhone("");
                        setClientEmail("");
                        setShowClientForm(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 px-4 py-2.5 text-xs font-bold transition-all shadow shadow-amber-500/10 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" /> Novo Cliente
                    </button>
                  )}

                  {/* Search Bar */}
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
                    <input
                      type="text"
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      placeholder="Pesquisar por nome ou celular"
                      className="w-full rounded-xl bg-zinc-800/90 pl-9 pr-4 py-2.5 text-xs text-white placeholder:text-zinc-400 border border-zinc-600 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Client Creator/Editor Form */}
              {showClientForm && (
                <form
                  onSubmit={handleClientSubmit}
                  className="glass-card border border-amber-500/20 shadow-lg shadow-amber-500/5 rounded-2xl p-5 space-y-4 animate-in fade-in slide-in-from-top-3 duration-200"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    {editingClient ? "Editar Cliente" : "Cadastrar Novo Cliente"}
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Nome do Cliente</label>
                      <input
                        type="text"
                        required
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Ex: João da Silva"
                        className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-amber-300 placeholder:text-zinc-600 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.15)] focus:ring-amber-400 focus:outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Celular (WhatsApp - com DDD)</label>
                      <input
                        type="text"
                        required
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="Ex: (62) 99329-9120"
                        className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-amber-300 placeholder:text-zinc-600 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.15)] focus:ring-amber-400 focus:outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">E-mail (Opcional)</label>
                      <input
                        type="email"
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        placeholder="Ex: joao@gmail.com"
                        className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-amber-300 placeholder:text-zinc-600 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.15)] focus:ring-amber-400 focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowClientForm(false);
                        setEditingClient(null);
                        setClientName("");
                        setClientPhone("");
                        setClientEmail("");
                      }}
                      className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 px-6 py-2.5 text-xs font-black transition-all shadow shadow-amber-500/10 cursor-pointer active:scale-95"
                    >
                      {editingClient ? "Salvar Alterações" : "Adicionar Cliente"}
                    </button>
                  </div>
                </form>
              )}

              {/* Clients Table */}
              <div className="glass-card rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-800 bg-zinc-900/40 text-zinc-500 uppercase tracking-wider font-bold">
                        <th className="p-4">Cliente</th>
                        <th className="p-4">Celular (WhatsApp)</th>
                        <th className="p-4">Cadastrado em</th>
                        <th className="p-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {filteredClients.map((client) => (
                        <tr key={client.id} className="hover:bg-zinc-900/40 transition-colors">
                          <td className="p-4 font-bold text-white flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold text-[10px]">
                              {client.name.substring(0, 2).toUpperCase()}
                            </div>
                            <span>{client.name}</span>
                          </td>
                          <td className="p-4 font-mono text-zinc-400">
                            <a
                              href={`https://wa.me/${formatWhatsAppNumber(client.phone)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-green-400 transition-colors"
                            >
                              {formatShortPhone(client.phone)}
                            </a>
                          </td>
                          <td className="p-4 text-zinc-500">
                            {new Date(client.registeredAt).toLocaleDateString("pt-BR")}
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <a
                                href={`https://wa.me/${formatWhatsAppNumber(client.phone)}?text=${encodeURIComponent(
                                  `Olá ${client.name}! Tudo bem? Entramos em contato pela Clínica${shopName ? ` *${shopName.toUpperCase()}*` : ""}.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-green-500/30 bg-zinc-950 px-2.5 py-1.5 text-[10px] font-bold text-green-500 hover:text-green-400 hover:border-green-500/50 transition-all cursor-pointer"
                              >
                                Mensagem
                              </a>
                              <button
                                onClick={() => handleEditClientClick(client)}
                                className="p-1.5 rounded-lg bg-zinc-950 border border-yellow-500/30 text-yellow-500 hover:text-yellow-400 hover:border-yellow-500/50 transition-colors cursor-pointer"
                                title="Editar"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteClientClick(client.id)}
                                className="p-1.5 rounded-lg bg-zinc-950 border border-red-500/30 text-red-500 hover:text-red-400 hover:border-red-500/50 transition-colors cursor-pointer"
                                title="Excluir"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredClients.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-zinc-600">
                            Nenhum cliente correspondente encontrado.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: GERENCIAR SERVIÇOS */}
          {activeTab === "servicos" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center glass-card rounded-2xl p-4">
                <div>
                  <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Gerenciador de Serviços</h2>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Configure os serviços disponíveis para agendamento dos clientes.</p>
                </div>
                {!showServiceForm && (
                  <button
                    onClick={() => {
                      setEditingService(null);
                      setServiceName("");
                      setServicePrice("");
                      setServiceDuration("");
                      setShowServiceForm(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 px-4 py-2.5 text-xs font-bold transition-all shadow shadow-amber-500/10"
                  >
                    <Plus className="h-4 w-4" /> Novo Serviço
                  </button>
                )}
              </div>

              {/* Service Creator/Editor Form */}
              {showServiceForm && (
                <form
                  onSubmit={handleServiceSubmit}
                  className="glass-card border border-amber-500/20 shadow-lg shadow-amber-500/5 rounded-2xl p-5 space-y-4 animate-in fade-in slide-in-from-top-3 duration-200"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                    <Layers className="h-4 w-4" />
                    {editingService ? "Editar Serviço" : "Cadastrar Novo Serviço"}
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Nome do Serviço</label>
                      <input
                        type="text"
                        required
                        value={serviceName}
                        onChange={(e) => setServiceName(e.target.value)}
                        placeholder="Ex: Limpeza de Pele"
                        className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-amber-300 placeholder:text-zinc-600 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.15)] focus:ring-amber-400 focus:outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Valor (R$)</label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        value={servicePrice}
                        onChange={(e) => setServicePrice(e.target.value)}
                        placeholder="Ex: 120.00"
                        className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-amber-300 placeholder:text-zinc-600 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.15)] focus:ring-amber-400 focus:outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Duração (Minutos)</label>
                      <input
                        type="number"
                        required
                        value={serviceDuration}
                        onChange={(e) => setServiceDuration(e.target.value)}
                        placeholder="Ex: 30"
                        className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-amber-300 placeholder:text-zinc-600 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.15)] focus:ring-amber-400 focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowServiceForm(false);
                        setEditingService(null);
                      }}
                      className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 px-6 py-2.5 text-xs font-black transition-all shadow shadow-amber-500/10 cursor-pointer active:scale-95"
                    >
                      {editingService ? "Salvar Alterações" : "Adicionar Serviço"}
                    </button>
                  </div>
                </form>
              )}

              {/* Services List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {services.map((svc) => (
                  <div
                    key={svc.id}
                    className={`glass-card rounded-2xl p-4 flex justify-between items-start transition-all duration-300 ${
                      svc.isActive === false ? "opacity-50" : "hover:scale-[1.01] hover:glow-emerald-sm"
                    }`}
                  >
                    <div>
                      <h4 className="text-xs font-black text-white">{svc.name}</h4>
                      <div className="flex items-center gap-1 text-[10px] text-zinc-500 mt-1">
                        <Clock className="h-3 w-3" />
                        <span>{formatDuration(svc.duration)}</span>
                      </div>
                      <p className="text-xs font-black text-sky-400 mt-2">{formatPrice(svc.price)}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Active toggle */}
                      <button
                        onClick={() => handleToggleServiceActive(svc)}
                        className={`rounded px-2 py-1 text-[9px] font-black transition-all ${
                          svc.isActive === false
                            ? "bg-red-500/10 text-red-400 border border-red-500/20"
                            : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        }`}
                        title={svc.isActive === false ? "Clique para ativar" : "Clique para desativar"}
                      >
                        {svc.isActive === false ? "Desativo" : "Ativo"}
                      </button>

                      {/* Edit */}
                      <button
                        onClick={() => handleEditServiceClick(svc)}
                        className="p-2 rounded-lg bg-zinc-950 border border-yellow-500/30 text-yellow-500 hover:text-yellow-400 hover:border-yellow-500/50 transition-colors"
                        title="Editar"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => handleDeleteServiceClick(svc.id)}
                        className="p-2 rounded-lg bg-zinc-950 border border-red-500/30 text-red-500 hover:text-red-400 hover:border-red-500/50 transition-colors"
                        title="Excluir"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: GERENCIAR ESPECIALISTAS */}
          {activeTab === "barbeiros" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-card rounded-2xl p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">
                      Gerenciador de Especialistas
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-black border ${
                        barbers.length >= MAX_PROFESSIONALS
                          ? "bg-red-500/15 text-red-400 border-red-500/30"
                          : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                      }`}
                    >
                      {barbers.length}/{MAX_PROFESSIONALS}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Adicione, edite ou remova profissionais da sua clínica (até {MAX_PROFESSIONALS} especialistas).</p>
                </div>
                {!showBarberForm && barbers.length < MAX_PROFESSIONALS && (
                  <button
                    onClick={() => {
                      setEditingBarber(null);
                      setDraftBarberId(`b_${Date.now()}`);
                      setBarberName("");
                      setBarberAvatar("");
                      setBarberPhone("");
                      setBarberCommissionRate("100");
                      setBarberWorkDays([1, 2, 3, 4, 5, 6]);
                      setBarberStartTime("08:00");
                      setBarberEndTime("19:00");
                      setBarberWorkHours(DEFAULT_WORK_HOURS);
                      setBarberBlockedDates("");
                      setShowBarberForm(true);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 px-4 py-2.5 text-xs font-bold transition-all shadow shadow-amber-500/10 cursor-pointer shrink-0"
                  >
                    <Plus className="h-4 w-4" /> Novo Especialista
                  </button>
                )}
              </div>

              {/* Barber Creator/Editor Form */}
              {showBarberForm && (
                <form
                  onSubmit={handleBarberSubmit}
                  className="glass-card border border-amber-500/20 shadow-lg shadow-amber-500/5 rounded-2xl p-5 space-y-4 animate-in fade-in slide-in-from-top-3 duration-200"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    {editingBarber ? "Editar Especialista" : "Cadastrar Novo Especialista"}
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Nome do Especialista</label>
                      <input
                        type="text"
                        required
                        value={barberName}
                        onChange={(e) => setBarberName(e.target.value)}
                        placeholder="Ex: Dra. Mariana Silva"
                        className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-amber-300 placeholder:text-zinc-650 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.25)] focus:ring-amber-400 focus:outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Celular (WhatsApp - com DDD)</label>
                      <input
                        type="text"
                        value={barberPhone}
                        onChange={(e) => setBarberPhone(e.target.value)}
                        placeholder="Ex: (62) 99329-9120"
                        className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-amber-300 placeholder:text-zinc-655 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.25)] focus:ring-amber-400 focus:outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Comissão / Ganho (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        value={barberCommissionRate}
                        onChange={(e) => setBarberCommissionRate(e.target.value)}
                        placeholder="100"
                        className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-emerald-400 font-bold placeholder:text-zinc-655 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.25)] focus:ring-amber-400 focus:outline-none transition-all"
                      />
                      <p className="text-[9px] text-zinc-500 mt-1">De 0% a 100% (visível apenas no painel da clínica)</p>
                    </div>
                  </div>

                  {/* Upload leve da Foto do Especialista — cartão centralizado (300×300 WebP quadrado, sem campo de URL) */}
                  <div className="pt-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block mb-2">
                      Foto do Especialista (Upload Leve - Opcional)
                    </label>
                    <div className="rounded-2xl bg-zinc-950/90 border border-amber-500/25 p-5 flex flex-col items-center text-center gap-3">
                      <div className="w-20 h-20 aspect-square rounded-full overflow-hidden border-2 border-amber-500/60 bg-zinc-900 flex items-center justify-center shrink-0 shadow-lg">
                        {barberAvatar ? (
                          <img src={barberAvatar} alt="Preview" className="w-full h-full object-cover object-center" />
                        ) : (
                          <ImageIcon className="h-7 w-7 text-zinc-600" />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <label className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-zinc-950 border border-amber-500/40 px-4 py-2 text-xs font-black transition-all cursor-pointer active:scale-95">
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingBarberPhoto}
                            className="sr-only"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = "";
                              if (!file) return;
                              if (!file.type.startsWith("image/")) {
                                toast.error("Por favor, selecione uma imagem válida.");
                                return;
                              }
                              if (file.size > 5 * 1024 * 1024) {
                                toast.error("A imagem deve ter no máximo 5MB.");
                                return;
                              }
                              setUploadingBarberPhoto(true);
                              const toastId = toast.loading("Comprimindo e enviando foto...");
                              try {
                                const optimizedBlob = await compressImageFile(file, 300, 0.78, true);
                                const localUser = getCurrentUser();
                                const sessionUser = isSupabaseConfigured
                                  ? (await supabase.auth.getSession()).data.session?.user?.email
                                  : null;
                                const tenantEmail = sessionUser || localUser?.email || "default";
                                const targetId = editingBarber?.id || draftBarberId || `b_${Date.now()}`;
                                if (!editingBarber && !draftBarberId) setDraftBarberId(targetId);

                                const blobUrl = URL.createObjectURL(optimizedBlob);
                                try {
                                  const publicUrl = await uploadBarberAvatarToSupabase(blobUrl, tenantEmail, targetId);
                                  if (publicUrl) {
                                    setBarberAvatar(publicUrl);
                                    toast.success("Foto enviada com sucesso (300×300 WebP)!", { id: toastId });
                                  } else {
                                    toast.error("Falha no upload da foto. Verifique o bucket no Supabase.", { id: toastId });
                                  }
                                } finally {
                                  URL.revokeObjectURL(blobUrl);
                                }
                              } catch (err) {
                                console.error(err);
                                toast.error("Erro ao processar/enviar foto.", { id: toastId });
                              } finally {
                                setUploadingBarberPhoto(false);
                              }
                            }}
                          />
                          <Upload className="h-3.5 w-3.5" />
                          <span>{uploadingBarberPhoto ? "Enviando..." : barberAvatar ? "Trocar Foto" : "Enviar Foto"}</span>
                        </label>
                        {barberAvatar && (
                          <button
                            type="button"
                            onClick={() => setBarberAvatar("")}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white px-4 py-2 text-xs font-bold transition-all cursor-pointer active:scale-95"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Excluir Foto
                          </button>
                        )}
                      </div>
                      <span className="text-[10px] text-zinc-500">
                        Auto-comprime para 300×300 WebP (~15KB) • substitui a anterior sem ocupar espaço extra
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    {/* Dias de Atendimento */}
                    <div className="md:col-span-2">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block mb-2">Dias de Atendimento</label>
                      <div className="flex flex-wrap gap-2">
                        {weekdaysList.map((day) => {
                          const isChecked = barberWorkDays.includes(day.value);
                          return (
                            <button
                              key={day.value}
                              type="button"
                              onClick={() => {
                                if (isChecked) {
                                  if (barberWorkDays.length > 1) {
                                    setBarberWorkDays(barberWorkDays.filter(d => d !== day.value));
                                  }
                                } else {
                                  setBarberWorkDays([...barberWorkDays, day.value].sort());
                                }
                              }}
                              className={`px-3 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                                isChecked
                                  ? "bg-amber-500 text-zinc-950 border-amber-500 shadow-md shadow-amber-500/10"
                                  : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white hover:bg-zinc-900/60"
                              }`}
                            >
                              {day.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Horários de Início e Fim */}
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block mb-1.5">Horário do Turno</label>
                      <div className="flex items-center gap-2">
                        <select
                          value={barberStartTime}
                          onChange={(e) => {
                            const newStart = e.target.value;
                            setBarberStartTime(newStart);
                            const updated = DEFAULT_WORK_HOURS.filter(h => h >= newStart && h <= barberEndTime);
                            setBarberWorkHours(updated);
                          }}
                          className="flex-1 rounded-xl bg-zinc-950 px-3 py-2.5 text-xs text-white ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.15)] focus:ring-2 focus:ring-amber-400 focus:outline-none"
                        >
                          {hourOptions.map(h => <option key={h} value={h}>{h}</option>)}
                        </select>
                        <span className="text-xs text-zinc-600 font-bold">até</span>
                        <select
                          value={barberEndTime}
                          onChange={(e) => {
                            const newEnd = e.target.value;
                            setBarberEndTime(newEnd);
                            const updated = DEFAULT_WORK_HOURS.filter(h => h >= barberStartTime && h <= newEnd);
                            setBarberWorkHours(updated);
                          }}
                          className="flex-1 rounded-xl bg-zinc-950 px-3 py-2.5 text-xs text-white ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.15)] focus:ring-2 focus:ring-amber-400 focus:outline-none"
                        >
                          {hourOptions.map(h => <option key={h} value={h}>{h}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Horários Individuais Editáveis */}
                  <div className="pt-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block mb-2">
                      Horários de Atendimento Individuais (Selecione para Ativar/Desativar)
                    </label>
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                      {DEFAULT_WORK_HOURS.map((hour) => {
                        const isChecked = barberWorkHours.includes(hour);
                        return (
                          <button
                            key={hour}
                            type="button"
                            onClick={() => {
                              if (isChecked) {
                                setBarberWorkHours(barberWorkHours.filter((h) => h !== hour));
                              } else {
                                setBarberWorkHours([...barberWorkHours, hour].sort());
                              }
                            }}
                            className={`px-2 py-1.5 text-center text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                              isChecked
                                ? "bg-amber-500 text-zinc-950 border-amber-500 shadow-md shadow-amber-500/10"
                                : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white hover:bg-zinc-900/60"
                            }`}
                          >
                            {hour}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">Datas de Folga Específicas / Bloqueios (Formato: AAAA-MM-DD, separados por vírgula)</label>
                    <input
                      type="text"
                      value={barberBlockedDates}
                      onChange={(e) => setBarberBlockedDates(e.target.value)}
                      placeholder="Ex: 2026-06-12, 2026-06-25 (deixe em branco se nenhuma)"
                      className="w-full rounded-xl bg-zinc-950 mt-1.5 px-4 py-3 text-xs text-amber-300 placeholder:text-zinc-655 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.25)] focus:ring-amber-400 focus:outline-none transition-all"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowBarberForm(false);
                        setEditingBarber(null);
                        setDraftBarberId("");
                        setBarberName("");
                        setBarberAvatar("");
                        setBarberPhone("");
                        setBarberCommissionRate("100");
                        setBarberWorkDays([1, 2, 3, 4, 5, 6]);
                        setBarberStartTime("08:00");
                        setBarberEndTime("19:00");
                        setBarberWorkHours(DEFAULT_WORK_HOURS);
                        setBarberBlockedDates("");
                      }}
                      className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 px-6 py-2.5 text-xs font-black transition-all shadow shadow-amber-500/10 cursor-pointer active:scale-95"
                    >
                      {editingBarber ? "Salvar Alterações" : "Adicionar Especialista"}
                    </button>
                  </div>
                </form>
              )}

              {/* Barbers List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {barbers.map((barber) => (
                  <div
                    key={barber.id}
                    className="glass-card hover:scale-[1.01] hover:glow-emerald-sm rounded-2xl p-4 flex justify-between items-center gap-3 transition-all duration-300"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-12 h-12 aspect-square rounded-full overflow-hidden border-2 border-zinc-800 shadow bg-zinc-900 shrink-0">
                        <img
                          src={barber.avatar}
                          alt={barber.name}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="mb-0.5">
                          <span className="inline-block rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[9px] font-black text-emerald-400">
                            Comissão: {barber.commissionRate ?? 100}%
                          </span>
                        </div>
                        <h4 className="text-xs font-black text-white uppercase tracking-wider truncate">{barber.name}</h4>
                        <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                          <span className="text-[10px] text-zinc-500 font-bold shrink-0">Especialista</span>
                          {barber.phone && (
                            <>
                              <span className="text-[10px] text-zinc-600 shrink-0">•</span>
                              <span className="text-[10px] text-zinc-400 font-mono font-bold truncate">
                                {formatShortPhone(barber.phone)}
                              </span>
                            </>
                          )}
                        </div>
                        
                        {/* Exibição da Escala/Horários */}
                        <div className="text-[10px] text-zinc-500 mt-1.5 space-y-0.5 font-medium">
                          <p className="truncate">
                            🕒 Turno: <span className="text-amber-500 font-semibold">{barber.startTime || "08:00"} - {barber.endTime || "19:00"}</span>
                          </p>
                          <p className="truncate">
                            📅 Dias: <span className="text-zinc-300 font-semibold">
                              {barber.workDays && barber.workDays.length > 0
                                ? barber.workDays.map((d) => weekdaysList.find((w) => w.value === d)?.label).join(", ")
                                : "Nenhum dia cadastrado"}
                            </span>
                          </p>
                          {barber.blockedDates && barber.blockedDates.length > 0 && (
                            <p className="truncate">
                              🚫 Folgas: <span className="text-red-400 font-semibold">{barber.blockedDates.join(", ")}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Edit */}
                      <button
                        onClick={() => handleEditBarberClick(barber)}
                        className="p-2 rounded-lg bg-zinc-950 border border-yellow-500/30 text-yellow-500 hover:text-yellow-400 hover:border-yellow-500/50 transition-colors"
                        title="Editar"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => handleDeleteBarberClick(barber.id)}
                        className="p-2 rounded-lg bg-zinc-950 border border-red-500/30 text-red-500 hover:text-red-400 hover:border-red-500/50 transition-colors"
                        title="Excluir"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: PROFILE */}
          {activeTab === "perfil" && (
            <div className="space-y-6 animate-fade-in text-left">
              <div className="space-y-1">
                <h2 className="text-xl font-extrabold text-white">Minha Clínica</h2>
                <p className="text-xs text-zinc-400">
                  Personalize as informações de visualização da sua clínica para seus clientes.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Form Column */}
                <div className="md:col-span-2 glass-card border border-amber-500/20 shadow-lg shadow-amber-500/5 rounded-3xl p-6 space-y-4">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!shopName.trim()) {
                        toast.error("Por favor, preencha o nome da clínica.");
                        return;
                      }
                      setSavingProfile(true);
                      try {
                        const localUser = getCurrentUser();
                        const sessionUser = isSupabaseConfigured ? (await supabase.auth.getSession()).data.session?.user?.email : null;
                        const tenantEmail = sessionUser || localUser?.email || "default";

                        await updateBarberShopProfile({
                          tenantId: tenantEmail,
                          name: shopName,
                          slug: sanitizeSlug(shopSlug) || undefined,
                          logoUrl: shopLogoUrl.trim() || undefined,
                        });
                        await loadAllData(false);
                      } catch (error) {
                        console.error(error);
                      } finally {
                        setSavingProfile(false);
                      }
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Nome da Clínica</label>
                      <input
                        type="text"
                        required
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        placeholder="Ex: DoctorCorpo Clínica"
                        className="w-full rounded-xl bg-zinc-950/90 px-4 py-3.5 text-sm text-amber-300 placeholder:text-zinc-655 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.25)] focus:ring-amber-400 focus:outline-none transition-all mt-1.5"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                        <Link2 className="h-3.5 w-3.5" />
                        Link Amigável da Clínica (Opcional — sem expor seu e-mail)
                      </label>
                      <input
                        type="text"
                        value={shopSlug}
                        onChange={(e) => setShopSlug(sanitizeSlug(e.target.value))}
                        placeholder="Ex: doctorcorpo-estetica"
                        className="w-full rounded-xl bg-zinc-950/90 px-4 py-3 text-sm font-mono text-amber-300 placeholder:text-zinc-655 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.25)] focus:ring-amber-400 focus:outline-none transition-all mt-1.5"
                      />
                      {shopSlug ? (
                        <div className="mt-2 rounded-xl bg-zinc-950/80 border border-amber-500/25 px-3 py-2 text-[11px] font-mono text-amber-400 break-all">
                          <span className="text-zinc-500 font-sans font-bold uppercase text-[9px] mr-1.5">Preview:</span>
                          {typeof window !== "undefined" ? window.location.origin : "https://doctorcorpogo.netlify.app"}/client?t={shopSlug}
                        </div>
                      ) : (
                        <p className="text-[10px] text-zinc-500 mt-1.5 leading-relaxed">
                          Use letras minúsculas, números e hífens. Se deixar em branco, o link continuará usando o prefixo do seu e-mail (links antigos continuam funcionando).
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block mb-2">
                        Foto / Logotipo da Clínica
                      </label>
                      <div className="rounded-2xl bg-zinc-950/90 border border-amber-500/25 p-5 flex flex-col items-center text-center gap-3">
                        <div className="w-20 h-20 aspect-square rounded-full overflow-hidden border-2 border-amber-500 bg-zinc-900 flex items-center justify-center shrink-0 shadow-lg">
                          {shopLogoUrl.trim() ? (
                            <img src={shopLogoUrl} alt="Logo Clínica" className="w-full h-full object-cover object-center" />
                          ) : (
                            <BarberGoLogo className="w-20 h-20 scale-110" animate={false} />
                          )}
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <label className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-zinc-950 border border-amber-500/40 px-4 py-2 text-xs font-black transition-all cursor-pointer active:scale-95">
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (!file) return;
                                if (!file.type.startsWith("image/")) {
                                  toast.error("Por favor, selecione uma imagem válida.");
                                  return;
                                }
                                if (file.size > 5 * 1024 * 1024) {
                                  toast.error("A imagem deve ter no máximo 5MB.");
                                  return;
                                }
                                const toastId = toast.loading("Processando e enviando imagem...");
                                try {
                                  // Redimensiona e comprime a imagem antes do upload (máx 400x400, 80% qualidade)
                                  const optimizedBlob = await compressImageFile(file, 400, 0.8);

                                  const localUser = getCurrentUser();
                                  const sessionUser = isSupabaseConfigured ? (await supabase.auth.getSession()).data.session?.user?.email : null;
                                  const tenantEmail = sessionUser || localUser?.email || "default";
                                  const blobUrl = URL.createObjectURL(optimizedBlob);
                                  let publicUrl: string | null = null;
                                  try {
                                    publicUrl = await uploadLogoToSupabase(blobUrl, tenantEmail);
                                  } finally {
                                    URL.revokeObjectURL(blobUrl);
                                  }
                                  if (publicUrl) {
                                    setShopLogoUrl(publicUrl);
                                    // Salva direto no banco ao enviar: o cliente já vê a foto
                                    // nova sem depender de clicar em "Salvar" depois.
                                    if (shopName.trim()) {
                                      await updateBarberShopProfile({
                                        tenantId: tenantEmail,
                                        name: shopName,
                                        slug: sanitizeSlug(shopSlug) || undefined,
                                        logoUrl: publicUrl,
                                      });
                                    }
                                    toast.success("Logo enviada e salva com sucesso!", { id: toastId });
                                  } else {
                                    toast.error("Falha no upload. Tente novamente.", { id: toastId });
                                  }
                                } catch (err) {
                                  console.error(err);
                                  toast.error("Erro ao processar/enviar imagem.", { id: toastId });
                                }
                              }}
                            />
                            <Upload className="h-3.5 w-3.5" />
                            <span>{shopLogoUrl.trim() ? "Trocar Logo" : "Enviar Logo"}</span>
                          </label>
                          {shopLogoUrl.trim() && (
                            <button
                              type="button"
                              onClick={async () => {
                                const toastId = toast.loading("Removendo logo...");
                                try {
                                  const localUser = getCurrentUser();
                                  const sessionUser = isSupabaseConfigured
                                    ? (await supabase.auth.getSession()).data.session?.user?.email
                                    : null;
                                  const tenantEmail = sessionUser || localUser?.email || "default";
                                  setShopLogoUrl("");
                                  if (shopName.trim()) {
                                    await updateBarberShopProfile({
                                      tenantId: tenantEmail,
                                      name: shopName,
                                      slug: sanitizeSlug(shopSlug) || undefined,
                                      logoUrl: undefined,
                                    });
                                  }
                                  toast.success("Logo removida!", { id: toastId });
                                } catch (err) {
                                  console.error(err);
                                  toast.error("Erro ao remover logo.", { id: toastId });
                                }
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white px-4 py-2 text-xs font-bold transition-all cursor-pointer active:scale-95"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remover
                            </button>
                          )}
                        </div>
                        <p className="text-[10px] text-zinc-500 leading-relaxed max-w-sm">
                          Auto-redimensiona para 400px (WebP 80%) e salva automaticamente ao enviar ou remover. Usada no topo do app, no ícone instalado e na prévia do WhatsApp!
                        </p>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="w-full rounded-xl bg-amber-500 py-3.5 text-xs font-black tracking-wide text-zinc-950 hover:bg-amber-400 active:scale-95 transition-all shadow-lg shadow-amber-500/10 flex items-center justify-center gap-2 mt-2 cursor-pointer"
                    >
                      {savingProfile ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Salvando...</span>
                        </>
                      ) : (
                        <span>SALVAR CONFIGURAÇÕES</span>
                      )}
                    </button>
                  </form>
                </div>

                {/* Live Preview Column */}
                <div className="glass-card rounded-3xl p-6 flex flex-col items-center justify-center text-center space-y-4 glow-emerald-sm">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Visualização do Cliente</span>
                  
                  {/* Phone Mockup Header Section */}
                  <div className="w-full max-w-[240px] glass-card rounded-2xl p-5 shadow-xl glow-emerald-sm">
                    <div className="flex flex-col items-center space-y-3">
                      {/* Circle styled logo container */}
                      <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-amber-500 flex items-center justify-center bg-zinc-900/50 shadow-inner shrink-0">
                        {shopLogoUrl.trim() ? (
                          <img
                            src={shopLogoUrl}
                            alt="Logo Clínica"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              // Fallback inside image on load error
                              (e.target as any).src = "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=100&h=100&fit=crop";
                            }}
                          />
                        ) : (
                          <BarberGoLogo className="w-16 h-16 scale-110" animate={false} />
                        )}
                      </div>
                      <div className="text-center w-full">
                        <h3 className="text-xs font-black text-white truncate max-w-full">
                          {shopName.trim() || "Minha Clínica"}
                        </h3>
                        <span className="text-[9px] text-zinc-500 font-semibold uppercase tracking-wider mt-0.5 block">DoctorCorpo GO</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-zinc-500 leading-relaxed max-w-[200px]">
                    Este é o cabeçalho que seus clientes verão ao abrir o aplicativo pelo celular para agendar serviços.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: MASTER ADMIN */}
          {activeTab === "master" && session?.email === "gleidmircristino@hotmail.com" && (
            <MasterAdminPanel />
          )}

        </main>
      </div>

      {/* Footer */}
      <footer className="py-4 text-center text-[10px] text-zinc-600 border-t border-zinc-900 bg-zinc-950">
        Painel de Gerenciamento DoctorCorpo GO — Todos os direitos reservados.
      </footer>

      {/* Early Subscription Modal */}
      {showSubscriptionModal && (
        <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-4xl w-full p-6 sm:p-8 relative my-8 max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowSubscriptionModal(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="text-center max-w-2xl mx-auto mb-6">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                Planos de Assinatura
              </h2>
              <p className="text-zinc-400 text-xs mt-1">
                Selecione um plano e realize o pagamento para prolongar o acesso da sua clínica.
              </p>
            </div>

            <SubscriptionSection
              selectedPlan={selectedPlan}
              setSelectedPlan={setSelectedPlan}
              handleCopyPixKey={handleCopyPixKey}
              shopName={shopName}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// SubscriptionSection component helper
function SubscriptionSection({
  selectedPlan,
  setSelectedPlan,
  handleCopyPixKey,
  shopName
}: {
  selectedPlan: "mensal" | "trimestral" | "semestral" | "anual";
  setSelectedPlan: (plan: "mensal" | "trimestral" | "semestral" | "anual") => void;
  handleCopyPixKey: () => void;
  shopName: string;
}) {
  const plans = [
    { id: "mensal" as const, name: "Mensal", price: "R$ 29,90", rawPrice: 29.90, desc: "Acesso por 30 dias", detail: "R$ 29,90 / mês" },
    { id: "trimestral" as const, name: "Trimestral", price: "R$ 74,90", rawPrice: 74.90, desc: "Acesso por 90 dias", detail: "R$ 24,96 / mês", popular: true },
    { id: "semestral" as const, name: "Semestral", price: "R$ 139,90", rawPrice: 139.90, desc: "Acesso por 180 dias", detail: "R$ 23,31 / mês" },
    { id: "anual" as const, name: "Anual", price: "R$ 239,90", rawPrice: 239.90, desc: "Acesso por 365 dias", detail: "R$ 19,99 / mês", bestDeal: true },
  ];

  const currentPlan = plans.find(p => p.id === selectedPlan)!;

  const getWhatsAppLink = () => {
    const clinicaName = shopName ? ` para a minha Clínica *${shopName.toUpperCase()}*` : "";
    const message = `Olá Gleidmir! Gostaria de adquirir o plano *${currentPlan.name.toUpperCase()}*${clinicaName}, no aplicativo *DoctorCorpo GO*.`;
    return `https://wa.me/5562993299120?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="space-y-6 text-left">
      {/* Plans grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((p) => {
          const isSelected = selectedPlan === p.id;
          return (
            <button
              key={p.id}
              onClick={() => setSelectedPlan(p.id)}
              className={`relative flex flex-col justify-between p-5 rounded-2xl border text-left transition-all hover:scale-[1.02] active:scale-[0.98] ${
                isSelected
                  ? "bg-[#39ff14]/5 border-[#39ff14] ring-2 ring-[#39ff14]/30"
                  : "bg-zinc-900/40 border-zinc-900 hover:border-zinc-800"
              }`}
            >
              {p.popular && (
                <span className="absolute -top-2.5 left-4 rounded-full bg-[#39ff14] text-zinc-950 font-black text-[9px] px-2.5 py-0.5 uppercase tracking-wide">
                  Mais Popular
                </span>
              )}
              {p.bestDeal && (
                <span className="absolute -top-2.5 left-4 rounded-full bg-[#39ff14] text-zinc-950 font-black text-[9px] px-2.5 py-0.5 uppercase tracking-wide">
                  Melhor Preço
                </span>
              )}
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">{p.name}</h3>
                <p className="text-2xl font-extrabold text-white mt-2">{p.price}</p>
                <p className="text-[10px] text-zinc-500 mt-1">{p.detail}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-zinc-900/60 w-full">
                <p className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#39ff14]" />
                  {p.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Pix Details */}
      <div className="bg-zinc-900/60 border border-zinc-900 rounded-3xl p-6">
        <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4 flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-emerald-400" />
          PAGAMENTO DO PLANO {currentPlan.name.toUpperCase()}
        </h3>

        <div className="flex flex-col gap-6">
          {/* Key and Info Container */}
          <div className="w-full space-y-4">
            <p className="text-xs text-zinc-400">
              Realize o pagamento utilizando a chave Pix celular abaixo:
            </p>

            <div className="space-y-3">
              {/* Copiar Chave */}
              <div className="rounded-2xl bg-zinc-950 p-4 border border-zinc-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[9px] text-zinc-500 uppercase font-black block">Chave Pix (Celular)</span>
                  <span className="text-sm font-mono font-bold text-white truncate block">
                    (62) 99329-9120
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPixKey}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#39ff14] hover:bg-[#2ee610] text-zinc-950 px-3.5 py-2 text-xs font-black transition-all shrink-0 active:scale-95 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copiar</span>
                </button>
              </div>

              {/* Account details */}
              <div className="grid grid-cols-2 gap-3 text-[10px] bg-zinc-950/40 p-3 rounded-xl border border-zinc-900">
                <div>
                  <span className="text-zinc-500 uppercase font-bold block">Favorecido</span>
                  <span className="text-zinc-300 font-semibold block">Gleidmir Cristino Dos Santos</span>
                </div>
                <div>
                  <span className="text-zinc-500 uppercase font-bold block">Banco</span>
                  <span className="text-zinc-300 font-semibold block">Neon Pagamentos S.A.</span>
                </div>
              </div>
            </div>

            {/* Enviar Comprovante WhatsApp */}
            <a
              href={getWhatsAppLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 hover:bg-green-500 text-white py-3.5 text-xs font-bold transition-all shadow-lg shadow-green-600/15 active:scale-[0.99] uppercase"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span>Enviar Comprovante pelo WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

    </div>
  );
}
