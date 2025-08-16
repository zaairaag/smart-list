import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Crown, 
  Check, 
  Zap, 
  Star, 
  Shield,
  Infinity,
  TrendingUp,
  Sparkles
} from 'lucide-react';

interface TrialUpgradeProps {
  variant?: 'card' | 'banner';
  showFeatures?: boolean;
}

export const TrialUpgrade: React.FC<TrialUpgradeProps> = ({
  variant = 'card',
  showFeatures = true
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const features = [
    {
      icon: <Infinity className="h-5 w-5" />,
      title: "Listas Ilimitadas",
      description: "Crie quantas listas quiser"
    },
    {
      icon: <Zap className="h-5 w-5" />,
      title: "Análise Avançada",
      description: "Insights detalhados dos seus produtos"
    },
    {
      icon: <Shield className="h-5 w-5" />,
      title: "Backup Automático",
      description: "Seus dados sempre seguros"
    },
    {
      icon: <TrendingUp className="h-5 w-5" />,
      title: "Relatórios Premium",
      description: "Acompanhe seu progresso"
    }
  ];

  const getUrgencyColor = () => {
    switch (actualUrgency) {
      case 'high': return 'red';
      case 'medium': return 'orange';
      default: return 'blue';
    }
  };

  const getUrgencyMessage = () => {
    if (isExpired) {
      return 'Seu trial expirou! Faça upgrade agora para continuar usando.';
    }
    if (daysRemaining <= 1) {
      return 'Último dia de trial! Não perca suas listas.';
    }
    if (daysRemaining <= 3) {
      return `Apenas ${daysRemaining} dias restantes! Garante já seu acesso completo.`;
    }
    if (nearLimits.length > 0) {
      return 'Você está próximo dos limites do trial. Faça upgrade para continuar sem restrições.';
    }
    return 'Desbloqueie todo o potencial do Oferta Smart Lista!';
  };

  const handleUpgrade = () => {
    if (onUpgrade) {
      onUpgrade();
    } else {
      // Abrir modal com todos os planos
      setShowPlansModal(true);
    }
  };

  if (variant === 'banner') {
    return (
      <div className="p-4 border-l-4 rounded-lg bg-blue-50 border-blue-500">
        <div className="flex items-center gap-3">
          <Crown className="h-5 w-5 text-blue-600" />
          <div>
            <p className="font-medium">Recursos Premium Disponíveis</p>
            <p className="text-sm text-muted-foreground">
              Conheça as funcionalidades avançadas do sistema
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Card 
      className="transition-all duration-300 bg-gradient-to-br from-blue-50 to-blue-100"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <CardHeader className="text-center pb-4">
        <div className="flex items-center justify-center mb-2">
          <div className="p-3 rounded-full bg-blue-500">
            <Crown className="h-6 w-6 text-white" />
          </div>
        </div>
        
        <CardTitle className="text-xl">
          Recursos Premium
        </CardTitle>
        
        <p className="text-muted-foreground">
          Conheça as funcionalidades avançadas disponíveis
        </p>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Recursos Premium */}
        {showFeatures && (
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              Recursos disponíveis:
            </h4>
            <div className="grid grid-cols-1 gap-2">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center gap-3 text-sm">
                  <div className="text-blue-600">
                    {feature.icon}
                  </div>
                  <div>
                    <span className="font-medium">{feature.title}</span>
                    <span className="text-muted-foreground ml-2">{feature.description}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Informativo */}
        <div className="bg-white/50 rounded-lg p-4 border border-white/20">
          <div className="flex items-center gap-2 mb-2">
            <Star className="h-4 w-4 text-blue-600" />
            <span className="font-medium text-blue-700">Informativo</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Estes são os recursos premium disponíveis no sistema. Atualmente em modo informativo.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};