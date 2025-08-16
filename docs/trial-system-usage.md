# Sistema de Trial - Guia de Uso

## Visão Geral

O sistema de trial foi implementado para gerenciar o acesso a recursos premium da aplicação. Este documento explica como usar os componentes e hooks disponíveis.

## Componentes Principais

### 1. TrialStatus
Exibe o status atual do trial do usuário.

```tsx
import { TrialStatus } from '@/components/TrialStatus';

// Uso básico
<TrialStatus />

// Com opções de upgrade
<TrialStatus 
  showUpgradeOption={true}
  onUpgrade={() => console.log('Upgrade clicked')}
/>
```

### 2. TrialBanner
Banner promocional para incentivar upgrade.

```tsx
import { TrialBanner } from '@/components/trial/TrialBanner';

<TrialBanner />
```

### 3. TrialLimitGuard
Protege funcionalidades baseado nos limites do trial.

```tsx
import { TrialLimitGuard } from '@/components/TrialLimitGuard';
import { TrialResourceType } from '@/types/trial';

<TrialLimitGuard 
  resourceType={TrialResourceType.ITEMS_PER_LIST}
  fallback={<div>Limite atingido! Faça upgrade.</div>}
>
  <button>Adicionar Item</button>
</TrialLimitGuard>
```

### 4. TrialUpgrade
Modal/componente de upgrade.

```tsx
import { TrialUpgrade } from '@/components/trial/TrialUpgrade';

<TrialUpgrade
  variant="modal"
  urgency="high"
  onUpgrade={() => handleUpgrade()}
  onClose={() => setShowModal(false)}
/>
```

## Hooks

### useTrialStatus
Hook principal para gerenciar o status do trial.

```tsx
import { useTrialStatus } from '@/hooks/useTrialStatus';

function MyComponent() {
  const {
    trialStatus,
    isLoading,
    error,
    validateResourceAccess,
    incrementResourceUsage,
    decrementResourceUsage,
    getResourceUsage
  } = useTrialStatus();

  // Verificar se pode usar um recurso
  const canAddItem = validateResourceAccess(TrialResourceType.ITEMS_PER_LIST);
  
  // Incrementar uso de recurso
  const handleAddItem = async () => {
    if (canAddItem) {
      await incrementResourceUsage(TrialResourceType.ITEMS_PER_LIST);
      // Adicionar item...
    }
  };

  return (
    <div>
      {trialStatus && (
        <p>Dias restantes: {trialStatus.daysRemaining}</p>
      )}
    </div>
  );
}
```

## Tipos de Recursos

```tsx
enum TrialResourceType {
  LISTS = 'lists',
  FAVORITES = 'favorites', 
  ITEMS_PER_LIST = 'items_per_list',
  PRICE_ALERTS = 'price_alerts',
  EXPORTS = 'exports'
}
```

## Integração Rápida

Para facilitar a implementação, use o componente de integração:

```tsx
import { TrialIntegration, useTrialGuard } from '@/components/trial/TrialIntegration';

function HomePage() {
  const { createGuard } = useTrialGuard();

  return (
    <TrialIntegration showStatus={true} showBanner={true}>
      <div>Conteúdo da página</div>
      
      {createGuard(
        TrialResourceType.LISTS,
        <button>Criar Lista</button>,
        <div>Upgrade para criar mais listas</div>
      )}
    </TrialIntegration>
  );
}
```

## Páginas de Administração

### TrialAdminPage
Página completa para administradores gerenciarem o sistema de trial.

```tsx
import { TrialAdminPage } from '@/pages/admin/TrialAdminPage';

// Adicionar à rota de admin
<Route path="/admin/trial" component={TrialAdminPage} />
```

### TrialAnalytics
Componente de análises para administradores.

```tsx
import { TrialAnalytics } from '@/components/admin/TrialAnalytics';

<TrialAnalytics />
```

### TrialSettings
Componente de configurações para administradores.

```tsx
import { TrialSettings } from '@/components/admin/TrialSettings';

<TrialSettings />
```

## Exemplos de Implementação

### Proteger Criação de Lista

```tsx
function CreateListButton() {
  const { incrementResourceUsage } = useTrialStatus();

  const handleCreateList = async () => {
    await incrementResourceUsage(TrialResourceType.LISTS);
    // Criar lista...
  };

  return (
    <TrialLimitGuard resourceType={TrialResourceType.LISTS}>
      <button onClick={handleCreateList}>
        Criar Nova Lista
      </button>
    </TrialLimitGuard>
  );
}
```

### Proteger Adição de Itens

```tsx
function AddItemButton({ onAddItem }) {
  return (
    <TrialLimitGuard 
      resourceType={TrialResourceType.ITEMS_PER_LIST}
      fallback={
        <button disabled className="opacity-50">
          Limite atingido - Upgrade
        </button>
      }
    >
      <button onClick={onAddItem}>
        Adicionar Item
      </button>
    </TrialLimitGuard>
  );
}
```

### Modal de Upgrade

```tsx
function UpgradeModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
      <TrialUpgrade
        variant="modal"
        urgency="high"
        onUpgrade={() => {
          // Redirecionar para pagamento
          window.location.href = '/upgrade';
        }}
        onClose={onClose}
      />
    </div>
  );
}
```

## Configuração do Backend

O sistema espera as seguintes tabelas no Supabase:

- `trial_status`: Status do trial por usuário
- `trial_settings`: Configurações globais do trial
- `trial_usage`: Uso de recursos por usuário

Consulte as migrações em `supabase/migrations/` para a estrutura completa.

## Considerações de Performance

- O hook `useTrialStatus` usa cache para evitar requisições desnecessárias
- Os componentes são otimizados com `React.memo` quando apropriado
- As verificações de limite são feitas localmente sempre que possível

## Troubleshooting

### Erro: "Trial status not found"
- Verifique se o usuário está autenticado
- Confirme se a tabela `trial_status` existe
- Verifique se o trial foi inicializado para o usuário

### Componentes não aparecem
- Verifique se as importações estão corretas
- Confirme se o contexto de autenticação está configurado
- Verifique o console para erros de JavaScript

### Limites não funcionam
- Confirme se os tipos de recurso estão corretos
- Verifique se as configurações do trial estão definidas
- Teste com dados de exemplo no ambiente de desenvolvimento