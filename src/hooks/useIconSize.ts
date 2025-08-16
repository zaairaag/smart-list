
import { useCallback } from 'react';
import { useIsMobile } from './use-mobile';

export interface IconSizeConfig {
  xs: string; // 320px - iPhone SE
  sm: string; // 360px - Galaxy S20
  md: string; // 375px - iPhone padrão
  lg: string; // 414px - iPhone Plus
  xl: string; // 768px+ - Tablets
  base: string; // Default fallback
}

export const useIconSize = () => {
  const isMobile = useIsMobile();

  const getIconSize = useCallback((config: Partial<IconSizeConfig> = {}) => {
    const defaults: IconSizeConfig = {
      xs: 'h-3 w-3',
      sm: 'h-4 w-4',
      md: 'h-4 w-4', 
      lg: 'h-5 w-5',
      xl: 'h-6 w-6',
      base: 'h-5 w-5'
    };

    const sizes = { ...defaults, ...config };

    // Detectar largura da tela com mais precisão para diferentes dispositivos
    const width = typeof window !== 'undefined' ? window.innerWidth : 0;
    
    if (width <= 320) return sizes.xs;      // iPhone SE
    if (width <= 360) return sizes.sm;      // Galaxy S20
    if (width <= 375) return sizes.md;      // iPhone padrão
    if (width <= 414) return sizes.lg;      // iPhone Plus
    if (width >= 768) return sizes.xl;      // Tablets
    
    return isMobile ? sizes.sm : sizes.base;
  }, [isMobile]);

  const getResponsiveIconClass = useCallback((baseClass: string = 'h-4 w-4') => {
    return `${baseClass} transition-all duration-200 ease-in-out`;
  }, []);

  const getTouchTargetSize = useCallback(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 0;
    
    // Área tocável otimizada para diferentes dispositivos
    if (width <= 320) return 'min-h-[40px] min-w-[40px]';  // iPhone SE
    if (width <= 360) return 'min-h-[42px] min-w-[42px]';  // Galaxy S20
    if (width <= 375) return 'min-h-[44px] min-w-[44px]';  // iPhone padrão
    return 'min-h-[48px] min-w-[48px]';                    // Maiores
  }, []);

  return {
    getIconSize,
    getResponsiveIconClass,
    getTouchTargetSize,
    isMobile
  };
};
