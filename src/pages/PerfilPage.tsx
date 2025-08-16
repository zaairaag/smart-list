import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/providers/AuthProvider";
import { useSubscription } from "@/hooks/useSubscription";
import { useProfile } from "@/hooks/useProfile";
import { PaymentMethodsSection } from "@/components/PaymentMethodsSection";
import { StreamlinedPaywallModal } from "@/components/subscription/StreamlinedPaywallModal";
import { ChevronRight, Clock, Crown, Edit2, Save, X, User, MessageCircle, CreditCard, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function PerfilPage() {
  const { user, signOut } = useAuth();
  const { status, getDaysLeftInSubscription } = useSubscription();
  const { profile, isLoading: profileLoading, error: profileError, updateProfile } = useProfile();
  const [isPaywallModalOpen, setIsPaywallModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [renderKey, setRenderKey] = useState(0); // Chave para forçar re-render
  
  // Estados do formulário
  const [formData, setFormData] = useState({
    display_name: '',
    cpf: '',
    whatsapp: ''
  });

  // Sincronizar dados do perfil com o formulário
  useEffect(() => {
    if (profile) {
      const newFormData = {
        display_name: profile.display_name || '',
        cpf: profile.cpf || '',
        whatsapp: profile.whatsapp || ''
      };
      
      setFormData(newFormData);
      setRenderKey(prev => prev + 1);
    }
  }, [profile]); // Removido dependências específicas que causavam loops

  const handleLogout = async () => {
    await signOut();
    window.location.href = '/login';
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveProfile = async () => {
    console.log('💾 PerfilPage: INÍCIO handleSaveProfile');
    
    if (!formData.display_name?.trim()) {
      console.log('❌ PerfilPage: Nome é obrigatório');
      toast.error('Nome é obrigatório');
      return;
    }

    console.log('⏳ PerfilPage: Ativando estado de salvamento');
    setIsSaving(true);
    
    console.log('📋 PerfilPage: Dados a serem salvos:', formData);
    
    try {
      console.log('📞 PerfilPage: Chamando updateProfile...');
      const success = await updateProfile(formData);
      console.log('📋 PerfilPage: Resultado do updateProfile:', success);
      
      if (success) {
        console.log('✅ PerfilPage: Salvamento bem-sucedido');
        toast.success('Perfil atualizado com sucesso!');
        setIsEditMode(false);
      } else {
        console.log('❌ PerfilPage: Salvamento falhou');
        toast.error('Erro ao atualizar perfil');
      }
    } catch (error) {
      console.error('💥 PerfilPage: ERRO CRÍTICO ao salvar perfil:', error);
      toast.error('Erro ao atualizar perfil');
    } finally {
      console.log('🔄 PerfilPage: Desativando estado de salvamento');
      setIsSaving(false);
      console.log('💾 PerfilPage: FIM handleSaveProfile');
    }
  };

  const handleCancelEdit = () => {
    // Restaurar dados originais
    if (profile) {
      setFormData({
        display_name: profile.display_name || '',
        cpf: profile.cpf || '',
        whatsapp: profile.whatsapp || ''
      });
    }
    setIsEditMode(false);
  };

  // Função para obter a foto do usuário
  const getUserAvatarUrl = () => {
    if (profile?.avatar_url) {
      return profile.avatar_url;
    }
    if (user?.user_metadata?.avatar_url) {
      return user.user_metadata.avatar_url;
    }
    if (user?.user_metadata?.picture) {
      return user.user_metadata.picture;
    }
    return null;
  };

  // Função para obter o nome do usuário
  const getDisplayName = () => {
    if (isEditMode) {
      return formData.display_name;
    }
    
    if (profile?.display_name) {
      return profile.display_name;
    }
    
    if (user?.user_metadata?.full_name) {
      return user.user_metadata.full_name;
    }
    
    if (user?.user_metadata?.name) {
      return user.user_metadata.name;
    }
    
    return user?.email?.split('@')[0] || 'Usuário';
  };

  const avatarUrl = getUserAvatarUrl();
  const displayName = getDisplayName();

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/10 p-4 flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Carregando perfil...</span>
        </div>
      </div>
    );
  }

  if (profileError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/10 p-4 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center">
            <p className="text-destructive mb-4">Erro ao carregar perfil: {profileError}</p>
            <Button onClick={() => window.location.reload()}>Tentar Novamente</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/10 p-4 space-y-6">
      {/* Profile Header */}
      <Card>
        <CardHeader className="text-center">
          <div className="flex justify-between items-start mb-4">
            <div className="w-8" /> {/* Spacer */}
            <Avatar className="w-20 h-20">
              {avatarUrl && (
                <AvatarImage 
                  src={avatarUrl} 
                  alt={displayName}
                  className="object-cover"
                />
              )}
              <AvatarFallback className="text-lg">
                {displayName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsEditMode(!isEditMode)}
              disabled={isSaving}
            >
              {isEditMode ? <X className="h-4 w-4" /> : <Edit2 className="h-4 w-4" />}
            </Button>
          </div>
          <CardTitle>{displayName}</CardTitle>
          <CardDescription>{user?.email}</CardDescription>
        </CardHeader>
      </Card>

      {/* Informações Pessoais */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Informações Pessoais
          </CardTitle>
          <CardDescription>
            {isEditMode ? 'Edite suas informações pessoais' : 'Suas informações pessoais'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isEditMode ? (
            <>
              <div className="grid gap-4">
                <div>
                  <Label htmlFor="display_name">Nome Completo *</Label>
                  <Input
                    id="display_name"
                    value={formData.display_name}
                    onChange={(e) => handleInputChange('display_name', e.target.value)}
                    placeholder="Seu nome completo"
                    required
                  />
                </div>



                <div>
                  <Label htmlFor="whatsapp">WhatsApp</Label>
                  <Input
                    id="whatsapp"
                    value={formData.whatsapp}
                    onChange={(e) => handleInputChange('whatsapp', e.target.value)}
                    placeholder="(11) 99999-9999"
                  />
                </div>

                <div>
                  <Label htmlFor="cpf">CPF</Label>
                  <Input
                    id="cpf"
                    value={formData.cpf}
                    onChange={(e) => handleInputChange('cpf', e.target.value)}
                    placeholder="000.000.000-00"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button 
                  onClick={handleSaveProfile} 
                  disabled={isSaving}
                  className="flex-1"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Salvar Alterações
                    </>
                  )}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                >
                  Cancelar
                </Button>
              </div>
            </>
          ) : (
            <div className="grid gap-4" key={`profile-display-${renderKey}`}>
              <div className="flex items-center gap-3">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium" key={`name-${renderKey}`}>{profile?.display_name || 'Nome não informado'}</p>
                  <p className="text-sm text-muted-foreground">Nome completo</p>
                </div>
              </div>



              {profile?.whatsapp && (
                <div className="flex items-center gap-3" key={`whatsapp-${renderKey}`}>
                  <MessageCircle className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{profile.whatsapp}</p>
                    <p className="text-sm text-muted-foreground">WhatsApp</p>
                  </div>
                </div>
              )}

              {profile?.cpf && (
                <div className="flex items-center gap-3" key={`cpf-${renderKey}`}>
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{profile.cpf}</p>
                    <p className="text-sm text-muted-foreground">CPF</p>
                  </div>
                </div>
              )}



              {!profile?.display_name && !profile?.whatsapp && !profile?.cpf && (
                <div className="text-center py-8 text-muted-foreground">
                  <User className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Nenhuma informação adicional cadastrada</p>
                  <p className="text-sm">Clique no ícone de editar para adicionar suas informações</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Status da Assinatura - Clicável */}
      {status === 'free' && (
        <Card 
          className="border-primary/20 bg-primary/5 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => setIsPaywallModalOpen(true)}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock className="h-8 w-8 text-primary" />
                <div>
                  <div className="font-semibold text-primary">Teste Gratuito</div>
                  <div className="text-sm text-primary/70">
                    {getDaysLeftInSubscription()} dias restantes
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                  <Clock className="h-3 w-3 mr-1" />
                  Trial
                </Badge>
                <ChevronRight className="h-5 w-5 text-primary" />
              </div>
            </div>
            <div className="mt-3 w-full bg-primary/20 rounded-full h-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300" 
                style={{ 
                  width: `${Math.max(0, (getDaysLeftInSubscription() / 30) * 100)}%` 
                }}
              ></div>
            </div>
          </CardContent>
        </Card>
      )}

      {status === 'premium' && (
        <Card 
          className="border-accent/20 bg-accent/5 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => setIsPaywallModalOpen(true)}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Crown className="h-8 w-8 text-accent" />
                <div>
                  <div className="font-semibold text-accent">Assinante Premium</div>
                  <div className="text-sm text-accent/70">
                    Acesso total a todos os recursos
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="default" className="bg-accent/10 text-accent border-accent/20">
                  <Crown className="h-3 w-3 mr-1" />
                  Premium
                </Badge>
                <ChevronRight className="h-5 w-5 text-accent" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Seção de Formas de Pagamento */}
      <PaymentMethodsSection />

      {/* Logout Button */}
      <Card>
        <CardContent className="p-4">
          <Button 
            variant="destructive" 
            className="w-full"
            onClick={handleLogout}
          >
            Sair da Conta
          </Button>
        </CardContent>
      </Card>

      {/* Modal de Seleção de Planos */}
      <StreamlinedPaywallModal
        isOpen={isPaywallModalOpen}
        onClose={() => setIsPaywallModalOpen(false)}
        title="Escolha Seu Plano Premium"
        subtitle="Desbloqueie todas as ofertas e compare preços de todos os supermercados"
        showCloseButton={true}
      />
    </div>
  );
}
