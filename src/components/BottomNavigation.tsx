
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { ShoppingCart } from 'lucide-react';
import { useListasCount } from '@/hooks/useListasCount';
import { useIconSize } from '@/hooks/useIconSize';
import { useDeviceDetection } from '@/hooks/useDeviceDetection';
import { CSSProperties } from 'react';

export default function BottomNavigation() {
  const { totalListas, isLoading, error } = useListasCount();
  const { getIconSize, isMobile } = useIconSize();
  const { isSamsungS22 } = useDeviceDetection();

  // Configurações responsivas para o FAB com carrinho verde
  const fabSize = getIconSize({
    xs: 'w-16 h-16', // iPhone SE - 64px
    sm: 'w-20 h-20', // iPhone padrão - 80px  
    md: 'w-20 h-20', // iPhone Plus - 80px
    lg: 'w-24 h-24'  // Tablets - 96px
  });

  // Ícone do carrinho 30% menor por padrão
  const iconSize = getIconSize({
    xs: 'h-5 w-5',   // Reduzido de h-7 w-7
    sm: 'h-6 w-6',   // Reduzido de h-8 w-8
    md: 'h-6 w-6',   // Reduzido de h-9 w-9
    lg: 'h-8 w-8'    // Reduzido de h-11 w-11
  });

  // Otimizações específicas para Samsung S22
  const getSamsungS22Optimizations = (): { style?: CSSProperties } => {
    if (!isSamsungS22) return {};
    
    return {
      style: {
        transform: 'translateZ(0)',
        WebkitBackfaceVisibility: 'hidden' as const,
        backfaceVisibility: 'hidden' as const,
        willChange: 'transform'
      } as CSSProperties
    };
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 pointer-events-none">
      {/* FAB Central - Carrinho Verde - Centralização Melhorada */}
      <div 
        className={`
          absolute bottom-6 pointer-events-auto
          ${isSamsungS22 ? 'transform-gpu' : ''}
          flex items-center justify-center w-full
        `}
        {...getSamsungS22Optimizations()}
      >
        <div
          className={`
            ${fabSize} rounded-full shadow-2xl cursor-pointer
            ${isSamsungS22 ? 'transform-gpu will-change-transform' : ''}
            transition-all duration-300 ease-out
            ${isMobile ? 'active:scale-95' : 'hover:scale-110'}
            hover:shadow-green-500/40 hover:shadow-2xl
            relative overflow-hidden border-0 p-0
            bg-gradient-to-br from-green-500 via-green-600 to-green-700
            hover:from-green-600 hover:via-green-700 hover:to-green-800
            group
          `}
          style={{
            boxShadow: `
              0 0 0 4px #16a34a,
              0 0 0 8px rgba(34, 197, 94, 0.3),
              0 6px 25px rgba(34, 197, 94, 0.6),
              0 12px 45px rgba(0,0,0,0.25),
              inset 0 3px 6px rgba(255,255,255,0.3),
              inset 0 -3px 6px rgba(0,0,0,0.3)
            `
          }}
        >
          <Link to="/listas" className="flex flex-col items-center justify-center w-full h-full relative rounded-full">
            {/* Apenas o ícone do carrinho - SEM contador */}
            <div className="flex items-center justify-center h-full relative z-10">
              <ShoppingCart 
                className={`
                  ${iconSize} transition-all duration-300 text-white
                  group-hover:scale-125 group-active:scale-110
                `} 
                strokeWidth={2.5}
                style={{
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.4))'
                }}
              />
            </div>
            
            {/* Efeito de brilho superior */}
            <div 
              className="absolute top-3 left-3 w-6 h-6 rounded-full opacity-40 pointer-events-none"
              style={{
                background: 'radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.3) 50%, transparent 80%)',
                filter: 'blur(1px)'
              }}
            />
            
            {/* Reflexo lateral */}
            <div 
              className="absolute top-2 right-3 w-3 h-8 rounded-full opacity-30 pointer-events-none"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.6) 50%, transparent 100%)',
                transform: 'rotate(15deg)',
                filter: 'blur(0.5px)'
              }}
            />
          </Link>
        </div>
      </div>
      
      {/* Área de padding para conteúdo não ficar atrás do FAB */}
      <div className="h-20" />
    </div>
  );
}
