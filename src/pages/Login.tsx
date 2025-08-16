import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth, cleanupAuthState } from '@/providers/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ShoppingCart, Chrome, MapPin } from 'lucide-react';
import { logger } from '@/utils/logger';
const Login = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    isAuthenticated,
    isAdmin,
    isLoading: authLoading
  } = useAuth();
  const navigate = useNavigate();
  const {
    toast
  } = useToast();

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      if (isAdmin) {
        navigate('/admin', {
          replace: true
        });
      } else {
        navigate('/', {
          replace: true
        });
      }
    }
  }, [isAuthenticated, isAdmin, authLoading, navigate]);

  // Show loading while checking auth state
  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-blue-600 font-medium">Carregando...</p>
        </div>
      </div>;
  }

  // Don't render if already authenticated
  if (isAuthenticated) {
    return null;
  }
  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      cleanupAuthState();
      try {
        await supabase.auth.signOut({
          scope: 'global'
        });
      } catch (err) {
        logger.ui.error('Global signOut falhou (continuando)', err);
      }
      const redirectUrl = window.location.origin;
      const {
        error
      } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent'
          }
        }
      });
      if (error) {
        throw error;
      }
      toast({
        title: "Redirecionando...",
        description: "Você será redirecionado para fazer login com Google."
      });
    } catch (error: any) {
      console.error('❌ Erro no login Google:', error);
      let errorMessage = 'Erro ao fazer login com Google';
      if (error.message?.includes('invalid_request')) {
        errorMessage = 'Google Auth não configurado. Verifique as configurações no Supabase.';
      } else if (error.message?.includes('unauthorized_client')) {
        errorMessage = 'Cliente não autorizado. Verifique as URLs de redirecionamento.';
      } else if (error.message?.includes('redirect_uri_mismatch')) {
        errorMessage = 'URL de redirecionamento incorreta.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      setError(errorMessage);
      toast({
        variant: "destructive",
        title: "Erro no login",
        description: errorMessage
      });
    } finally {
      setIsLoading(false);
    }
  };
  return <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-100 via-green-50 to-emerald-100 p-4 font-['Inter',_sans-serif] relative">
      
      <Card className="w-full max-w-[420px] min-w-[320px] bg-white/95 backdrop-blur-xl border-0 shadow-[0_20px_60px_rgba(0,0,0,0.12)] relative rounded-[24px] overflow-hidden">
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/70 to-white/30 rounded-[24px] pointer-events-none"></div>
        
        {/* Decorative top border */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-pink-500 via-blue-500 to-cyan-500"></div>
        
        <CardHeader className="text-center space-y-8 relative pt-12 pb-8">
          {/* Logo */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="relative w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center shadow-xl">
                <div className="w-14 h-14 bg-gradient-to-br from-purple-500 via-pink-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <ShoppingCart className="w-8 h-8 text-white" />
                </div>
              </div>
            </div>
          </div>
          
          {/* Brand Typography with new colors */}
          <div className="space-y-5">
            <CardTitle className="text-5xl font-black tracking-tight relative" style={{
            fontWeight: 900,
            lineHeight: 1.1
          }}>
              <span className="bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">Promo</span>
              <span className="bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent">JUINA</span>
            </CardTitle>
            
            {/* Location subtitle */}
            <div className="flex items-center justify-center gap-3 text-base font-semibold">
              <MapPin className="w-5 h-5 text-emerald-500" />
              <span className="font-bold text-gray-700">JUÍNA - Mato Grosso</span>
            </div>
            
            <CardDescription className="text-lg text-gray-700 font-light leading-relaxed px-4" style={{
            lineHeight: 1.6,
            fontWeight: 300
          }}>
              Compare ofertas dos supermercados e{' '}
              <span className="font-semibold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                economize muito
              </span>{' '}
              nas suas compras! 🛒💰
            </CardDescription>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-8 relative px-8 pb-10">
          {error && <Alert variant="destructive" className="border-0 bg-red-50/90 backdrop-blur-sm rounded-2xl border-l-4 border-l-red-500">
              <AlertDescription className="font-medium text-red-700">{error}</AlertDescription>
            </Alert>}
          
          {/* Green Google Button */}
          <Button onClick={handleGoogleLogin} disabled={isLoading} className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl font-bold text-lg" style={{
          height: '56px',
          fontSize: '17px'
        }} size="lg">
            <Chrome className="w-6 h-6 mr-4 text-white" />
            <span className="font-black tracking-wide">
              {isLoading ? <span className="flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Entrando...
                </span> : 'Entrar com Google'}
            </span>
          </Button>
          
          {/* Privacy notice */}
          <div className="text-center text-sm leading-relaxed font-light opacity-80 space-y-2">
            <div className="flex items-center justify-center gap-2 text-gray-600">
              <span>App  Juinense</span>
            </div>
            <div className="text-gray-500">
              Ao continuar, você concorda com nossos{' '}
              <a href="#" className="font-semibold text-transparent bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text hover:from-purple-700 hover:to-blue-700 underline-offset-4 hover:underline transition-all duration-300">
                Termos de Uso
              </a>{' '}
              e{' '}
              <a href="#" className="font-semibold text-transparent bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text hover:from-blue-700 hover:to-cyan-700 underline-offset-4 hover:underline transition-all duration-300">
                Política de Privacidade
              </a>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>;
};
export default Login;