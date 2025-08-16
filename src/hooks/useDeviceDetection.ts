
import { useState, useEffect } from 'react';

interface DeviceInfo {
  isSamsungS22: boolean;
  isHighDensity: boolean;
  pixelRatio: number;
  screenWidth: number;
  screenHeight: number;
}

export function useDeviceDetection() {
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>({
    isSamsungS22: false,
    isHighDensity: false,
    pixelRatio: 1,
    screenWidth: 0,
    screenHeight: 0
  });

  useEffect(() => {
    const detectDevice = () => {
      const pixelRatio = window.devicePixelRatio || 1;
      const screenWidth = window.screen.width;
      const screenHeight = window.screen.height;
      
      // Samsung S22 tem características específicas:
      // - Pixel ratio: ~3.0-4.0
      // - Resolução: 1080x2340 (ou similar)
      // - User agent pode conter Samsung
      const isSamsungS22 = (
        pixelRatio >= 3.0 &&
        screenWidth >= 360 && screenWidth <= 430 &&
        screenHeight >= 780 && screenHeight <= 920
      ) || (
        /samsung/i.test(navigator.userAgent) &&
        pixelRatio >= 3.0
      );

      const isHighDensity = pixelRatio >= 2.5;

      setDeviceInfo({
        isSamsungS22,
        isHighDensity,
        pixelRatio,
        screenWidth,
        screenHeight
      });
    };

    detectDevice();

    // Re-detectar em mudanças de orientação
    window.addEventListener('resize', detectDevice);
    window.addEventListener('orientationchange', detectDevice);

    return () => {
      window.removeEventListener('resize', detectDevice);
      window.removeEventListener('orientationchange', detectDevice);
    };
  }, []);

  return deviceInfo;
}
