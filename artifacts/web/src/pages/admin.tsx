import { useState } from "react";
import { Layout } from "@/components/layout";
import { Input, Button, Label } from "@/components/ui-elements";
import { 
  useCheckAdminSession, 
  useAdminLogin, 
  useAdminLogout, 
  useGetAdminSettings, 
  useUpdateAdminSettings,
  getGetAdminSettingsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Lock, Key, CheckCircle2, ShieldAlert } from "lucide-react";

export function Admin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: session, isLoading: sessionLoading } = useCheckAdminSession();
  const { data: settings, isLoading: settingsLoading } = useGetAdminSettings({
    query: { enabled: !!session?.authenticated, queryKey: getGetAdminSettingsQueryKey() }
  });

  const loginMutation = useAdminLogin();
  const logoutMutation = useAdminLogout();
  const updateSettingsMutation = useUpdateAdminSettings();

  const [password, setPassword] = useState("");
  const [apiKey, setApiKey] = useState("");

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
        onError: () => {
          toast({ title: "Login failed", description: "Invalid password", variant: "destructive" });
        }
      }
    );
  };

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/session"] });
        toast({ title: "Logged out" });
      }
    });
  };

  const handleUpdateApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) return;
    
    updateSettingsMutation.mutate(
      { data: { apiKey } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
          setApiKey("");
          toast({ title: "API Key updated", description: "The SDrama API key has been securely saved." });
        },
        onError: () => {
          toast({ title: "Update failed", variant: "destructive" });
        }
      }
    );
  };

  if (sessionLoading) {
    return <Layout><div className="flex items-center justify-center min-h-[60vh]">Loading...</div></Layout>;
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
            <p className="text-center text-white/50 mb-8">Enter the master password to manage system settings.</p>
            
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

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="flex items-center justify-between mb-12">
          <div>
            <h1 className="text-3xl font-display font-bold">System Settings</h1>
            <p className="text-white/50 mt-1">Manage external API integrations securely.</p>
          </div>
          <Button variant="outline" onClick={handleLogout} isLoading={logoutMutation.isPending}>
            Logout
          </Button>
        </div>

        <div className="p-8 rounded-3xl bg-card border border-white/5 shadow-xl space-y-8">
          <div className="flex items-start gap-4 pb-8 border-b border-white/5">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">
              <Key className="w-6 h-6 text-blue-500" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold mb-1">SDrama API Key</h2>
              <p className="text-white/60 text-sm mb-4 leading-relaxed">
                This key is used to authenticate requests to the SDrama service. It is never exposed to the frontend and is encrypted at rest in the database.
              </p>
              
              {settingsLoading ? (
                <div className="h-10 bg-white/5 animate-pulse rounded-lg" />
              ) : (
                <div className={`p-4 rounded-xl flex items-center gap-3 border ${settings?.hasApiKey ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-amber-500/5 border-amber-500/20'}`}>
                  {settings?.hasApiKey ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      <div>
                        <p className="text-sm font-medium text-emerald-500">API Key is active</p>
                        <p className="text-xs text-white/50 font-mono mt-0.5">{settings.apiKeyPreview}</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-5 h-5 text-amber-500" />
                      <p className="text-sm text-amber-500 font-medium">No API key configured. The site will not function correctly.</p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <form onSubmit={handleUpdateApiKey} className="space-y-4">
            <div className="space-y-2">
              <Label>Update API Key</Label>
              <Input 
                type="text" 
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Paste new API key here..."
                className="font-mono"
              />
            </div>
            <div className="flex justify-end">
              <Button 
                type="submit" 
                disabled={!apiKey.trim() || updateSettingsMutation.isPending}
                isLoading={updateSettingsMutation.isPending}
              >
                Save New Key
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
}
