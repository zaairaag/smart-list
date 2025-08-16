import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, TrendingUp, AlertCircle, CheckCircle2, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { TrialResourceType } from '@/types/trial';
import { trialService } from '@/services/trialService';

interface TrialAnalyticsProps {
  // Props podem ser adicionadas no futuro
}

const TrialAnalytics: React.FC<TrialAnalyticsProps> = () => {
  const [analytics, setAnalytics] = useState<{
    users: any[];
    metrics: any;
    extendedMetrics?: any;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Estados para filtros e paginação
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Buscar dados reais do Supabase
        const result = await trialService.getTrialAnalytics();
        
        if (result.error) {
          throw new Error(result.error.message || 'Erro ao carregar analytics');
        }
        
        if (!result.data) {
          throw new Error('Dados não encontrados');
        }
        
        setAnalytics({
          users: result.data?.users || [],
          metrics: result.data?.metrics || {},
          extendedMetrics: result.data?.extendedMetrics || {}
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido ao carregar analytics';
        setError(errorMessage);
        console.error('Erro ao carregar analytics:', err);
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  // Memoizar usuários para evitar recálculos desnecessários
  const allTrialUsers = useMemo(() => analytics?.users || [], [analytics?.users]);
  
  // Separar por status usando a classificação unificada - apenas 3 grupos: Trial Ativo, Trial Expirado, Assinantes
  const subscriberUsers = useMemo(() => allTrialUsers.filter(user => 
    user.status === 'premium'
  ), [allTrialUsers]);
  
  const activeTrials = useMemo(() => allTrialUsers.filter(user => 
    user.status === 'testing'
  ), [allTrialUsers]);
  
  const expiredTrials = useMemo(() => allTrialUsers.filter(user => 
    user.status === 'trial_expired'
  ), [allTrialUsers]);
  
  // Filtrar apenas usuários do funil (excluir administradores usando classificação unificada)
  const funnelUsers = useMemo(() => allTrialUsers.filter(user => user.status !== 'admin'), [allTrialUsers]);

  // Calcular métricas baseadas na classificação unificada
  const metrics = useMemo(() => {
    const totalTrialUsers = funnelUsers.length;
    const totalLists = funnelUsers.reduce((sum, user) => sum + (user.total_listas || 0), 0);
    const avgListsUsage = totalTrialUsers > 0 ? Math.round((totalLists / totalTrialUsers) * 100) / 100 : 0;
    const nearLimitUsers = activeTrials.filter(user => (user.total_listas || 0) >= 8).length; // Próximo do limite de 10
    const conversionRate = totalTrialUsers > 0 ? Math.round((subscriberUsers.length / totalTrialUsers) * 100) : 0;

    return {
      totalTrialUsers,
      avgListsUsage,
      nearLimitUsers,
      conversionRate
    };
  }, [funnelUsers, activeTrials, subscriberUsers]);

  // Lógica de filtros e paginação (apenas 3 grupos: trial ativo, trial expirado, assinantes)
  const filteredUsers = useMemo(() => {
    let filtered = funnelUsers; // Sempre excluir administradores
    
    // Aplicar filtro por status (apenas 3 opções)
    switch (statusFilter) {
      case 'assinantes':
        filtered = subscriberUsers;
        break;
      case 'trial_ativo':
        filtered = activeTrials;
        break;
      case 'trial_expirado':
        filtered = expiredTrials;
        break;
      default:
        filtered = funnelUsers; // Todos os usuários do funil (sem admins)
    }
    
    return filtered;
  }, [funnelUsers, statusFilter, subscriberUsers, activeTrials, expiredTrials]);

  // Lógica de paginação
  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredUsers.slice(startIndex, endIndex);
  }, [filteredUsers, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);

  // Reset da página quando o filtro muda
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">{error || 'Não foi possível carregar as análises'}</p>
        </CardContent>
      </Card>
    );
  }



  return (
    <div className="space-y-6">
      {/* Métricas Principais */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total de Usuários Trial</p>
                <p className="text-2xl font-bold">{metrics.totalTrialUsers}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Uso Médio de Listas</p>
                <p className="text-2xl font-bold">{metrics.avgListsUsage}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Próximos do Limite</p>
                <p className="text-2xl font-bold">{metrics.nearLimitUsers}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Taxa de Conversão</p>
                <p className="text-2xl font-bold">{metrics.conversionRate}%</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Resumo do Funil - Apenas 3 Grupos Principais */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-green-600">{subscriberUsers.length}</p>
              <p className="text-sm text-muted-foreground">Assinantes Premium</p>
              <p className="text-xs text-green-600 mt-1">Usuários pagantes ativos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-blue-600">{activeTrials.length}</p>
              <p className="text-sm text-muted-foreground">Trial Ativo</p>
              <p className="text-xs text-blue-600 mt-1">Usuários em período de teste</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-red-600">{expiredTrials.length}</p>
              <p className="text-sm text-muted-foreground">Expirado</p>
              <p className="text-xs text-red-600 mt-1">Usuários bloqueados</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lista Completa de Usuários */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Funil de Usuários ({filteredUsers.length})
              </CardTitle>
              <CardDescription>
                {statusFilter === 'todos' ? 'Todos os usuários do funil (excluindo administradores)' :
                 statusFilter === 'assinantes' ? 'Usuários com assinatura premium paga' :
                 statusFilter === 'trial_ativo' ? 'Usuários com trial ativo (dentro do prazo)' :
                 'Usuários com trial expirado e conta bloqueada'}
              </CardDescription>
            </div>
            
            {/* Filtro por Status */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Filtrar por status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos ({funnelUsers.length})</SelectItem>
                  <SelectItem value="assinantes">Assinantes ({subscriberUsers.length})</SelectItem>
                  <SelectItem value="trial_ativo">Trial Ativo ({activeTrials.length})</SelectItem>
                  <SelectItem value="trial_expirado">Expirado ({expiredTrials.length})</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredUsers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Nenhum usuário encontrado para este filtro</p>
              </div>
            ) : (
              <>
                {/* Lista de usuários paginada */}
                <div className="space-y-3">
                  {paginatedUsers
          .filter(user => user.status !== 'admin') // Excluir administradores da lista usando classificação unificada
          .map((user) => {
          // Usar a nova classificação unificada baseada em user.status
          const isSubscriber = user.status === 'premium';
          const isTrialActive = user.status === 'testing';
          const isTrialExpired = user.status === 'trial_expired';
          
          // Calcular variáveis de uso e limites
          const listsUsed = user.lists_used || 0;
          const listsLimit = user.lists_limit || 10;
          const usagePercentage = listsLimit > 0 ? Math.round((listsUsed / listsLimit) * 100) : 0;
          const isNearLimit = usagePercentage >= 80;
          
          // Calcular dias restantes do trial
          const trialEndDate = user.trial_end_date ? new Date(user.trial_end_date) : null;
          const today = new Date();
          const daysRemaining = trialEndDate ? Math.ceil((trialEndDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : 0;
          const isExpiringSoon = daysRemaining > 0 && daysRemaining <= 3;
                
                // Definir cor do avatar baseado no status (apenas 3 grupos)
                const getAvatarColor = () => {
                  if (isSubscriber) return 'bg-green-500';
                  if (isTrialActive) return 'bg-blue-500';
                  if (isTrialExpired) return 'bg-red-500';
                  return 'bg-gray-400'; // Fallback
                };
                
                return (
                  <div key={user.user_id} className={`flex items-center justify-between p-4 border rounded-lg ${
                    isSubscriber ? 'border-green-200 bg-green-50' :
                    isTrialActive ? 'border-blue-200 bg-blue-50' :
                    isTrialExpired ? 'border-red-200 bg-red-50' : 
                    'border-gray-200 bg-gray-50'
                  }`}>
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        {/* Avatar com fallback inteligente */}
                        {(() => {
                          const email = user.display_name || '';
                          const isEmail = email.includes('@');
                          
                          // Função para gerar hash MD5 simples (para Gravatar)
                          const generateSimpleHash = (str: string) => {
                            let hash = 0;
                            for (let i = 0; i < str.length; i++) {
                              const char = str.charCodeAt(i);
                              hash = ((hash << 5) - hash) + char;
                              hash = hash & hash; // Convert to 32bit integer
                            }
                            return Math.abs(hash).toString(16);
                          };
                          
                          if (user.avatar_url) {
                            // Avatar do Supabase/Google OAuth
                            return (
                              <img 
                                src={user.avatar_url} 
                                alt={user.display_name || 'Avatar do usuário'}
                                className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
                                onError={(e) => {
                                  // Fallback para avatar colorido se falhar
                                  e.currentTarget.style.display = 'none';
                                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                }}
                              />
                            );
                          } else if (isEmail) {
                            // Avatar gerado baseado no email (estilo identicon)
                            const emailHash = generateSimpleHash(email.toLowerCase().trim());
                            const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(email)}&backgroundColor=${emailHash.slice(0,6)}`;
                            
                            return (
                              <img 
                                src={avatarUrl}
                                alt={user.display_name || 'Avatar do usuário'}
                                className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
                                onError={(e) => {
                                  // Fallback para avatar colorido se falhar
                                  e.currentTarget.style.display = 'none';
                                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                }}
                              />
                            );
                          }
                          
                          return null;
                        })()}
                        
                        {/* Avatar colorido como fallback final */}
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium text-sm ${
                          user.avatar_url || (user.display_name && user.display_name.includes('@')) ? 'hidden' : ''
                        } ${getAvatarColor()}`}>
                          {user.display_name ? user.display_name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div>
                          <p className="font-medium">{user.display_name || 'Usuário sem nome'}</p>
                          <p className="text-sm text-muted-foreground">
                            {isSubscriber ? 'Assinante premium ativo' :
                             isTrialActive && daysRemaining > 0 ? `${daysRemaining} dias restantes` :
                             isTrialActive ? 'Trial ativo' :
                             isTrialExpired ? 'Trial expirado - Conta bloqueada' :
                             'Status indefinido'
                            }
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="text-right min-w-[120px]">
                        <p className="text-sm font-medium">
                          Listas: {user.lists_used || 0}/{user.lists_limit || 10} ({usagePercentage.toFixed(0)}%)
                        </p>
                        {(user.lists_used > 0 || isTrialActive || isSubscriber) && (
                          <>
                            <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                              <div 
                                className={`h-2 rounded-full ${
                                  isSubscriber ? 'bg-green-500' :
                                  isTrialExpired ? 'bg-red-500' :
                                  isNearLimit ? 'bg-red-500' : 'bg-blue-500'
                                }`}
                                style={{ width: `${Math.min(usagePercentage, 100)}%` }}
                              />
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              {usagePercentage.toFixed(0)}% usado
                            </p>
                          </>
                        )}
                      </div>
                      
                      <div className="flex flex-col gap-1">
                        {isSubscriber && (
                          <Badge variant="outline" className="text-xs border-green-500 text-green-600">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Premium
                          </Badge>
                        )}
                        {isTrialExpired && (
                          <Badge variant="destructive" className="text-xs">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Bloqueado
                          </Badge>
                        )}
                        {isTrialActive && isNearLimit && (
                          <Badge variant="destructive" className="text-xs">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Limite Próximo
                          </Badge>
                        )}
                        {isTrialActive && isExpiringSoon && (
                          <Badge variant="outline" className="text-xs border-orange-500 text-orange-600">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Expirando
                          </Badge>
                        )}
                        {isTrialActive && !isNearLimit && !isExpiringSoon && (
                          <Badge variant="secondary" className="text-xs">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Normal
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                    );
                  })}
                </div>

                {/* Controles de Paginação */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-4 border-t">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>
                        Mostrando {((currentPage - 1) * itemsPerPage) + 1} a {Math.min(currentPage * itemsPerPage, filteredUsers.length)} de {filteredUsers.length} usuários
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Anterior
                      </Button>
                      
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }
                          
                          return (
                            <Button
                              key={pageNum}
                              variant={currentPage === pageNum ? "default" : "outline"}
                              size="sm"
                              className="w-8 h-8 p-0"
                              onClick={() => setCurrentPage(pageNum)}
                            >
                              {pageNum}
                            </Button>
                          );
                        })}
                      </div>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                      >
                        Próxima
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TrialAnalytics;