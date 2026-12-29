
```react
import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare, Users, BarChart3, CreditCard, Shield, Settings, LogOut,
  Search, Send, CheckCheck, Clock, AlertTriangle, Copy, Check, Eye, EyeOff,
  Lock, Unlock, UserPlus, Sparkles, QrCode, X, ChevronRight, Building2,
  Phone, Key, Globe, Database, Smartphone, CheckCircle2, XCircle, Filter,
  RefreshCw, ArrowLeft, Smile, Paperclip, ArrowRightLeft, Zap, RotateCcw
} from 'lucide-react';

// --- DADOS INICIAIS DE DEMONSTRAÇÃO ---
const INITIAL_AGENTS = [
  { id: 'ag-1', name: 'Carlos Silva', role: 'Vendedor Sênior', avatar: 'CS', color: 'bg-emerald-600' },
  { id: 'ag-2', name: 'Ana Oliveira', role: 'Atendimento', avatar: 'AO', color: 'bg-blue-600' },
  { id: 'ag-3', name: 'Lucas Mendes', role: 'Suporte', avatar: 'LM', color: 'bg-purple-600' },
];

const INITIAL_TENANTS = [
  {
    id: 'tn-1',
    company: 'Loja Vespor Moda',
    owner: 'Mariana Costa',
    phone: '(37) 99988-1122',
    plan: 'Profissional',
    status: 'Ativo',
    dueDate: '2026-12-31', // Perto de vencer para testar o banner
    username: 'vespor',
    password: '123',
    sensitiveAllowed: false,
    sensitiveRequested: false,
  },
  {
    id: 'tn-2',
    company: 'Auto Peças Minas',
    owner: 'Roberto Alves',
    phone: '(37) 99122-4455',
    plan: 'Enterprise',
    status: 'Ativo',
    dueDate: '2027-02-15',
    username: 'autopecas',
    password: '123',
    sensitiveAllowed: false,
    sensitiveRequested: false,
  },
];

const INITIAL_CHATS = [
  {
    id: 'ch-1',
    customerName: 'João Pedro',
    customerPhone: '5537999991111',
    assignedTo: 'ag-1',
    status: 'active',
    unread: 2,
    lastTime: '14:22',
    messages: [
      { id: 'm1', from: 'customer', text: 'Olá! Gostaria de saber o preço do produto X.', time: '14:20' },
      { id: 'm2', from: 'agent', text: '*Carlos Silva:*\nOlá João! Tudo bem? O valor é R$ 149,90 à vista ou em até 3x sem juros.', time: '14:21' },
      { id: 'm3', from: 'customer', text: 'Vocês entregam hoje em Piumhi?', time: '14:22' },
    ],
  },
  {
    id: 'ch-2',
    customerName: 'Fernanda Lima',
    customerPhone: '5537999992222',
    assignedTo: null,
    status: 'queue',
    unread: 1,
    lastTime: '14:15',
    messages: [
      { id: 'm4', from: 'customer', text: 'Boa tarde, preciso fazer uma troca.', time: '14:15' },
    ],
  },
  {
    id: 'ch-3',
    customerName: 'Marcos Vinícius',
    customerPhone: '5537999993333',
    assignedTo: 'ag-2',
    status: 'resolved',
    unread: 0,
    lastTime: '13:40',
    messages: [
      { id: 'm5', from: 'customer', text: 'Meu pedido já saiu para entrega?', time: '13:35' },
      { id: 'm6', from: 'agent', text: '*Ana Oliveira:*\nSim! Já está com o motoboy e chega em cerca de 20 minutos.', time: '13:38' },
      { id: 'm7', from: 'customer', text: 'Perfeito, muito obrigado!', time: '13:40' },
    ],
  },
];

export default function App() {
  // Controle de rota via URL (?acesso=admin ou ?acesso=cliente)
  const getInitialLoginMode = () => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('acesso') === 'admin' ? 'admin' : 'client';
    } catch {
      return 'client';
    }
  };

  // --- ESTADOS DE AUTENTICAÇÃO ---
  const [loginMode, setLoginMode] = useState(getInitialLoginMode); // 'client' | 'admin' | 'device'
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null); // 'admin' | 'client'
  const [loggedTenant, setLoggedTenant] = useState(INITIAL_TENANTS[0]);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [pairingCodeInput, setPairingCodeInput] = useState('');
  const [connectedDevice, setConnectedDevice] = useState(null);
  const [activeView, setActiveView] = useState('chat'); // 'chat' | 'logistics' | 'billing' | 'admin'
  const [chatTab, setChatTab] = useState('my'); // 'my' | 'queue'
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState(null);
  const [dismissExpiryBanner, setDismissExpiryBanner] = useState(false);

  // --- ESTADOS DE DADOS ---
  const [agents, setAgents] = useState(INITIAL_AGENTS);
  const [currentAgent, setCurrentAgent] = useState(INITIAL_AGENTS[0]);
  const [tenants, setTenants] = useState(INITIAL_TENANTS);
  const [chats, setChats] = useState(INITIAL_CHATS);
  const [selectedChatId, setSelectedChatId] = useState('ch-1');
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [autoSign, setAutoSign] = useState(true);
  const [showQuickReplies, setShowQuickReplies] = useState(false);

  const QUICK_REPLIES = [
    { label: 'Saudação', text: 'Olá! Tudo bem? Sou da equipe de atendimento, como posso te ajudar hoje?' },
    { label: 'Horário', text: 'Nosso horário de atendimento é de segunda a sexta das 08h às 18h e aos sábados das 08h às 12h.' },
    { label: 'Pagamento', text: 'Aceitamos Pix, Cartão de Crédito (em até 3x sem juros) e Dinheiro!' },
    { label: 'Entrega', text: 'Fazemos entregas rápidas na região! Me informe seu endereço completo para calcularmos.' },
  ];
  // --- PLANOS & PAGAMENTO ---
  const [plans, setPlans] = useState([
    { id: 'pl-1', name: 'Básico', price: 'R$ 97', desc: 'Até 3 vendedores e 1 número WhatsApp.' },
    { id: 'pl-2', name: 'Profissional', price: 'R$ 197', desc: 'Até 10 vendedores, relatórios e logística.' },
    { id: 'pl-3', name: 'Enterprise', price: 'R$ 347', desc: 'Vendedores ilimitados e suporte prioritário.' },
  ]);
  const [selectedPlan, setSelectedPlan] = useState('Profissional');
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const handleUpdatePlan = (id, field, value) => {
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  // --- LOGÍSTICA & NOVO VENDEDOR ---
  const [logisticsAgentFilter, setLogisticsAgentFilter] = useState('all');
  const [selectedLogisticsChatId, setSelectedLogisticsChatId] = useState(null);
  const [showNewAgentModal, setShowNewAgentModal] = useState(false);
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentRole, setNewAgentRole] = useState('Vendedor');

  // --- ADMIN: FUNÇÕES EDITÁVEIS DO CLIENTE ---
  const [clientFeatures, setClientFeatures] = useState({
    chat: true,
    logistics: true,
    billing: true,
    whatsappConnect: true,
    expiryBanner: true,
    lgpd: true,
  });

  // --- ADMIN: NOVO CLIENTE ---
  const [showNewTenantModal, setShowNewTenantModal] = useState(false);
  const [newTenantCompany, setNewTenantCompany] = useState('');
  const [newTenantOwner, setNewTenantOwner] = useState('');
  const [newTenantPhone, setNewTenantPhone] = useState('');
  const [newTenantPlan, setNewTenantPlan] = useState('Profissional');
  const [newTenantUser, setNewTenantUser] = useState('');
  const [newTenantPass, setNewTenantPass] = useState('');

  // --- ADMIN: INTEGRAÇÕES (API WHATSAPP / BANCO / HOSPEDAGEM / PAGAMENTOS) ---
  const [activeIntegrationModal, setActiveIntegrationModal] = useState(null); // 'whatsapp' | 'database' | 'hosting' | 'payment'
  const [waConfig, setWaConfig] = useState({
    provider: 'meta', // 'meta' | 'evolution'
    apiUrl: 'https://graph.facebook.com/v21.0',
    instance: '',
    apiKey: '',
  });
  const [dbConfig, setDbConfig] = useState({
    provider: 'supabase',
    projectUrl: '',
    anonKey: '',
  });
  const [hostingConfig, setHostingConfig] = useState({
    provider: 'vercel',
    appUrl: '',
    webhookUrl: '',
  });
  const [paymentConfig, setPaymentConfig] = useState({
    provider: 'asaas', // 'asaas' | 'mercadopago' | 'stripe' | 'pix_manual'
    apiKey: '',
    pixKey: '',
    environment: 'sandbox', // 'sandbox' | 'production'
  });

  // --- CONEXÃO WHATSAPP MODAL ---
  const [showWaModal, setShowWaModal] = useState(false);
  const [waMode, setWaMode] = useState('simulation'); // 'simulation' | 'real'
  const [isWaConnected, setIsWaConnected] = useState(false);
  const [realQrCode, setRealQrCode] = useState(null);
  const [waError, setWaError] = useState('');
  const [waLoading, setWaLoading] = useState(false);

  // --- MÁQUINAS / DISPOSITIVOS CONECTADOS ---
  const [showDevicesModal, setShowDevicesModal] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceType, setNewDeviceType] = useState('Computador');
  const [devices, setDevices] = useState([
    {
      id: 'dev-1',
      name: 'PC Caixa Principal',
      type: 'Computador',
      agentName: 'Carlos Silva',
      status: 'Online',
      lastSeen: 'Agora mesmo',
      code: 'ZP-4821',
      token: 'tok_9f8a1c2e',
      codeUsed: true,
    },
    {
      id: 'dev-2',
      name: 'Celular Loja (Ana)',
      type: 'Celular',
      agentName: 'Ana Oliveira',
      status: 'Online',
      lastSeen: 'Há 2 min',
      code: 'ZP-9104',
      token: 'tok_4b7d2a9f',
      codeUsed: false,
    },
  ]);

  const handleAddDevice = (e) => {
    e.preventDefault();
    if (!newDeviceName.trim()) return;
    const code = `ZP-${Math.floor(1000 + Math.random() * 9000)}`;
    const token = `tok_${Math.random().toString(36).slice(2, 10)}`;
    const newDev = {
      id: `dev-${Date.now()}`,
      name: newDeviceName.trim(),
      type: newDeviceType,
      agentName: currentAgent.name,
      status: 'Aguardando Pareamento',
      lastSeen: 'Expira em 5 min',
      code,
      token,
      codeUsed: false,
    };
    setDevices((prev) => [newDev, ...prev]);
    setNewDeviceName('');
    showToast(`Código gerado: ${code} — Use na tela de login em "Parear Máquina"!`);
  };

  const handleToggleDeviceStatus = (deviceId) => {
    setDevices((prev) =>
      prev.map((d) => {
        if (d.id !== deviceId) return d;
        const goingOffline = d.status === 'Online';
        if (goingOffline && connectedDevice?.id === deviceId) {
          setConnectedDevice(null);
        }
        return {
          ...d,
          status: goingOffline ? 'Offline' : 'Online',
          lastSeen: goingOffline ? 'Sessão revogada' : 'Agora mesmo',
          token: goingOffline ? null : `tok_${Math.random().toString(36).slice(2, 10)}`,
        };
      })
    );
  };

  const handleRemoveDevice = (deviceId) => {
    setDevices((prev) => prev.filter((d) => d.id !== deviceId));
    showToast('Máquina removida com sucesso.');
  };

  const messagesEndRef = useRef(null);

  // Rolar automaticamente para a última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedChatId, chats]);

  // --- HELPERS ---
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleCopyLink = (text, label = 'Link') => {
    try {
      navigator.clipboard.writeText(text);
      showToast(`${label} copiado!`);
    } catch {
      showToast(`Copie manualmente: ${text}`);
    }
  };

  const getDaysUntilDue = (dateStr) => {
    const today = new Date();
    const due = new Date(`${dateStr}T23:59:59`);
    return Math.ceil((due - today) / (1000 * 60 * 60 * 24));
  };

  const formatMessageText = (text) => {
    if (!text) return null;
    const parts = text.split(/(\*[^*]+\*)/g);
    return parts.map((part, idx) =>
      part.startsWith('*') && part.endsWith('*') ? (
        <strong key={idx} className="font-semibold text-emerald-900">
          {part.slice(1, -1)}
        </strong>
      ) : (
        <span key={idx}>{part}</span>
      )
    );
  };

  // --- CONTADORES & FILTROS ---
  const myCount = chats.filter((c) => c.assignedTo === currentAgent.id && c.status === 'active').length;
  const queueCount = chats.filter((c) => c.status === 'queue').length;

  const filteredChats = chats.filter((chat) => {
    const matchesSearch =
      chat.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      chat.customerPhone.includes(searchTerm);
    if (!matchesSearch) return false;
    if (chatTab === 'my') return chat.assignedTo === currentAgent.id;
    return chat.status === 'queue';
  });

  const activeChat = chats.find((c) => c.id === selectedChatId) || filteredChats[0] || null;
  const assignedAgent = activeChat?.assignedTo ? agents.find((a) => a.id === activeChat.assignedTo) : null;
  const isLockedByOther = Boolean(activeChat?.assignedTo && activeChat.assignedTo !== currentAgent.id);

  // --- LOGIN / LOGOUT ---
  const handleLogin = (e) => {
    e.preventDefault();
    if (loginMode === 'device') {
      const code = pairingCodeInput.trim().toUpperCase();
      const foundDev = devices.find((d) => d.code === code);
      if (!foundDev) {
        showToast('Código de pareamento inválido. Ex: ZP-9104', 'error');
        return;
      }
      if (foundDev.status === 'Offline') {
        showToast('Esta máquina foi desconectada pelo gerente.', 'error');
        return;
      }
      if (foundDev.codeUsed) {
        showToast('Este código já foi utilizado. Gere um novo em Máquinas.', 'error');
        return;
      }
      const matchedAgent = agents.find((a) => a.name === foundDev.agentName) || agents[0];
      const newToken = `tok_${Math.random().toString(36).slice(2, 10)}`;
      const updatedDev = {
        ...foundDev,
        status: 'Online',
        lastSeen: 'Agora mesmo',
        codeUsed: true,
        token: newToken,
      };
      setDevices((prev) => prev.map((d) => (d.id === foundDev.id ? updatedDev : d)));
      setConnectedDevice(updatedDev);
      setCurrentAgent(matchedAgent);
      setIsAuthenticated(true);
      setUserRole('client');
      setLoggedTenant(INITIAL_TENANTS[0]);
      setActiveView(clientFeatures.chat ? 'chat' : 'logistics');
      showToast(`Máquina "${updatedDev.name}" autenticada com sucesso!`);
      return;
    }
    if (loginMode === 'admin') {
      if (loginUser === 'admin' && loginPass === 'admin') {
        setIsAuthenticated(true);
        setUserRole('admin');
        setActiveView('admin');
        showToast('Bem-vindo ao Painel Administrador!');
      } else {
        showToast('Use admin / admin para entrar como Administrador.', 'error');
      }
      return;
    }

    const found = tenants.find((t) => t.username === loginUser && t.password === loginPass);
    if (found) {
      setIsAuthenticated(true);
      setUserRole('client');
      setLoggedTenant(found);
      setActiveView(clientFeatures.chat ? 'chat' : clientFeatures.logistics ? 'logistics' : 'billing');
      setDismissExpiryBanner(false);
      showToast(`Bem-vindo, ${found.company}!`);
    } else {
      showToast('Usuário ou senha inválidos. Tente: vespor / 123', 'error');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserRole(null);
    setLoginUser('');
    setLoginPass('');
  };

  // --- AÇÕES DO CHAT ---
  const handleAssumeChat = (chatId) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId ? { ...c, assignedTo: currentAgent.id, status: 'active', unread: 0 } : c
      )
    );
    setSelectedChatId(chatId);
    setChatTab('my');
    showToast(`Conversa assumida por ${currentAgent.name}!`);
  };

  const handleResolveChat = (chatId) => {
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, status: 'resolved' } : c)));
    showToast('Atendimento marcado como resolvido!');
  };

  const handleReopenChat = (chatId) => {
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, status: 'active' } : c)));
    showToast('Atendimento reaberto!');
  };

  const handleTransferChat = (chatId, newAgentId) => {
    const target = agents.find((a) => a.id === newAgentId);
    if (!target) return;
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, assignedTo: newAgentId, status: 'active' } : c)));
    showToast(`Conversa transferida para ${target.name}!`);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeChat || isLockedByOther || activeChat.status === 'resolved') return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const rawText = messageInput.trim();
    const finalText = autoSign ? `*${currentAgent.name}:*\n${rawText}` : rawText;

    // Envio real se conectado no modo real
    if (waMode === 'real' && isWaConnected && waConfig.apiUrl && waConfig.instance && waConfig.apiKey) {
      try {
        if (waConfig.provider === 'meta') {
          await fetch(`${waConfig.apiUrl.replace(/\/$/, '')}/${waConfig.instance}/messages`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${waConfig.apiKey}`,
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: activeChat.customerPhone.replace(/\D/g, ''),
              type: 'text',
              text: { body: finalText },
            }),
          });
        } else {
          await fetch(`${waConfig.apiUrl.replace(/\/$/, '')}/message/sendText/${waConfig.instance}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: waConfig.apiKey,
            },
            body: JSON.stringify({
              number: activeChat.customerPhone.replace(/\D/g, ''),
              text: finalText,
            }),
          });
        }
      } catch {
        showToast('Mensagem exibida localmente (falha ao enviar pela API externa).', 'error');
      }
    }

    const newMsg = {
      id: `m-${Date.now()}`,
      from: 'agent',
      text: finalText,
      time: timeStr,
    };

    setChats((prev) =>
      prev.map((c) =>
        c.id === activeChat.id
          ? { ...c, messages: [...c.messages, newMsg], lastTime: timeStr }
          : c
      )
    );
    setMessageInput('');
  };

  // --- AÇÕES DE VENDEDORES ---
  const handleAddAgent = (e) => {
    e.preventDefault();
    if (!newAgentName.trim()) return;
    const initials = newAgentName
      .trim()
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
    const colors = ['bg-emerald-600', 'bg-blue-600', 'bg-purple-600', 'bg-amber-600', 'bg-rose-600'];
    const newAg = {
      id: `ag-${Date.now()}`,
      name: newAgentName.trim(),
      role: newAgentRole.trim() || 'Vendedor',
      avatar: initials || 'VD',
      color: colors[agents.length % colors.length],
    };
    setAgents((prev) => [...prev, newAg]);
    setNewAgentName('');
    setNewAgentRole('Vendedor');
    setShowNewAgentModal(false);
    showToast(`Vendedor ${newAg.name} cadastrado com sucesso!`);
  };

  // --- AÇÕES DO ADMINISTRADOR ---
  const handleCreateTestUser = () => {
    const suffix = Math.floor(100 + Math.random() * 900);
    const testUser = {
      id: `tn-test-${Date.now()}`,
      company: `Loja Teste ${suffix}`,
      owner: 'Usuário Teste',
      phone: '(37) 99999-0000',
      plan: 'Profissional',
      status: 'Ativo',
      dueDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      username: `teste${suffix}`,
      password: `${suffix}123`,
      sensitiveAllowed: true,
      sensitiveRequested: false,
    };
    setTenants((prev) => [testUser, ...prev]);
    showToast(`Usuário teste criado! Login: ${testUser.username} | Senha: ${testUser.password}`);
  };

  const handleAddTenant = (e) => {
    e.preventDefault();
    if (!newTenantCompany.trim() || !newTenantUser.trim() || !newTenantPass.trim()) return;
    const tenant = {
      id: `tn-${Date.now()}`,
      company: newTenantCompany.trim(),
      owner: newTenantOwner.trim() || 'Responsável',
      phone: newTenantPhone.trim() || 'Não informado',
      plan: newTenantPlan,
      status: 'Ativo',
      dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      username: newTenantUser.trim(),
      password: newTenantPass.trim(),
      sensitiveAllowed: false,
      sensitiveRequested: false,
    };
    setTenants((prev) => [tenant, ...prev]);
    setShowNewTenantModal(false);
    setNewTenantCompany('');
    setNewTenantOwner('');
    setNewTenantPhone('');
    setNewTenantUser('');
    setNewTenantPass('');
    showToast(`Cliente ${tenant.company} liberado com sucesso!`);
  };

  const handleRequestSensitiveData = (tenantId) => {
    setTenants((prev) =>
      prev.map((t) => (t.id === tenantId ? { ...t, sensitiveRequested: true } : t))
    );
    showToast('Solicitação de confirmação enviada ao cliente (LGPD).');
  };

  const handleToggleSensitiveAccess = (tenantId, allow) => {
    setTenants((prev) =>
      prev.map((t) =>
        t.id === tenantId ? { ...t, sensitiveAllowed: allow, sensitiveRequested: false } : t
      )
    );
    showToast(allow ? 'Dados sensíveis autorizados pelo cliente!' : 'Dados sensíveis ocultados novamente.');
  };

  // --- CONEXÃO REAL WHATSAPP (API) ---
  const handleCheckRealStatus = async () => {
    if (!waConfig.apiUrl || !waConfig.instance || !waConfig.apiKey) {
      setWaError('Preencha URL da API, Instância / Phone ID e Token / API Key.');
      return;
    }
    setWaError('');
    setWaLoading(true);
    try {
      if (waConfig.provider === 'meta') {
        const res = await fetch(`${waConfig.apiUrl.replace(/\/$/, '')}/${waConfig.instance}`, {
          headers: { Authorization: `Bearer ${waConfig.apiKey}` },
        });
        if (!res.ok) throw new Error('Token ou Phone Number ID inválido na API da Meta.');
        setIsWaConnected(true);
        setShowWaModal(false);
        showToast('Conectado à API Oficial da Meta com sucesso!');
      } else {
        const res = await fetch(`${waConfig.apiUrl.replace(/\/$/, '')}/instance/connectionState/${waConfig.instance}`, {
          headers: { apikey: waConfig.apiKey },
        });
        if (!res.ok) throw new Error('Não foi possível conectar na Evolution API.');
        setIsWaConnected(true);
        setShowWaModal(false);
        showToast('Conectado à Evolution API com sucesso!');
      }
    } catch (err) {
      setWaError(err.message || 'Falha ao verificar status da API.');
    } finally {
      setWaLoading(false);
    }
  };

  const baseUrl = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const clientLink = `${baseUrl}?acesso=cliente`;
  const adminLink = `${baseUrl}?acesso=admin`;

  const daysUntilDue = loggedTenant ? getDaysUntilDue(loggedTenant.dueDate) : 30;
  const shouldShowExpiryBanner =
    userRole === 'client' && clientFeatures.expiryBanner && !dismissExpiryBanner && daysUntilDue <= 5;

  // --- TELA DE LOGIN ---
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 flex items-center justify-center p-4">
        {toast && (
          <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white ${toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'}`}>
            {toast.msg}
          </div>
        )}

        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-emerald-600 p-6 text-white text-center">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">ZapEquipe</h1>
            <p className="text-emerald-100 text-sm mt-1">Multi-Atendimento Profissional para WhatsApp</p>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => setLoginMode('client')}
                className={`py-2 text-xs font-semibold rounded-lg transition ${loginMode === 'client' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Cliente
              </button>
              <button
                type="button"
                onClick={() => setLoginMode('device')}
                className={`py-2 text-xs font-semibold rounded-lg transition ${loginMode === 'device' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Parear Máquina
              </button>
              <button
                type="button"
                onClick={() => setLoginMode('admin')}
                className={`py-2 text-xs font-semibold rounded-lg transition ${loginMode === 'admin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Admin
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {loginMode === 'device' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                    Código de Pareamento Único
                  </label>
                  <input
                    type="text"
                    value={pairingCodeInput}
                    onChange={(e) => setPairingCodeInput(e.target.value)}
                    placeholder="Ex: ZP-9104"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono uppercase tracking-wider text-center"
                    required
                  />
                  <p className="text-[11px] text-slate-500 mt-2 text-center">
                    Gere o código em <strong>Máquinas &gt; Conectar</strong> no painel do lojista.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Usuário</label>
                    <input
                      type="text"
                      value={loginUser}
                      onChange={(e) => setLoginUser(e.target.value)}
                      placeholder={loginMode === 'admin' ? 'admin' : 'vespor'}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Senha</label>
                    <input
                      type="password"
                      value={loginPass}
                      onChange={(e) => setLoginPass(e.target.value)}
                      placeholder={loginMode === 'admin' ? 'admin' : '123'}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                      required
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                className={`w-full py-3 rounded-xl font-semibold text-white transition shadow-sm ${
                  loginMode === 'admin'
                    ? 'bg-slate-900 hover:bg-slate-800'
                    : loginMode === 'device'
                    ? 'bg-blue-600 hover:bg-blue-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {loginMode === 'admin'
                  ? 'Entrar como Administrador'
                  : loginMode === 'device'
                  ? 'Autenticar Máquina'
                  : 'Entrar no Painel'}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-2">
              <p className="text-center font-medium text-slate-600">
                Demo: <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">{loginMode === 'admin' ? 'admin / admin' : 'vespor / 123'}</span>
              </p>
              <div className="flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => handleCopyLink(clientLink, 'Link do Cliente')}
                  className="text-emerald-700 hover:underline flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Link Cliente
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => handleCopyLink(adminLink, 'Link do Admin')}
                  className="text-slate-700 hover:underline flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Link Admin
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- VARIÁVEIS AUXILIARES DA LOGÍSTICA ---
  const filteredLogisticsChats = chats.filter((c) => {
    if (logisticsAgentFilter === 'all') return true;
    if (logisticsAgentFilter === 'queue') return !c.assignedTo;
    return c.assignedTo === logisticsAgentFilter;
  });
  const selectedLogisticsChat = chats.find((c) => c.id === selectedLogisticsChatId);

  return (
    <div className="h-screen flex flex-col bg-slate-100 text-slate-900 overflow-hidden">
      {/* TOAST */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white ${toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'}`}>
          {toast.msg}
        </div>
      )}

      {/* BANNER DE VENCIMENTO DA ASSINATURA (CLIENTE) */}
      {shouldShowExpiryBanner && (
        <div className={`px-4 py-2.5 flex items-center justify-between text-sm text-white ${daysUntilDue <= 0 ? 'bg-rose-600' : 'bg-amber-600'}`}>
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {daysUntilDue <= 0
                ? 'Sua assinatura venceu! Renove agora para evitar o bloqueio do atendimento.'
                : `Sua assinatura vence em ${daysUntilDue} ${daysUntilDue === 1 ? 'dia' : 'dias'} (${loggedTenant.dueDate}).`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {clientFeatures.billing && (
              <button
                onClick={() => setActiveView('billing')}
                className="px-3 py-1 bg-white text-slate-900 font-semibold rounded-lg text-xs hover:bg-slate-100"
              >
                Renovar agora
              </button>
            )}
            <button onClick={() => setDismissExpiryBanner(true)} className="p-1 hover:bg-white/20 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* CABEÇALHO PRINCIPAL */}
      <header className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold shrink-0">
            <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-sm sm:text-base text-slate-900 leading-tight truncate">ZapEquipe</h1>
            <p className="text-[11px] sm:text-xs text-slate-500 truncate">
              {userRole === 'admin' ? 'Painel Administrador Geral' : loggedTenant.company}
            </p>
          </div>
        </div>

        {/* AÇÕES DIREITA (MOBILE & DESKTOP) */}
        <div className="flex items-center gap-1.5 sm:gap-2 order-2 sm:order-3">
          {userRole === 'client' && (
            <button
              onClick={() => setShowDevicesModal(true)}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 transition"
              title="Conectar e gerenciar máquinas"
            >
              <Smartphone className="w-4 h-4 shrink-0 text-emerald-600" />
              <span className="hidden sm:inline">Máquinas ({devices.filter((d) => d.status === 'Online').length})</span>
              <span className="sm:hidden">{devices.filter((d) => d.status === 'Online').length}</span>
            </button>
          )}
          {userRole === 'client' && clientFeatures.whatsappConnect && (
            <button
              onClick={() => setShowWaModal(true)}
              className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${isWaConnected ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'}`}
            >
              <QrCode className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{isWaConnected ? 'WhatsApp Conectado' : 'Conectar WhatsApp'}</span>
              <span className="sm:hidden">{isWaConnected ? 'Conectado' : 'Conectar'}</span>
            </button>
          )}

          <button
            onClick={handleLogout}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-rose-600 transition"
            title="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* NAVEGAÇÃO */}
        <nav className="w-full sm:w-auto order-3 sm:order-2 flex items-center justify-center sm:justify-start gap-1 bg-slate-100 p-1 rounded-xl overflow-x-auto">
          {userRole === 'client' && (
            <>
              {clientFeatures.chat && (
                <button
                  onClick={() => { setActiveView('chat'); setMobileShowChat(false); }}
                  className={`flex-1 sm:flex-none justify-center px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap ${activeView === 'chat' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  <MessageSquare className="w-4 h-4" /> Atendimento
                </button>
              )}
              {clientFeatures.logistics && (
                <button
                  onClick={() => setActiveView('logistics')}
                  className={`flex-1 sm:flex-none justify-center px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap ${activeView === 'logistics' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  <BarChart3 className="w-4 h-4" /> Logística
                </button>
              )}
              {clientFeatures.billing && (
                <button
                  onClick={() => setActiveView('billing')}
                  className={`flex-1 sm:flex-none justify-center px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap ${activeView === 'billing' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  <CreditCard className="w-4 h-4" /> Planos
                </button>
              )}
            </>
          )}

          {userRole === 'admin' && (
            <button
              onClick={() => setActiveView('admin')}
              className="w-full sm:w-auto justify-center px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 bg-white text-slate-900 shadow-sm"
            >
              <Shield className="w-4 h-4" /> Liberar Acessos
            </button>
          )}
        </nav>
      </header>

      {/* --- VISÃO 1: ATENDIMENTO (CHAT) --- */}
      {activeView === 'chat' && (
        <div className="flex-1 flex overflow-hidden relative">
          {/* Sidebar de conversas (100% no celular quando lista estiver aberta) */}
          <aside className={`${mobileShowChat ? 'hidden md:flex' : 'flex'} w-full md:w-80 bg-white border-r border-slate-200 flex-col shrink-0`}>
            <div className="p-3 border-b border-slate-200 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 uppercase">Atendendo como</span>
                <select
                  value={currentAgent.id}
                  onChange={(e) => setCurrentAgent(agents.find((a) => a.id === e.target.value) || agents[0])}
                  className="text-xs font-semibold bg-slate-100 px-2 py-1 rounded-lg border-none focus:ring-2 focus:ring-emerald-500"
                >
                  {agents.map((ag) => (
                    <option key={ag.id} value={ag.id}>{ag.name}</option>
                  ))}
                </select>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar cliente..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setChatTab('my')}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition ${chatTab === 'my' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'}`}
                >
                  Meus ({myCount})
                </button>
                <button
                  onClick={() => setChatTab('queue')}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition ${chatTab === 'queue' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'}`}
                >
                  Fila ({queueCount})
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredChats.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-400">Nenhuma conversa encontrada.</div>
              ) : (
                filteredChats.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => {
                      setSelectedChatId(chat.id);
                      setMobileShowChat(true);
                    }}
                    className={`w-full p-3 text-left flex items-start gap-3 hover:bg-slate-50 transition ${activeChat?.id === chat.id ? 'bg-emerald-50/70' : ''}`}
                  >
                    <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-semibold text-slate-600 shrink-0">
                      {chat.customerName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <p className="font-semibold text-sm text-slate-900 truncate">{chat.customerName}</p>
                        <span className="text-[11px] text-slate-400">{chat.lastTime}</span>
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {chat.messages[chat.messages.length - 1]?.text.replace(/\*/g, '')}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        {chat.status === 'resolved' && (
                          <span className="text-[10px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-medium">Resolvido</span>
                        )}
                        {chat.unread > 0 && (
                          <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded-full font-bold">{chat.unread}</span>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </aside>

          {/* Área de mensagens (oculta no celular enquanto usuário navega na lista) */}
          <main className={`${mobileShowChat ? 'flex' : 'hidden md:flex'} flex-1 flex-col bg-[#efeae2] relative w-full min-w-0`}>
            {!activeChat ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-sm gap-2">
                <div className="w-16 h-16 rounded-full bg-white/70 flex items-center justify-center shadow-sm">
                  <MessageSquare className="w-8 h-8 text-emerald-600/70" />
                </div>
                <p className="font-semibold text-slate-700">Nenhuma conversa selecionada</p>
                <p className="text-xs text-slate-500">Escolha um cliente na lista ao lado para iniciar o atendimento.</p>
              </div>
            ) : (
              <>
                {/* Cabeçalho do chat */}
                <div className="bg-[#f0f2f5] border-b border-slate-200 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileShowChat(false)}
                      className="md:hidden p-1.5 -ml-1 rounded-full text-slate-600 hover:bg-slate-200/70 shrink-0"
                      aria-label="Voltar para lista de conversas"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center shrink-0 shadow-sm text-sm">
                      {activeChat.customerName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-semibold text-slate-900 truncate flex items-center gap-2">
                        {activeChat.customerName}
                        {activeChat.status === 'resolved' && (
                          <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full font-semibold">Resolvido</span>
                        )}
                      </h2>
                      <p className="text-xs text-slate-500 truncate">
                        {activeChat.customerPhone} • {assignedAgent ? `Atendente: ${assignedAgent.name}` : 'Na Fila Geral'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!activeChat.assignedTo && (
                      <button
                        onClick={() => handleAssumeChat(activeChat.id)}
                        className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 shadow-sm"
                      >
                        Assumir Conversa
                      </button>
                    )}
                    {activeChat.assignedTo && !isLockedByOther && activeChat.status === 'active' && (
                      <>
                        <div className="hidden sm:flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2 py-1">
                          <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500" />
                          <select
                            value={activeChat.assignedTo}
                            onChange={(e) => handleTransferChat(activeChat.id, e.target.value)}
                            className="text-xs font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                            title="Transferir para outro vendedor"
                          >
                            {agents.map((ag) => (
                              <option key={ag.id} value={ag.id}>{ag.name}</option>
                            ))}
                          </select>
                        </div>
                        <button
                          onClick={() => handleResolveChat(activeChat.id)}
                          className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 flex items-center gap-1 shadow-sm"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Finalizar
                        </button>
                      </>
                    )}
                    {activeChat.status === 'resolved' && (
                      <button
                        onClick={() => handleReopenChat(activeChat.id)}
                        className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Reabrir
                      </button>
                    )}
                  </div>
                </div>

                {/* Lista de mensagens com visual WhatsApp */}
                <div
                  className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 space-y-2.5"
                  style={{
                    backgroundImage: 'radial-gradient(rgba(0,0,0,0.045) 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                  }}
                >
                  <div className="flex justify-center mb-3">
                    <span className="bg-white/90 text-slate-500 text-[11px] font-medium px-3 py-1 rounded-lg shadow-sm border border-slate-200/60">
                      Hoje • Atendimento via ZapEquipe
                    </span>
                  </div>
                  {activeChat.messages.map((m) => (
                    <div key={m.id} className={`flex ${m.from === 'agent' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] sm:max-w-[65%] rounded-2xl px-3.5 py-2 shadow-sm text-sm whitespace-pre-wrap leading-relaxed ${
                          m.from === 'agent'
                            ? 'bg-[#d9fdd3] text-slate-900 rounded-tr-sm'
                            : 'bg-white text-slate-900 rounded-tl-sm'
                        }`}
                      >
                        <div>{formatMessageText(m.text)}</div>
                        <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-slate-500">
                          <span>{m.time}</span>
                          {m.from === 'agent' && <CheckCheck className="w-3.5 h-3.5 text-sky-500" />}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Barra de Respostas Rápidas */}
                {showQuickReplies && !isLockedByOther && activeChat.status !== 'resolved' && (
                  <div className="bg-white border-t border-slate-200 px-3 py-2 flex flex-wrap gap-2">
                    {QUICK_REPLIES.map((qr) => (
                      <button
                        key={qr.label}
                        type="button"
                        onClick={() => {
                          setMessageInput(qr.text);
                          setShowQuickReplies(false);
                        }}
                        className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full text-xs font-medium transition"
                      >
                        ⚡ {qr.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Campo de envio estilo WhatsApp Web */}
                <form onSubmit={handleSendMessage} className="bg-[#f0f2f5] border-t border-slate-200 px-3 py-2.5 flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowQuickReplies((prev) => !prev)}
                    disabled={isLockedByOther || activeChat.status === 'resolved'}
                    className={`p-2 rounded-full transition disabled:opacity-40 ${showQuickReplies ? 'bg-emerald-100 text-emerald-700' : 'text-slate-600 hover:bg-slate-200/70'}`}
                    title="Respostas rápidas"
                  >
                    <Zap className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast('Envio de emojis e anexos disponível na integração completa.')}
                    className="hidden sm:inline-flex p-2 rounded-full text-slate-600 hover:bg-slate-200/70 transition"
                    title="Anexar arquivo"
                  >
                    <Paperclip className="w-5 h-5" />
                  </button>
                  <label className="hidden md:flex items-center gap-1.5 text-xs text-slate-600 px-2 py-1 rounded-lg bg-white border border-slate-200 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoSign}
                      onChange={(e) => setAutoSign(e.target.checked)}
                      className="rounded text-emerald-600"
                    />
                    Assinar
                  </label>
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    disabled={isLockedByOther || activeChat.status === 'resolved'}
                    placeholder={
                      activeChat.status === 'resolved'
                        ? 'Atendimento finalizado — clique em Reabrir para responder'
                        : isLockedByOther
                        ? 'Conversa atribuída a outro vendedor'
                        : 'Digite uma mensagem...'
                    }
                    className="flex-1 px-4 py-2.5 bg-white rounded-full border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={isLockedByOther || activeChat.status === 'resolved'}
                    className="p-2.5 bg-emerald-600 text-white rounded-full hover:bg-emerald-700 disabled:opacity-50 shadow-sm transition"
                    title="Enviar mensagem"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </main>
        </div>
      )}

      {/* --- VISÃO 2: LOGÍSTICA & VENDEDORES --- */}
      {activeView === 'logistics' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Painel de Logística & Vendedores</h2>
              <p className="text-sm text-slate-500">Cadastre vendedores, acompanhe o desempenho individual e audite conversas.</p>
            </div>
            <button
              onClick={() => setShowNewAgentModal(true)}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-emerald-700"
            >
              <UserPlus className="w-4 h-4" /> Cadastrar Vendedor
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold text-slate-500 uppercase">Atendimentos Ativos</p>
              <p className="text-3xl font-bold text-emerald-600 mt-1">{chats.filter((c) => c.status === 'active').length}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold text-slate-500 uppercase">Na Fila Geral</p>
              <p className="text-3xl font-bold text-amber-600 mt-1">{chats.filter((c) => c.status === 'queue').length}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold text-slate-500 uppercase">Resolvidos</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">{chats.filter((c) => c.status === 'resolved').length}</p>
            </div>
          </div>

          {/* Relatório por Vendedor */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4">Relatório Individual por Vendedor</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {agents.map((ag) => {
                const agChats = chats.filter((c) => c.assignedTo === ag.id);
                const resolved = agChats.filter((c) => c.status === 'resolved').length;
                const active = agChats.filter((c) => c.status === 'active').length;
                const sentMsgs = agChats.reduce((acc, c) => acc + c.messages.filter((m) => m.from === 'agent').length, 0);
                return (
                  <div key={ag.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-9 h-9 rounded-full ${ag.color} text-white flex items-center justify-center font-bold text-xs`}>
                        {ag.avatar}
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-slate-900">{ag.name}</p>
                        <p className="text-xs text-slate-500">{ag.role}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="bg-white p-2 rounded-lg border border-slate-100">
                        <p className="font-bold text-emerald-600">{active}</p>
                        <p className="text-slate-500">Ativos</p>
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-slate-100">
                        <p className="font-bold text-slate-900">{resolved}</p>
                        <p className="text-slate-500">Resolv.</p>
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-slate-100">
                        <p className="font-bold text-blue-600">{sentMsgs}</p>
                        <p className="text-slate-500">Msgs</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Filtro de Conversas por Vendedor */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="font-bold text-slate-900">Histórico de Conversas</h3>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400" />
                <select
                  value={logisticsAgentFilter}
                  onChange={(e) => setLogisticsAgentFilter(e.target.value)}
                  className="text-sm border border-slate-200 rounded-xl px-3 py-1.5"
                >
                  <option value="all">Todos os vendedores</option>
                  <option value="queue">Fila Geral (Sem vendedor)</option>
                  {agents.map((ag) => (
                    <option key={ag.id} value={ag.id}>{ag.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {filteredLogisticsChats.map((chat) => {
                const ag = agents.find((a) => a.id === chat.assignedTo);
                return (
                  <div key={chat.id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm text-slate-900">{chat.customerName}</p>
                      <p className="text-xs text-slate-500">
                        Vendedor: <span className="font-medium text-slate-700">{ag ? ag.name : 'Fila Geral'}</span> • {chat.messages.length} mensagens
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedLogisticsChatId(chat.id)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                    >
                      Ver conversa
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* --- VISÃO 3: PLANOS & CHECKOUT --- */}
      {activeView === 'billing' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl w-full mx-auto space-y-6">
          <div className="text-center">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" /> 7 Dias Grátis para Testar
            </span>
            <h2 className="text-2xl font-bold text-slate-900">Planos & Assinatura</h2>
            <p className="text-sm text-slate-500 mt-1">Escolha o plano ideal para sua equipe atender no WhatsApp.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((plan) => (
              <button
                key={plan.id}
                onClick={() => { setSelectedPlan(plan.name); setPaymentSuccess(false); }}
                className={`text-left p-5 rounded-2xl border-2 transition bg-white ${selectedPlan === plan.name ? 'border-emerald-600 shadow-md' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <p className="font-bold text-slate-900">{plan.name}</p>
                <p className="text-3xl font-extrabold text-emerald-600 mt-2">{plan.price}<span className="text-xs font-normal text-slate-500">/mês</span></p>
                <p className="text-xs text-slate-500 mt-2">{plan.desc}</p>
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-3">Forma de Pagamento ({selectedPlan})</h3>
            <div className="flex gap-2 mb-4">
              {['pix', 'cartao', 'boleto'].map((m) => (
                <button
                  key={m}
                  onClick={() => setPaymentMethod(m)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase border ${paymentMethod === m ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700 border-slate-200'}`}
                >
                  {m === 'cartao' ? 'Cartão' : m}
                </button>
              ))}
            </div>

            {paymentSuccess ? (
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl text-sm font-medium flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" /> Pagamento / Teste Grátis confirmado com sucesso!
              </div>
            ) : (
              <button
                onClick={() => {
                  setPaymentSuccess(true);
                  showToast(`Plano ${selectedPlan} ativado com sucesso!`);
                }}
                className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold text-sm hover:bg-emerald-700"
              >
                Confirmar Assinatura ({paymentMethod.toUpperCase()})
              </button>
            )}
          </div>
        </div>
      )}

      {/* --- VISÃO 4: PAINEL ADMINISTRADOR --- */}
      {activeView === 'admin' && userRole === 'admin' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Painel Administrador — Liberar Acessos</h2>
              <p className="text-sm text-slate-500">Controle clientes, privacidade LGPD, funções visíveis e integrações.</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCreateTestUser}
                className="px-4 py-2 bg-amber-500 text-white rounded-xl text-xs font-bold hover:bg-amber-600"
              >
                Criar Usuário Teste
              </button>
              <button
                onClick={() => setShowNewTenantModal(true)}
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" /> Novo Cliente
              </button>
            </div>
          </div>

          {/* Links de acesso rápido */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-emerald-700 uppercase">Link do Cliente (Lojista)</p>
                <p className="text-xs text-slate-500 truncate mt-0.5">{clientLink}</p>
              </div>
              <button onClick={() => handleCopyLink(clientLink, 'Link do Cliente')} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-semibold shrink-0">
                Copiar
              </button>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-700 uppercase">Link do Administrador</p>
                <p className="text-xs text-slate-500 truncate mt-0.5">{adminLink}</p>
              </div>
              <button onClick={() => handleCopyLink(adminLink, 'Link do Admin')} className="px-3 py-1.5 bg-slate-100 text-slate-800 rounded-lg text-xs font-semibold shrink-0">
                Copiar
              </button>
            </div>
          </div>

          {/* Tabela de Clientes com Privacidade LGPD */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 font-bold text-slate-900">
              Clientes Cadastrados (Proteção LGPD Ativa)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Empresa</th>
                    <th className="px-4 py-3">Plano / Venc.</th>
                    <th className="px-4 py-3">Dados Sensíveis (Tel / Login)</th>
                    <th className="px-4 py-3 text-right">Privacidade LGPD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tenants.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{t.company}</p>
                        <p className="text-xs text-slate-500">{t.owner}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold">{t.plan}</p>
                        <p className="text-slate-500">{t.dueDate}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono">
                        {t.sensitiveAllowed ? (
                          <div>
                            <p>{t.phone}</p>
                            <p className="text-emerald-700">User: {t.username} | Pass: {t.password}</p>
                          </div>
                        ) : (
                          <span className="text-slate-400">•••••• (Aguardando confirmação)</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!t.sensitiveAllowed && !t.sensitiveRequested && (
                          <button onClick={() => handleRequestSensitiveData(t.id)} className="px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold">
                            Solicitar confirmação
                          </button>
                        )}
                        {!t.sensitiveAllowed && t.sensitiveRequested && (
                          <button onClick={() => handleToggleSensitiveAccess(t.id, true)} className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-semibold">
                            Simular confirmação
                          </button>
                        )}
                        {t.sensitiveAllowed && (
                          <button onClick={() => handleToggleSensitiveAccess(t.id, false)} className="px-3 py-1 bg-rose-50 text-rose-700 rounded-lg text-xs font-semibold">
                            Ocultar novamente
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Funções Editáveis do Cliente */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-3">Funções Disponíveis no Acesso do Cliente (Editável)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { key: 'chat', label: 'Atendimento WhatsApp' },
                { key: 'logistics', label: 'Painel de Logística' },
                { key: 'billing', label: 'Planos & Pagamento' },
                { key: 'whatsappConnect', label: 'Conexão com WhatsApp' },
                { key: 'expiryBanner', label: 'Aviso de Vencimento' },
                { key: 'lgpd', label: 'Privacidade LGPD' },
              ].map((feat) => (
                <div key={feat.key} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="text-xs font-semibold text-slate-800">{feat.label}</span>
                  <button
                    onClick={() => setClientFeatures((prev) => ({ ...prev, [feat.key]: !prev[feat.key] }))}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${clientFeatures[feat.key] ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-700'}`}
                  >
                    {clientFeatures[feat.key] ? 'Ativa' : 'Inativa'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Valores e Planos Editáveis (Admin) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-bold text-slate-900">Planos & Valores (Editável)</h3>
                <p className="text-xs text-slate-500">Altere nomes, preços e descrições — atualiza na hora na tela de Planos do cliente.</p>
              </div>
              <button
                type="button"
                onClick={() => showToast('Valores dos planos atualizados para os clientes!')}
                className="px-4 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700"
              >
                Salvar Valores
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plans.map((plan) => (
                <div key={plan.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nome do Plano</label>
                    <input
                      type="text"
                      value={plan.name}
                      onChange={(e) => handleUpdatePlan(plan.id, 'name', e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Valor Mensal</label>
                    <input
                      type="text"
                      value={plan.price}
                      onChange={(e) => handleUpdatePlan(plan.id, 'price', e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-bold text-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Descrição</label>
                    <textarea
                      rows={2}
                      value={plan.desc}
                      onChange={(e) => handleUpdatePlan(plan.id, 'desc', e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Integrações do Sistema */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-3">Integrações do Sistema (Configuração Futura)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm flex items-center gap-1.5"><Smartphone className="w-4 h-4 text-emerald-600" /> Motor WhatsApp</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${waConfig.apiKey ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {waConfig.apiKey ? 'Configurado' : 'Pendente'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">API Oficial da Meta ou Evolution API.</p>
                <button onClick={() => setActiveIntegrationModal('whatsapp')} className="w-full py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold">
                  Configurar WhatsApp
                </button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm flex items-center gap-1.5"><Database className="w-4 h-4 text-blue-600" /> Banco de Dados</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${dbConfig.projectUrl ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {dbConfig.projectUrl ? 'Configurado' : 'Pendente'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">Supabase ou Firebase em tempo real.</p>
                <button onClick={() => setActiveIntegrationModal('database')} className="w-full py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold">
                  Configurar Banco
                </button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm flex items-center gap-1.5"><Globe className="w-4 h-4 text-purple-600" /> Hospedagem & Webhook</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${hostingConfig.appUrl ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {hostingConfig.appUrl ? 'Configurado' : 'Pendente'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">Vercel, Netlify ou domínio próprio.</p>
                <button onClick={() => setActiveIntegrationModal('hosting')} className="w-full py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold">
                  Configurar Hospedagem
                </button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm flex items-center gap-1.5"><CreditCard className="w-4 h-4 text-emerald-600" /> Pagamentos</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${paymentConfig.apiKey || paymentConfig.pixKey ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {paymentConfig.apiKey || paymentConfig.pixKey ? 'Configurado' : 'Pendente'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">Asaas, Mercado Pago, Stripe ou Pix.</p>
                <button onClick={() => setActiveIntegrationModal('payment')} className="w-full py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold">
                  Configurar Pagamentos
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: CONECTAR WHATSAPP --- */}
      {showWaModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">Conectar WhatsApp</h3>
              <button onClick={() => setShowWaModal(false)} className="p-1 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button onClick={() => setWaMode('simulation')} className={`py-1.5 text-xs font-semibold rounded-lg ${waMode === 'simulation' ? 'bg-white shadow-sm' : 'text-slate-600'}`}>Simulação</button>
              <button onClick={() => setWaMode('real')} className={`py-1.5 text-xs font-semibold rounded-lg ${waMode === 'real' ? 'bg-white shadow-sm' : 'text-slate-600'}`}>Conexão Real (API)</button>
            </div>

            {waMode === 'simulation' ? (
              <div className="text-center space-y-3 py-4">
                <QrCode className="w-24 h-24 mx-auto text-slate-800" />
                <p className="text-xs text-slate-500">Modo demonstração para testar o fluxo sem API externa.</p>
                <button
                  onClick={() => { setIsWaConnected(true); setShowWaModal(false); showToast('WhatsApp conectado em modo simulação!'); }}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold"
                >
                  Simular Conexão
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">Provedor ativo: <strong className="text-slate-800">{waConfig.provider === 'meta' ? 'API Oficial da Meta' : 'Evolution API'}</strong></p>
                {waError && <p className="text-xs text-rose-600 bg-rose-50 p-2 rounded-lg">{waError}</p>}
                <input type="text" value={waConfig.apiUrl} onChange={(e) => setWaConfig({ ...waConfig, apiUrl: e.target.value })} placeholder="URL da API" className="w-full px-3 py-2 border rounded-xl text-xs" />
                <input type="text" value={waConfig.instance} onChange={(e) => setWaConfig({ ...waConfig, instance: e.target.value })} placeholder={waConfig.provider === 'meta' ? 'Phone Number ID' : 'Nome da Instância'} className="w-full px-3 py-2 border rounded-xl text-xs" />
                <input type="password" value={waConfig.apiKey} onChange={(e) => setWaConfig({ ...waConfig, apiKey: e.target.value })} placeholder="Token / API Key" className="w-full px-3 py-2 border rounded-xl text-xs" />
                <button onClick={handleCheckRealStatus} disabled={waLoading} className="w-full py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold">
                  {waLoading ? 'Verificando...' : 'Testar / Verificar Status'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- MODAL: MÁQUINAS / DISPOSITIVOS CONECTADOS --- */}
      {showDevicesModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-lg text-slate-900">Máquinas Conectadas</h3>
                <p className="text-xs text-slate-500">Conecte cada computador ou celular da equipe ao ZapEquipe.</p>
              </div>
              <button onClick={() => setShowDevicesModal(false)} className="p-1 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddDevice} className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2.5">
              <p className="text-xs font-semibold text-slate-700">Conectar nova máquina</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newDeviceName}
                  onChange={(e) => setNewDeviceName(e.target.value)}
                  placeholder="Ex: PC Balcão 2 ou Celular Marcos"
                  className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
                <select
                  value={newDeviceType}
                  onChange={(e) => setNewDeviceType(e.target.value)}
                  className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                >
                  <option value="Computador">Computador</option>
                  <option value="Celular">Celular</option>
                  <option value="Tablet">Tablet</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 shrink-0"
                >
                  Conectar
                </button>
              </div>
            </form>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {devices.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">Nenhuma máquina conectada.</p>
              ) : (
                devices.map((dev) => (
                  <div
                    key={dev.id}
                    className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3 bg-white"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm text-slate-900 truncate">{dev.name}</p>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            dev.status === 'Online'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {dev.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {dev.type} • Código: <span className="font-mono font-semibold text-slate-700">{dev.code}</span>
                        {dev.codeUsed ? ' (Usado)' : ' (Disponível)'} • {dev.agentName} ({dev.lastSeen})
                      </p>
                      {dev.token && (
                        <p className="text-[10px] font-mono text-emerald-700 mt-0.5">
                          Token ativo: {dev.token}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleDeviceStatus(dev.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                          dev.status === 'Online'
                            ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {dev.status === 'Online' ? 'Desconectar' : 'Reconectar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveDevice(dev.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="Remover máquina"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: NOVO VENDEDOR --- */}
      {showNewAgentModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddAgent} className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">Cadastrar Vendedor</h3>
              <button type="button" onClick={() => setShowNewAgentModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <input type="text" value={newAgentName} onChange={(e) => setNewAgentName(e.target.value)} placeholder="Nome completo" required className="w-full px-3 py-2 border rounded-xl text-sm" />
            <input type="text" value={newAgentRole} onChange={(e) => setNewAgentRole(e.target.value)} placeholder="Cargo (ex: Vendedor)" className="w-full px-3 py-2 border rounded-xl text-sm" />
            <button type="submit" className="w-full py-2.5 bg-emerald-600 text-white rounded-xl font-semibold text-sm">Salvar Vendedor</button>
          </form>
        </div>
      )}

      {/* --- MODAL: VER CONVERSA LOGÍSTICA --- */}
      {selectedLogisticsChat && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-3 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-slate-900">Conversa: {selectedLogisticsChat.customerName}</h3>
              <button onClick={() => setSelectedLogisticsChatId(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2">
              {selectedLogisticsChat.messages.map((m) => (
                <div key={m.id} className={`p-2.5 rounded-xl text-xs ${m.from === 'agent' ? 'bg-emerald-50 ml-8' : 'bg-slate-100 mr-8'}`}>
                  <p>{m.text}</p>
                  <span className="text-[10px] text-slate-400 block text-right mt-1">{m.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: NOVO CLIENTE (ADMIN) --- */}
      {showNewTenantModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddTenant} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">Novo Cliente</h3>
              <button type="button" onClick={() => setShowNewTenantModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <input type="text" value={newTenantCompany} onChange={(e) => setNewTenantCompany(e.target.value)} placeholder="Nome da Empresa" required className="w-full px-3 py-2 border rounded-xl text-sm" />
            <input type="text" value={newTenantOwner} onChange={(e) => setNewTenantOwner(e.target.value)} placeholder="Responsável" className="w-full px-3 py-2 border rounded-xl text-sm" />
            <input type="text" value={newTenantPhone} onChange={(e) => setNewTenantPhone(e.target.value)} placeholder="Telefone / WhatsApp" className="w-full px-3 py-2 border rounded-xl text-sm" />
            <select value={newTenantPlan} onChange={(e) => setNewTenantPlan(e.target.value)} className="w-full px-3 py-2 border rounded-xl text-sm">
              <option>Básico</option>
              <option>Profissional</option>
              <option>Enterprise</option>
            </select>
            <input type="text" value={newTenantUser} onChange={(e) => setNewTenantUser(e.target.value)} placeholder="Usuário de login" required className="w-full px-3 py-2 border rounded-xl text-sm" />
            <input type="text" value={newTenantPass} onChange={(e) => setNewTenantPass(e.target.value)} placeholder="Senha de login" required className="w-full px-3 py-2 border rounded-xl text-sm" />
            <button type="submit" className="w-full py-2.5 bg-emerald-600 text-white rounded-xl font-semibold text-sm">Liberar Acesso</button>
          </form>
        </div>
      )}

      {/* --- MODAL: INTEGRAÇÕES (ADMIN) --- */}
      {activeIntegrationModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">
                {activeIntegrationModal === 'whatsapp' && 'Configurar WhatsApp'}
                {activeIntegrationModal === 'database' && 'Configurar Banco de Dados'}
                {activeIntegrationModal === 'hosting' && 'Configurar Hospedagem'}
                {activeIntegrationModal === 'payment' && 'Configurar Formas de Pagamento'}
              </h3>
              <button onClick={() => setActiveIntegrationModal(null)}><X className="w-5 h-5" /></button>
            </div>

            {activeIntegrationModal === 'whatsapp' && (
              <div className="space-y-3">
                <select value={waConfig.provider} onChange={(e) => setWaConfig({ ...waConfig, provider: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm">
                  <option value="meta">API Oficial da Meta (Cloud API)</option>
                  <option value="evolution">Evolution API (QR Code)</option>
                </select>
                <input type="text" value={waConfig.apiUrl} onChange={(e) => setWaConfig({ ...waConfig, apiUrl: e.target.value })} placeholder="URL da API" className="w-full px-3 py-2 border rounded-xl text-sm" />
                <input type="text" value={waConfig.instance} onChange={(e) => setWaConfig({ ...waConfig, instance: e.target.value })} placeholder={waConfig.provider === 'meta' ? 'Phone Number ID' : 'Nome da Instância'} className="w-full px-3 py-2 border rounded-xl text-sm" />
                <input type="password" value={waConfig.apiKey} onChange={(e) => setWaConfig({ ...waConfig, apiKey: e.target.value })} placeholder="Token / API Key" className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
            )}

            {activeIntegrationModal === 'database' && (
              <div className="space-y-3">
                <select value={dbConfig.provider} onChange={(e) => setDbConfig({ ...dbConfig, provider: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm">
                  <option value="supabase">Supabase</option>
                  <option value="firebase">Firebase</option>
                </select>
                <input type="text" value={dbConfig.projectUrl} onChange={(e) => setDbConfig({ ...dbConfig, projectUrl: e.target.value })} placeholder="Project URL" className="w-full px-3 py-2 border rounded-xl text-sm" />
                <input type="password" value={dbConfig.anonKey} onChange={(e) => setDbConfig({ ...dbConfig, anonKey: e.target.value })} placeholder="Anon Key / API Key" className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
            )}

            {activeIntegrationModal === 'hosting' && (
              <div className="space-y-3">
                <select value={hostingConfig.provider} onChange={(e) => setHostingConfig({ ...hostingConfig, provider: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm">
                  <option value="vercel">Vercel</option>
                  <option value="netlify">Netlify</option>
                </select>
                <input type="text" value={hostingConfig.appUrl} onChange={(e) => setHostingConfig({ ...hostingConfig, appUrl: e.target.value })} placeholder="URL do Aplicativo (ex: https://zapequipe.vercel.app)" className="w-full px-3 py-2 border rounded-xl text-sm" />
                <input type="text" value={hostingConfig.webhookUrl} onChange={(e) => setHostingConfig({ ...hostingConfig, webhookUrl: e.target.value })} placeholder="URL do Webhook" className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
            )}

            {activeIntegrationModal === 'payment' && (
              <div className="space-y-3">
                <select
                  value={paymentConfig.provider}
                  onChange={(e) => setPaymentConfig({ ...paymentConfig, provider: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                >
                  <option value="asaas">Asaas (Pix, Boleto e Cartão)</option>
                  <option value="mercadopago">Mercado Pago</option>
                  <option value="stripe">Stripe (Cartão)</option>
                  <option value="pix_manual">Pix Manual (Chave Própria)</option>
                </select>
                <select
                  value={paymentConfig.environment}
                  onChange={(e) => setPaymentConfig({ ...paymentConfig, environment: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                >
                  <option value="sandbox">Modo Teste (Sandbox)</option>
                  <option value="production">Produção (Pagamentos Reais)</option>
                </select>
                <input
                  type="text"
                  value={paymentConfig.pixKey}
                  onChange={(e) => setPaymentConfig({ ...paymentConfig, pixKey: e.target.value })}
                  placeholder="Chave Pix (CPF, CNPJ, E-mail ou Aleatória)"
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
                {paymentConfig.provider !== 'pix_manual' && (
                  <input
                    type="password"
                    value={paymentConfig.apiKey}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, apiKey: e.target.value })}
                    placeholder="API Key / Access Token do Gateway"
                    className="w-full px-3 py-2 border rounded-xl text-sm"
                  />
                )}
              </div>
            )}

            <button
              onClick={() => { setActiveIntegrationModal(null); showToast('Integração salva com sucesso!'); }}
              className="w-full py-2.5 bg-emerald-600 text-white rounded-xl font-semibold text-sm"
            >
              Salvar Integração
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
```
