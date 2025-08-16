import React, { useEffect, useState } from 'react';
import { usuariosService } from '@/services/usuariosService';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, History } from 'lucide-react';

interface HistoricoUsuarioProps {
  userId: string;
  trialEndDate?: string | null;
  subscriptionStatus?: string;
}

interface AuditLogItem {
  id: string;
  admin_user_id: string | null;
  target_user_id: string;
  action: string;
  details: unknown;
  created_at: string;
}

export function HistoricoUsuario({ userId, trialEndDate, subscriptionStatus }: HistoricoUsuarioProps) {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    async function carregar() {
      try {
        setLoading(true);
        setError(null);
        // Timeout de segurança para evitar loading infinito em caso de travas de rede/RLS
        timeoutId = setTimeout(() => {
          if (mounted) {
            console.warn('HistoricoUsuario: timeout ao carregar logs (10s)');
            setError('Tempo esgotado ao carregar o histórico. Tente novamente.');
            setLoading(false);
          }
        }, 10000);

        const data = await usuariosService.buscarLogsAuditoria(userId, 50);
        if (!mounted) return;
        if (timeoutId) clearTimeout(timeoutId);
        // Manter apenas eventos relevantes de assinatura/planos
        const relevantes = (Array.isArray(data) ? data : []).filter((l) => (
          l.action === 'subscription_status_change' ||
          l.action === 'subscription_created' ||
          l.action === 'subscription_renewed' ||
          l.action === 'subscription_canceled' ||
          l.action === 'trial_expired'
        ));
        setLogs(relevantes);
      } catch (e) {
        if (!mounted) return;
        // Log detalhado no console para depuração
        console.error('HistoricoUsuario: falha ao carregar logs', e);
        const message = (e as { message?: string })?.message || 'Não foi possível carregar o histórico.';
        setError(message);
      } finally {
        if (mounted) {
          if (timeoutId) clearTimeout(timeoutId);
          setLoading(false);
        }
      }
    }
    if (!userId) {
      // Se não há userId, não tentar carregar e finalizar loading
      setLogs([]);
      setError(null);
      setLoading(false);
    } else {
      carregar();
    }
    return () => {
      mounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [userId]);

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <History className="h-4 w-4" /> Carregando histórico...
        </div>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-5/6" />
        <Skeleton className="h-10 w-4/6" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 text-sm text-red-600">
        <AlertTriangle className="h-4 w-4" /> {error}
      </div>
    );
  }

  const trialExpiredBanner = (() => {
    if (!trialEndDate) return null;
    if (subscriptionStatus === 'trial') return null;
    const end = new Date(trialEndDate);
    const now = new Date();
    if (!isNaN(end.getTime()) && end < now) {
      return (
        <div className="text-xs rounded-md border border-amber-200 bg-amber-50 text-amber-800 px-3 py-2">
          Período trial encerrado em {end.toLocaleDateString('pt-BR')}.
        </div>
      );
    }
    return null;
  })();

  if (!logs.length) {
    return (
      <div className="space-y-3">
        {trialExpiredBanner}
        <div className="text-sm text-muted-foreground">Nenhuma atividade registrada para este usuário.</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {trialExpiredBanner}
      {logs.map((log, idx) => (
        <div key={log.id}>
          <div className="flex items-start justify-between">
            <div>
              {renderHumanMessage(log)}
            </div>
            {/* Mantemos detalhes compactos caso precise ver campos crus */}
            {/* {renderDetails(log.details)} */}
          </div>
          {idx < logs.length - 1 && <Separator className="mt-3" />}
        </div>
      ))}
    </div>
  );
}

function formatAction(action: string) {
  switch (action) {
    case 'subscription_status_change':
      return 'Alteração de Assinatura';
    case 'profile_update':
      return 'Atualização de Perfil';
    case 'account_status_change':
      return 'Alteração de Status da Conta';
    default:
      return action;
  }
}

function renderDetails(details: unknown) {
  // Exibe JSON de forma simples e segura
  try {
    const content = typeof details === 'string' ? JSON.parse(details) : details;
    if (content && typeof content === 'object') {
      const entries = Object.entries(content as Record<string, unknown>);
      return (
        <div className="text-xs text-muted-foreground max-w-[55%] text-right">
          {entries.slice(0, 4).map(([k, v]) => (
            <div key={k}><b>{k}:</b> {stringifyValue(v)}</div>
          ))}
          {entries.length > 4 && <div>…</div>}
        </div>
      );
    }
    return <div className="text-xs text-muted-foreground">{String(content ?? '')}</div>;
  } catch {
    return <div className="text-xs text-muted-foreground">{String(details ?? '')}</div>;
  }
}

function stringifyValue(v: unknown): string {
  if (v == null) return '';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

type SubscriptionDetails = {
  valor_anterior?: string;
  valor_novo?: string;
  old?: string;
  new?: string;
  from?: string;
  to?: string;
  motivo?: string;
  reason?: string;
  trial_end_date?: string;
  [k: string]: unknown;
};

function renderHumanMessage(log: AuditLogItem) {
  const when = new Date(log.created_at).toLocaleString('pt-BR');
  const title = formatAction(log.action);
  let line = '';
  try {
    const d: SubscriptionDetails = typeof log.details === 'string' ? JSON.parse(log.details) : (log.details as SubscriptionDetails);
    if (log.action === 'subscription_status_change') {
      const from = d?.valor_anterior ?? d?.old ?? d?.from;
      const to = d?.valor_novo ?? d?.new ?? d?.to;
      if (from !== 'premium' && to === 'premium') line = 'Assinou plano Premium';
      else if (from === 'premium' && to !== 'premium') line = 'Cancelou o plano';
      else line = 'Alteração de assinatura';
    } else if (log.action === 'subscription_created') {
      line = 'Assinou plano Premium';
    } else if (log.action === 'subscription_renewed') {
      line = 'Renovou a assinatura';
    } else if (log.action === 'subscription_canceled') {
      line = 'Cancelou a assinatura';
    } else if (log.action === 'trial_expired') {
      const end = d?.trial_end_date ? new Date(String(d.trial_end_date)) : null;
      line = `Fim do período trial${end ? ` (${end.toLocaleDateString('pt-BR')})` : ''}`;
    } else {
      // Outros eventos não devem aparecer, mas se vierem, mantém título
      line = title;
    }
  } catch {
    line = title;
  }

  return (
    <div>
      <div className="text-sm font-medium">{line}</div>
      <div className="text-xs text-muted-foreground">{when}</div>
    </div>
  );
}
