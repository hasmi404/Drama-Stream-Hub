import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { Input, Button, Label } from "@/components/ui-elements";
import {
  useCheckAdminSession,
  useAdminLogin,
  useAdminLogout,
  useListApiKeys,
  useAddApiKey,
  useUpdateApiKey,
  useDeleteApiKey,
  getListApiKeysQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  Lock,
  Key,
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  ShieldAlert,
  Activity,
  CheckCircle2,
  Pencil,
  ShoppingBag,
  Save,
  EyeOff,
} from "lucide-react";

const ALL_PROVIDERS: { slug: string; label: string }[] = [
  { slug: "melolo",     label: "Melolo" },
  { slug: "goodshort",  label: "GoodShort" },
  { slug: "netshort",   label: "NetShort" },
  { slug: "shotshort",  label: "ShotShort" },
  { slug: "reelshort",  label: "ReelShort" },
  { slug: "dramabox",   label: "DramaBox" },
  { slug: "shortmax",   label: "ShortMax" },
  { slug: "dramanow",   label: "DramaNow" },
  { slug: "dramawave",  label: "DramaWave" },
  { slug: "fundrama",   label: "Fundrama" },
  { slug: "meloshort",  label: "MeloShort" },
  { slug: "bilitv",     label: "BiliTV" },
  { slug: "rapidtv",    label: "RapidTV" },
  { slug: "dotdrama",   label: "DotDrama" },
  { slug: "flextv",     label: "FlexTV" },
  { slug: "dramanova",  label: "DramaNova" },
  { slug: "vigloo",     label: "Vigloo" },
  { slug: "sodareels",  label: "SodaReels" },
  { slug: "dramabite",  label: "DramaBite" },
];

const DAILY_LIMIT = 86400;
const MINUTE_LIMIT = 60;

