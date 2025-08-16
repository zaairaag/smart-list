
import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CreditCard, QrCode, Shield, X, AlertCircle, User, CheckCircle } from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { useToast } from '@/hooks/use-toast';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import { supabase } from '@/integrations/supabase/client';

interface CheckoutTransparenteModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan?: {
    id: string;
    name: string;
    price: number;
    currency: string;
    trial_days?: number;
  };
  onPaymentSuccess?: () => void;
}

declare global {
  interface Window {
    MercadoPago: any;
    DeviceFingerprint: any;
  }
}

export function CheckoutTransparenteModal({ 
  isOpen, 
  onClose, 
  plan,
  onPaymentSuccess 
}: CheckoutTransparenteModalProps) {
  const { user, profile } = useSupabaseAuth();
  const { toast } = useToast();
  const { paymentStatus, isPolling, startPolling, clearPaymentStatus } = usePaymentStatus();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentType, setPaymentType] = useState<'credit_card' | 'pix'>('pix');
  const [mp, setMp] = useState<any>(null);
  const [pixData, setPixData] = useState<any>(null);
  const [mpPublicKey, setMpPublicKey] = useState<string>('');
  const [showProfileWarning, setShowProfileWarning] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'form' | 'processing' | 'success'>('form');
  const [isLoadingMp, setIsLoadingMp] = useState(false);
  const [deviceId, setDeviceId] = useState<string>('');
  const [secureFields, setSecureFields] = useState<any>(null);
  const [cardToken, setCardToken] = useState<string>('');
  
  // Refs para os Secure Fields
  const cardNumberRef = useRef<HTMLDivElement>(null);
  const expirationDateRef = useRef<HTMLDivElement>(null);
  const securityCodeRef = useRef<HTMLDivElement>(null);
  
  const [cardData, setCardData] = useState({
    name: '',
    installments: 1
  });

  // Limpar dados quando modal fechar
  useEffect(() => {
    if (!isOpen) {
      setPaymentStep('form');
      setIsProcessing(false);
      setPixData(null);
      setCardData({
        name: '',
        installments: 1
      });
      setSecureFields(null);
      setCardToken('');
      clearPaymentStatus();
      setShowProfileWarning(false);
    }
  }, [isOpen]); // Removido clearPaymentStatus das dependências

  // Verificar se dados essenciais estão completos
  useEffect(() => {
    if (isOpen && profile) {
      const missingCpf = !profile.cpf;
      setShowProfileWarning(missingCpf);
    }
  }, [isOpen, profile]);

  // Inicializar Mercado Pago SDK com Secure Fields e Device Fingerprint
  useEffect(() => {
    if (isOpen && !mpPublicKey) {
      const fetchMpConfig = async () => {
        try {
          console.log('Fetching Mercado Pago config...');
          setIsLoadingMp(true);
          
          const { data, error } = await supabase.functions.invoke('mercadopago-config');
          
          if (error || !data?.public_key) {
            console.error('Error fetching MP config:', error);
            toast({
              title: "Erro de configuração",
              description: "Não foi possível carregar a configuração do pagamento",
              variant: "destructive"
            });
            setIsLoadingMp(false);
            return;
          }

          setMpPublicKey(data.public_key);
          console.log('MP Public Key loaded:', data.public_key.substring(0, 20) + '...');

          // Carregar SDK do Mercado Pago V2 com Device Fingerprint
          const loadScripts = async () => {
            // Carregar SDK principal
            const mpScript = document.createElement('script');
            mpScript.src = 'https://sdk.mercadopago.com/js/v2';
            
            // Carregar Device Fingerprint
            const deviceScript = document.createElement('script');
            deviceScript.src = 'https://www.mercadopago.com/v2/security.js';
            deviceScript.setAttribute('view', 'checkout');
            
            const loadPromises = [
              new Promise((resolve, reject) => {
                mpScript.onload = resolve;
                mpScript.onerror = reject;
                document.head.appendChild(mpScript);
              }),
              new Promise((resolve, reject) => {
                deviceScript.onload = resolve;
                deviceScript.onerror = reject;
                document.head.appendChild(deviceScript);
              })
            ];

            await Promise.all(loadPromises);

            if (window.MercadoPago) {
              const mpInstance = new window.MercadoPago(data.public_key, {
                locale: 'pt-BR'
              });
              setMp(mpInstance);
              
              // Gerar Device ID
              if (window.DeviceFingerprint) {
                const deviceId = await window.DeviceFingerprint.getDeviceId();
                setDeviceId(deviceId);
                console.log('Device ID generated:', deviceId);
              }
              
              console.log('Mercado Pago SDK initialized successfully with security features');
            }
            setIsLoadingMp(false);
          };

          await loadScripts();

        } catch (error) {
          console.error('Error initializing MP:', error);
          toast({
            title: "Erro de inicialização",
            description: "Falha ao inicializar sistema de pagamento",
            variant: "destructive"
          });
          setIsLoadingMp(false);
        }
      };

      fetchMpConfig();
    }
  }, [isOpen, mpPublicKey]); // Removido toast das dependências

  // Inicializar Secure Fields quando MP estiver carregado
  useEffect(() => {
    if (mp && paymentType === 'credit_card' && cardNumberRef.current && expirationDateRef.current && securityCodeRef.current) {
      const initializeSecureFields = async () => {
        try {
          const cardForm = mp.cardForm({
            amount: plan?.price?.toString() || '0',
            iframe: true,
            form: {
              id: 'form-checkout',
              cardNumber: {
                id: 'form-checkout__cardNumber',
                placeholder: 'Número do cartão'
              },
              expirationDate: {
                id: 'form-checkout__expirationDate',
                placeholder: 'MM/YY'
              },
              securityCode: {
                id: 'form-checkout__securityCode',
                placeholder: 'CVV'
              },
              cardholderName: {
                id: 'form-checkout__cardholderName',
                placeholder: 'Nome do titular'
              },
              issuer: {
                id: 'form-checkout__issuer',
                placeholder: 'Banco emissor'
              },
              installments: {
                id: 'form-checkout__installments',
                placeholder: 'Parcelas'
              },
              identificationType: {
                id: 'form-checkout__identificationType'
              },
              identificationNumber: {
                id: 'form-checkout__identificationNumber',
                placeholder: 'Número do documento'
              },
              cardholderEmail: {
                id: 'form-checkout__cardholderEmail',
                placeholder: 'E-mail'
              }
            },
            callbacks: {
              onFormMounted: (error: any) => {
                if (error) {
                  console.error('Error mounting card form:', error);
                  return;
                }
                console.log('Card form mounted successfully');
              },
              onSubmit: (event: any) => {
                event.preventDefault();
                // O token será gerado automaticamente
              },
              onFetching: (resource: string) => {
                console.log('Fetching resource:', resource);
              }
            }
          });

          setSecureFields(cardForm);
          console.log('Secure Fields initialized');
        } catch (error) {
          console.error('Error initializing Secure Fields:', error);
        }
      };

      initializeSecureFields();
    }
  }, [mp, paymentType, plan?.price]);

  // Monitorar status do pagamento
  useEffect(() => {
    if (paymentStatus?.status === 'approved') {
      setPaymentStep('success');
      setPixData(null);
      toast({
        title: "Pagamento Confirmado!",
        description: "Sua assinatura foi ativada com sucesso",
      });
      
      // Chamar callback de sucesso
      if (onPaymentSuccess) {
        setTimeout(() => {
          onPaymentSuccess();
        }, 2000);
      }
    }
  }, [paymentStatus]); // Removido onPaymentSuccess e toast das dependências



  const processPayment = async () => {
    if (!user || !plan) {
      console.error('Missing user or plan data');
      return;
    }

    // Validação essencial
    if (!profile?.cpf) {
      setShowProfileWarning(true);
      toast({
        title: "CPF necessário",
        description: "Complete seu CPF no perfil para continuar",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setPaymentStep('processing');

    try {
      console.log('Processing payment for plan:', plan.name);

      let paymentData: any = {
        user_id: user.id,
        payment_type: paymentType,
        plan_id: plan.id,
        device_id: deviceId // Incluir device ID para segurança
      };

      if (paymentType === 'credit_card') {
        // Usar Secure Fields para gerar token
        if (!secureFields) {
          throw new Error('Sistema de pagamento não inicializado corretamente');
        }

        try {
          // Gerar token usando Secure Fields
          const tokenData = await secureFields.createCardToken();
          
          if (!tokenData || !tokenData.id) {
            throw new Error('Token não gerado');
          }

          paymentData.card_token = tokenData.id;
          paymentData.installments = cardData.installments;
          
          console.log('Card token generated successfully:', tokenData.id);
        } catch (error) {
          console.error('Error creating card token with Secure Fields:', error);
          throw new Error('Verifique os dados do cartão e tente novamente');
        }
      } else {
        paymentData.payment_method_id = 'pix';
      }

      console.log('Invoking checkout-transparente function...');

      const { data, error } = await supabase.functions.invoke('checkout-transparente', {
        body: paymentData
      });

      if (error) {
        console.error('Edge function error:', error);
        throw new Error(error.message || 'Erro ao processar pagamento');
      }

      console.log('Payment processed successfully:', data);

      if (paymentType === 'pix') {
        setPixData(data);
        toast({
          title: "PIX Gerado!",
          description: "Use o QR Code ou copie o código PIX para pagar"
        });
        
        if (data.payment_id) {
          startPolling(data.payment_id);
        }
        setPaymentStep('form'); // Voltar para mostrar o PIX
      } else {
        if (data.status === 'approved') {
          setPaymentStep('success');
          toast({
            title: "Pagamento Aprovado!",
            description: "Sua assinatura foi ativada com sucesso"
          });
          
          if (onPaymentSuccess) {
            setTimeout(() => {
              onPaymentSuccess();
            }, 2000);
          }
        } else if (data.status === 'pending') {
          toast({
            title: "Pagamento em Análise",
            description: "Aguarde a confirmação do seu banco"
          });
          
          if (data.payment_id) {
            startPolling(data.payment_id);
          }
          setPaymentStep('form');
        } else {
          throw new Error(`Status: ${data.status_detail || 'Verifique os dados e tente novamente'}`);
        }
      }

    } catch (error: any) {
      console.error('Payment processing error:', error);
      setPaymentStep('form');
      toast({
        title: "Erro no Pagamento",
        description: error.message || "Tente novamente mais tarde",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const copyPixCode = () => {
    if (pixData?.qr_code) {
      navigator.clipboard.writeText(pixData.qr_code);
      toast({
        title: "Código PIX Copiado!",
        description: "Cole no seu app bancário para pagar"
      });
    }
  };

  const handleClose = () => {
    clearPaymentStatus();
    setPixData(null);
    setPaymentStep('form');
    setIsProcessing(false);
    onClose();
  };

  const goToProfile = () => {
    window.location.href = '/perfil';
  };

  // Success Step
  if (paymentStep === 'success') {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="text-center space-y-6 p-4">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            
            <div>
              <h3 className="text-xl font-semibold text-green-900 mb-2">
                Pagamento Confirmado!
              </h3>
              <p className="text-green-700">
                Sua assinatura {plan?.name} foi ativada com sucesso
              </p>
            </div>

            <Button onClick={handleClose} className="w-full">
              Continuar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Loading inicial
  if (isLoadingMp) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="text-center space-y-6 p-8">
            <Loading size="lg" className="mx-auto" />
            <div>
              <h3 className="font-semibold mb-2">Carregando Checkout</h3>
              <p className="text-sm text-muted-foreground">
                Inicializando sistema de pagamento seguro...
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Shield className="w-5 h-5 text-primary" />
              <DialogTitle>Checkout Seguro</DialogTitle>
            </div>
            <Button variant="ghost" size="sm" onClick={handleClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Plan Info */}
          {plan && (
            <Card className="p-4 border-primary/20 bg-gradient-to-r from-primary/5 to-secondary/5">
              <div className="text-center space-y-2">
                <h3 className="font-semibold">{plan.name}</h3>
                <div className="flex items-center justify-center space-x-1">
                  <span className="text-2xl font-bold text-primary">
                    R$ {plan.price.toFixed(2)}
                  </span>
                  <span className="text-muted-foreground">/mês</span>
                </div>
                {plan.trial_days && plan.trial_days > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {plan.trial_days} dias garantidos
                  </Badge>
                )}
              </div>
            </Card>
          )}

          {/* CPF Warning */}
          {showProfileWarning && (
            <Card className="p-4 border-yellow-200 bg-yellow-50">
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-medium text-yellow-800">CPF Obrigatório</h4>
                  <p className="text-sm text-yellow-700 mt-1">
                    Para processar pagamentos, complete seu CPF no perfil.
                  </p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-2"
                    onClick={goToProfile}
                  >
                    <User className="w-4 h-4 mr-2" />
                    Completar Perfil
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Processing State */}
          {paymentStep === 'processing' && (
            <Card className="p-6 text-center">
              <Loading size="lg" className="mx-auto mb-4" />
              <h3 className="font-semibold mb-2">Processando Pagamento</h3>
              <p className="text-sm text-muted-foreground">
                Aguarde enquanto processamos seu pagamento...
              </p>
            </Card>
          )}

          {/* PIX Success */}
          {pixData && paymentStep === 'form' && (
            <Card className="p-4 border-green-200 bg-green-50">
              <div className="text-center space-y-4">
                <h3 className="font-semibold text-green-800">PIX Gerado com Sucesso!</h3>
                {pixData.qr_code_base64 && (
                  <div className="bg-white p-4 rounded-lg inline-block">
                    <img 
                      src={`data:image/png;base64,${pixData.qr_code_base64}`} 
                      alt="QR Code PIX" 
                      className="mx-auto w-48 h-48"
                    />
                  </div>
                )}
                <Button onClick={copyPixCode} className="w-full">
                  Copiar Código PIX
                </Button>
                <p className="text-xs text-green-700">
                  Pagamento processado em até 2 minutos
                </p>
                
                {isPolling && (
                  <div className="flex items-center justify-center space-x-2 text-blue-600">
                    <Loading size="sm" />
                    <span className="text-sm">Aguardando confirmação...</span>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Payment Form */}
          {!pixData && paymentStep === 'form' && (
            <>
              <Tabs value={paymentType} onValueChange={(value) => setPaymentType(value as any)}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="pix">
                    <QrCode className="w-4 h-4 mr-2" />
                    PIX
                  </TabsTrigger>
                  <TabsTrigger value="credit_card" disabled={!mp}>
                    <CreditCard className="w-4 h-4 mr-2" />
                    Cartão
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="pix" className="space-y-4">
                  <div className="text-center p-6 border-2 border-dashed border-muted rounded-lg">
                    <QrCode className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                    <h3 className="font-semibold mb-2">Pagamento via PIX</h3>
                    <p className="text-sm text-muted-foreground">
                      Clique em "Pagar com PIX" para gerar o QR Code
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="credit_card" className="space-y-4">
                  {!mp ? (
                    <div className="text-center p-6 border-2 border-dashed border-muted rounded-lg">
                      <Loading size="lg" className="mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">
                        Carregando sistema de cartão...
                      </p>
                    </div>
                  ) : (
                    <form id="form-checkout" className="space-y-3">
                      <div>
                        <Label htmlFor="form-checkout__cardNumber">Número do Cartão</Label>
                        <div ref={cardNumberRef} id="form-checkout__cardNumber" className="border rounded-md p-2 min-h-[40px]"></div>
                      </div>
                      
                      <div>
                        <Label htmlFor="form-checkout__cardholderName">Nome no Cartão</Label>
                        <Input
                          id="form-checkout__cardholderName"
                          placeholder="NOME COMPLETO"
                          value={cardData.name}
                          onChange={(e) => setCardData(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="form-checkout__expirationDate">Validade</Label>
                          <div ref={expirationDateRef} id="form-checkout__expirationDate" className="border rounded-md p-2 min-h-[40px]"></div>
                        </div>
                        <div>
                          <Label htmlFor="form-checkout__securityCode">CVV</Label>
                          <div ref={securityCodeRef} id="form-checkout__securityCode" className="border rounded-md p-2 min-h-[40px]"></div>
                        </div>
                      </div>
                      
                      {/* Campos ocultos necessários para o Mercado Pago */}
                      <input type="hidden" id="form-checkout__issuer" />
                      <input type="hidden" id="form-checkout__installments" value={cardData.installments} />
                      <input type="hidden" id="form-checkout__identificationType" value="CPF" />
                      <input type="hidden" id="form-checkout__identificationNumber" value={profile?.cpf || ''} />
                      <input type="hidden" id="form-checkout__cardholderEmail" value={user?.email || ''} />
                    </form>
                  )}
                </TabsContent>
              </Tabs>

              {/* Payment Button */}
              <Button 
                size="lg" 
                className="w-full"
                onClick={processPayment}
                disabled={isProcessing || (paymentType === 'credit_card' && !mp) || !profile?.cpf}
              >
                {isProcessing ? (
                  <>
                    <Loading size="sm" className="mr-2" />
                    Processando...
                  </>
                ) : (paymentType === 'credit_card' && !mp) ? (
                  <>
                    <Loading size="sm" className="mr-2" />
                    Carregando...
                  </>
                ) : (
                  <>
                    {paymentType === 'credit_card' ? (
                      <CreditCard className="w-4 h-4 mr-2" />
                    ) : (
                      <QrCode className="w-4 h-4 mr-2" />
                    )}
                    {paymentType === 'credit_card' ? 'Pagar com Cartão' : 'Pagar com PIX'}
                  </>
                )}
              </Button>
            </>
          )}

          <p className="text-xs text-center text-muted-foreground">
            Pagamento 100% seguro via Mercado Pago
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