function UsageBar({ count, limit, label }: { count: number; limit: number; label: string }) {
  const pct = Math.min(100, (count / limit) * 100);
  const color = pct > 90 ? "bg-red-500" : pct > 70 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-white/50">
        <span>{label}</span>
        <span className="font-mono">{count.toLocaleString()} / {limit.toLocaleString()}</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Admin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: session, isLoading: sessionLoading } = useCheckAdminSession();
  const { data: keysData, isLoading: keysLoading } = useListApiKeys({
    query: {
      enabled: !!session?.authenticated,
      queryKey: getListApiKeysQueryKey(),
      refetchInterval: 10_000,
    },
  });

  const loginMutation = useAdminLogin();
  const logoutMutation = useAdminLogout();
  const addKeyMutation = useAddApiKey();
  const updateKeyMutation = useUpdateApiKey();
  const deleteKeyMutation = useDeleteApiKey();

  const [password, setPassword] = useState("");
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyValue, setNewKeyValue] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editKeyValue, setEditKeyValue] = useState("");

  // Affiliate settings state
  const [affiliateUrl, setAffiliateUrl] = useState("");
  const [affiliateInterval, setAffiliateInterval] = useState(10);
  const [affiliateEnabled, setAffiliateEnabled] = useState(false);
  const [affiliateSaving, setAffiliateSaving] = useState(false);

  useEffect(() => {
    if (!session?.authenticated) return;
    fetch("/api/admin/affiliate", { credentials: "include" })
      .then(r => r.json())
      .then(d => {
        setAffiliateUrl(d.url ?? "");
        setAffiliateInterval(d.intervalMinutes ?? 10);
        setAffiliateEnabled(d.enabled ?? false);
      })
      .catch(() => {});
  }, [session?.authenticated]);

  // Blocked providers state
  const [blockedProviders, setBlockedProviders] = useState<string[]>([]);
  const [blockingSaving, setBlockingSaving] = useState(false);

  useEffect(() => {
    if (!session?.authenticated) return;
    fetch("/api/admin/blocked-providers", { credentials: "include" })
      .then(r => r.json())
      .then(d => setBlockedProviders(d.blocked ?? []))
      .catch(() => {});
  }, [session?.authenticated]);

  const toggleProvider = (slug: string) => {
    setBlockedProviders(prev =>
      prev.includes(slug) ? prev.filter(p => p !== slug) : [...prev, slug]
    );
  };

  const handleSaveBlocked = async () => {
    setBlockingSaving(true);
    try {
      const res = await fetch("/api/admin/blocked-providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ blocked: blockedProviders }),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: "Provider tersimpan", description: `${blockedProviders.length} provider diblokir.` });
      } else {
        toast({ title: "Gagal menyimpan", description: data.message, variant: "destructive" });
      }
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setBlockingSaving(false);
    }
  };

  const handleSaveAffiliate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAffiliateSaving(true);
    try {
      const res = await fetch("/api/admin/affiliate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ url: affiliateUrl, intervalMinutes: affiliateInterval, enabled: affiliateEnabled }),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: "Affiliate settings saved" });
      } else {
        toast({ title: "Failed to save", description: data.message, variant: "destructive" });
      }
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setAffiliateSaving(false);
    }
  };

  const invalidateKeys = () =>
    queryClient.invalidateQueries({ queryKey: getListApiKeysQueryKey() });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate(
      { data: { password } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/admin/session"] });
          setPassword("");
          toast({ title: "Logged in successfully" });
        },
        onError: () =>
          toast({ title: "Login failed", description: "Invalid password", variant: "destructive" }),
      }
    );
  };

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/session"] });
        toast({ title: "Logged out" });
      },
    });
  };

  const handleAddKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim() || !newKeyValue.trim()) return;
    addKeyMutation.mutate(
      { data: { name: newKeyName.trim(), apiKey: newKeyValue.trim() } },
      {
        onSuccess: () => {
          invalidateKeys();
          setNewKeyName("");
          setNewKeyValue("");
          toast({ title: "API Key added", description: `"${newKeyName}" has been saved securely.` });
        },
        onError: () =>
          toast({ title: "Failed to add key", variant: "destructive" }),
      }
    );
  };

  const handleToggleActive = (id: number, current: boolean) => {
    updateKeyMutation.mutate(
      { id, data: { isActive: !current } },
      {
        onSuccess: () => {
          invalidateKeys();
          toast({ title: current ? "Key deactivated" : "Key activated" });
        },
        onError: () => toast({ title: "Failed to update key", variant: "destructive" }),
      }
    );
  };

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Delete key "${name}"? This cannot be undone.`)) return;
    deleteKeyMutation.mutate(
      { id },
      {
        onSuccess: () => {
          invalidateKeys();
          toast({ title: "API Key deleted" });
        },
        onError: () => toast({ title: "Failed to delete key", variant: "destructive" }),
      }
    );
  };

  const handleSaveEdit = (id: number) => {
    const payload: { name?: string; apiKey?: string } = {};
    if (editName.trim()) payload.name = editName.trim();
    if (editKeyValue.trim()) payload.apiKey = editKeyValue.trim();
    if (Object.keys(payload).length === 0) {
      setEditId(null);
      return;
    }
    updateKeyMutation.mutate(
      { id, data: payload },
      {
        onSuccess: () => {
          invalidateKeys();
          setEditId(null);
          setEditName("");
          setEditKeyValue("");
          toast({ title: "Key updated" });
        },
        onError: () => toast({ title: "Failed to update key", variant: "destructive" }),
      }
    );
  };

  if (sessionLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">Loading...</div>
      </Layout>
    );
  }

  if (!session?.authenticated) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[70vh] px-4">
          <div className="w-full max-w-md p-8 rounded-3xl bg-card border border-white/5 shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 mx-auto">
              <Lock className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-2xl font-display font-bold text-center mb-2">Admin Access</h1>
            <p className="text-center text-white/50 mb-8">
              Enter the master password to manage system settings.
            </p>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Label>Admin Password</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              <Button type="submit" className="w-full" isLoading={loginMutation.isPending}>
                Authenticate
              </Button>
            </form>
          </div>
        </div>
      </Layout>
    );
  }

  const keys = keysData?.data ?? [];
  const totalKeys = keysData?.totalKeys ?? 0;
  const activeKeys = keysData?.activeKeys ?? 0;
  const totalDaily = keys.reduce((s, k) => s + k.dailyRequestCount, 0);

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-3xl font-display font-bold">API Key Management</h1>
            <p className="text-white/50 mt-1">Rotasi otomatis menjaga request dalam batas harian & per-menit.</p>
          </div>
          <Button variant="outline" onClick={handleLogout} isLoading={logoutMutation.isPending}>
            Logout
          </Button>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: "Total Keys", value: totalKeys, icon: Key },
            { label: "Active Keys", value: activeKeys, icon: CheckCircle2 },
            { label: "Daily Requests", value: totalDaily.toLocaleString(), icon: Activity },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="p-4 rounded-2xl bg-white/5 border border-white/5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold font-display">{value}</p>
                <p className="text-xs text-white/50">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Keys list */}
        <div className="rounded-3xl bg-card border border-white/5 overflow-hidden mb-8">
          <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="font-display font-bold text-lg">API Keys</h2>
            <button
              onClick={invalidateKeys}
              className="text-white/40 hover:text-white transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {keysLoading ? (
            <div className="divide-y divide-white/5">
              {Array(3).fill(0).map((_, i) => (
                <div key={i} className="px-6 py-5 animate-pulse flex gap-4">
                  <div className="w-8 h-8 rounded-lg bg-white/10" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/4 bg-white/10 rounded" />
                    <div className="h-3 w-1/2 bg-white/10 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : keys.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <ShieldAlert className="w-12 h-12 text-amber-500/50 mx-auto mb-4" />
              <p className="text-white/60 font-medium mb-1">No API keys configured</p>
              <p className="text-sm text-white/40">Add at least one key below to start streaming.</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {keys.map((key) => (
                <div key={key.id} className="px-6 py-5">
                  {editId === key.id ? (
                    <div className="space-y-3">
                      <div className="flex gap-3">
                        <Input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder={`Name (current: ${key.name})`}
                          className="flex-1"
                        />
                        <Input
                          value={editKeyValue}
                          onChange={(e) => setEditKeyValue(e.target.value)}
                          placeholder="New key value (leave blank to keep)"
                          className="flex-1 font-mono"
                        />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => { setEditId(null); setEditName(""); setEditKeyValue(""); }}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSaveEdit(key.id)}
                          isLoading={updateKeyMutation.isPending}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-2 h-2 rounded-full shrink-0 ${key.isActive ? "bg-emerald-400" : "bg-white/20"}`} />
                        <span className="font-semibold">{key.name}</span>
                        <span className="font-mono text-xs text-white/40 bg-white/5 px-2 py-0.5 rounded">
                          {key.keyPreview}
                        </span>
                        {!key.isActive && (
                          <span className="text-xs text-white/30 bg-white/5 px-2 py-0.5 rounded">inactive</span>
                        )}
                        <div className="ml-auto flex items-center gap-1">
                          <button
                            onClick={() => { setEditId(key.id); setEditName(key.name); setEditKeyValue(""); }}
                            className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleActive(key.id, key.isActive)}
                            className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                            title={key.isActive ? "Deactivate" : "Activate"}
                          >
                            {key.isActive ? (
                              <ToggleRight className="w-5 h-5 text-emerald-400" />
                            ) : (
                              <ToggleLeft className="w-5 h-5" />
                            )}
                          </button>
                          <button
                            onClick={() => handleDelete(key.id, key.name)}
                            className="p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-400/10 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-5">
                        <UsageBar
                          count={key.dailyRequestCount}
                          limit={DAILY_LIMIT}
                          label="Daily (86.4k limit)"
                        />
                        <UsageBar
                          count={key.minuteRequestCount}
                          limit={MINUTE_LIMIT}
                          label="Per-minute (60 limit)"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add new key form */}
        <div className="p-8 rounded-3xl bg-card border border-white/5 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Plus className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="font-bold text-lg">Add New API Key</h2>
              <p className="text-xs text-white/50">Key akan dienkripsi AES-256-GCM sebelum disimpan ke database.</p>
            </div>
          </div>
          <form onSubmit={handleAddKey} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Label / Nama Key</Label>
                <Input
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder='Contoh: "Key Utama", "Key Backup 1"'
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>API Key Value</Label>
                <Input
                  value={newKeyValue}
                  onChange={(e) => setNewKeyValue(e.target.value)}
                  placeholder="Paste API key dari SDrama..."
                  className="font-mono"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={!newKeyName.trim() || !newKeyValue.trim() || addKeyMutation.isPending}
                isLoading={addKeyMutation.isPending}
              >
                <Plus className="w-4 h-4 mr-2" /> Add Key
              </Button>
            </div>
          </form>
        </div>

        {/* Shopee Affiliate Settings */}
        <div className="mt-8 p-8 rounded-3xl bg-card border border-white/5 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <h2 className="font-bold text-lg">Shopee Affiliate Redirect</h2>
              <p className="text-xs text-white/50">Pengunjung akan diarahkan ke link affiliate setiap interval tertentu.</p>
            </div>
          </div>
          <form onSubmit={handleSaveAffiliate} className="space-y-5">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
              <div>
                <p className="font-medium text-sm">Aktifkan Redirect</p>
                <p className="text-xs text-white/40 mt-0.5">Tampilkan popup Shopee kepada pengunjung</p>
              </div>
              <button
                type="button"
                onClick={() => setAffiliateEnabled(!affiliateEnabled)}
                className="relative w-12 h-6 rounded-full transition-colors focus:outline-none"
                style={{ backgroundColor: affiliateEnabled ? "hsl(var(--primary))" : "rgba(255,255,255,0.1)" }}
              >
                <span
                  className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
                  style={{ transform: affiliateEnabled ? "translateX(24px)" : "translateX(0)" }}
                />
              </button>
            </div>

            <div className="space-y-2">
              <Label>Link Shopee Affiliate</Label>
              <Input
                value={affiliateUrl}
                onChange={(e) => setAffiliateUrl(e.target.value)}
                placeholder="https://s.shopee.co.id/xxxx"
                type="url"
              />
              <p className="text-xs text-white/30">Paste link affiliate Shopee kamu di sini</p>
            </div>

            <div className="space-y-2">
              <Label>Interval Redirect (menit)</Label>
              <Input
                value={affiliateInterval}
                onChange={(e) => setAffiliateInterval(Math.max(1, parseInt(e.target.value) || 10))}
                type="number"
                min={1}
                max={120}
                placeholder="10"
              />
              <p className="text-xs text-white/30">Popup akan muncul setiap {affiliateInterval} menit selama pengunjung browsing</p>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={affiliateSaving} isLoading={affiliateSaving}>
                <Save className="w-4 h-4 mr-2" /> Simpan Pengaturan
              </Button>
            </div>
          </form>
        </div>

        {/* Blocked Providers */}
        <div className="mt-8 p-8 rounded-3xl bg-card border border-white/5 shadow-xl">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
              <EyeOff className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h2 className="font-bold text-lg">Provider yang Diblokir</h2>
              <p className="text-xs text-white/50">Drama dari provider yang diblokir tidak akan muncul di website.</p>
            </div>
          </div>

          {blockedProviders.length > 0 && (
            <div className="mb-4 mt-3 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300">
              {blockedProviders.length} provider diblokir: <span className="font-mono">{blockedProviders.join(", ")}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-5">
            {ALL_PROVIDERS.map(({ slug, label }) => {
              const isBlocked = blockedProviders.includes(slug);
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => toggleProvider(slug)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                    isBlocked
                      ? "bg-red-500/15 border-red-500/40 text-red-300"
                      : "bg-white/5 border-white/10 text-white/70 hover:bg-white/10"
                  }`}
                >
                  <div className={`w-4 h-4 rounded flex items-center justify-center border flex-shrink-0 transition-colors ${
                    isBlocked ? "bg-red-500 border-red-500" : "border-white/30"
                  }`}>
                    {isBlocked && (
                      <svg viewBox="0 0 12 12" className="w-3 h-3 fill-white">
                        <path d="M10 3L5 9 2 6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                      </svg>
                    )}
                  </div>
                  <span>{label}</span>
                  {isBlocked && <EyeOff className="w-3 h-3 ml-auto opacity-60" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between mt-5">
            <button
              type="button"
              onClick={() => setBlockedProviders([])}
              className="text-xs text-white/40 hover:text-white/70 transition-colors"
            >
              Reset semua
            </button>
            <Button
              onClick={handleSaveBlocked}
              disabled={blockingSaving}
              isLoading={blockingSaving}
            >
              <Save className="w-4 h-4 mr-2" /> Simpan
            </Button>
          </div>
        </div>

        {/* Rotation info */}
        <div className="mt-6 p-5 rounded-2xl bg-blue-500/5 border border-blue-500/10">
          <h3 className="text-sm font-semibold text-blue-400 mb-2">Cara Kerja Rotasi</h3>
          <ul className="text-xs text-white/50 space-y-1 list-disc pl-4">
            <li>Setiap request otomatis memilih key yang paling sedikit pemakaian hariannya</li>
            <li>Jika key mencapai 60 req/menit, sistem berpindah ke key lain</li>
            <li>Jika key mencapai 86.400 req/hari, key tersebut dilewati hingga hari berikutnya</li>
            <li>Counter harian direset otomatis tengah malam UTC</li>
          </ul>
        </div>
      </div>
    </Layout>
  );
}
