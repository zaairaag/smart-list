import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { 
  HelpCircle, 
  MessageCircle, 
  Phone, 
  Mail, 
  Search,
  ShoppingBag,
  CreditCard,
  MapPin,
  Bell
} from 'lucide-react';

export default function AjudaPage() {
  const [pesquisa, setPesquisa] = useState('');
  const [mensagem, setMensagem] = useState('');

  const faqItems = [
    {
      id: 'como-usar',
      categoria: 'Básico',
      pergunta: 'Como usar o aplicativo?',
      resposta: 'O aplicativo permite comparar preços entre supermercados. Navegue pelas ofertas, inclua itens na sua lista de compras e compare os preços para economizar nas suas compras.'
    },
    {
      id: 'adicionar-lista',
      categoria: 'Lista',
      pergunta: 'Como adicionar produtos à lista?',
      resposta: 'Toque no botão "Incluir na Lista" em qualquer produto. Você pode ver sua lista de compras tocando no ícone da lista no canto superior direito.'
    },
    {
      id: 'comparar-precos',
      categoria: 'Preços',
      pergunta: 'Como funciona a comparação de preços?',
      resposta: 'O app compara automaticamente os preços do mesmo produto em diferentes supermercados, mostrando onde você encontra o melhor preço para cada item.'
    },
    {
      id: 'salvar-lista',
      categoria: 'Listas',
      pergunta: 'Posso salvar minhas listas de compra?',
      resposta: 'Sim! Após incluir produtos na sua lista de compras, você pode salvá-la na aba "Listas" para usar depois ou como modelo para futuras compras.'
    },
    {
      id: 'notificacoes',
      categoria: 'Configurações',
      pergunta: 'Como configurar notificações?',
      resposta: 'Vá para a aba "Perfil" e ative as notificações. Você receberá alertas sobre ofertas especiais e produtos próximos do vencimento.'
    },
    {
      id: 'localização',
      categoria: 'Localização',
      pergunta: 'O app usa minha localização?',
      resposta: 'Apenas se você permitir. Usamos a localização para mostrar supermercados próximos a você, facilitando suas compras.'
    }
  ];

  const categorias = ['Todos', 'Básico', 'Lista', 'Preços', 'Listas', 'Configurações', 'Localização'];
  const [categoriaFiltro, setCategoriaFiltro] = useState('Todos');

  const faqFiltrado = faqItems.filter(item => 
    (categoriaFiltro === 'Todos' || item.categoria === categoriaFiltro) &&
    (pesquisa === '' || 
     item.pergunta.toLowerCase().includes(pesquisa.toLowerCase()) ||
     item.resposta.toLowerCase().includes(pesquisa.toLowerCase()))
  );

  const handleEnviarMensagem = () => {
    if (mensagem.trim()) {
      setMensagem('');
      // Aqui implementaria o envio real da mensagem
    }
  };

  return (
    <div className="p-4 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="p-3 bg-primary/10 rounded-full w-fit mx-auto">
          <HelpCircle className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Central de Ajuda</h1>
        <p className="text-muted-foreground">
          Encontre respostas para suas dúvidas ou entre em contato conosco
        </p>
      </div>

      {/* Busca Rápida */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar ajuda..."
              value={pesquisa}
              onChange={(e) => setPesquisa(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Ações Rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardContent className="p-4 text-center space-y-2">
            <div className="p-3 bg-blue-100 rounded-full w-fit mx-auto">
              <MessageCircle className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="font-semibold">Chat Online</h3>
            <p className="text-sm text-muted-foreground">
              Converse com nosso suporte
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardContent className="p-4 text-center space-y-2">
            <div className="p-3 bg-green-100 rounded-full w-fit mx-auto">
              <Phone className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="font-semibold">Telefone</h3>
            <p className="text-sm text-muted-foreground">
              (11) 3000-0000
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardContent className="p-4 text-center space-y-2">
            <div className="p-3 bg-purple-100 rounded-full w-fit mx-auto">
              <Mail className="h-6 w-6 text-purple-600" />
            </div>
            <h3 className="font-semibold">E-mail</h3>
            <p className="text-sm text-muted-foreground">
              ajuda@clickeeconomize.com
            </p>
          </CardContent>
        </Card>
      </div>

      {/* FAQ */}
      <Card>
        <CardHeader>
          <CardTitle>Perguntas Frequentes</CardTitle>
          <div className="flex flex-wrap gap-2">
            {categorias.map((categoria) => (
              <Button
                key={categoria}
                variant={categoriaFiltro === categoria ? "default" : "outline"}
                size="sm"
                onClick={() => setCategoriaFiltro(categoria)}
              >
                {categoria}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {faqFiltrado.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                Nenhuma pergunta encontrada para "{pesquisa}"
              </p>
            </div>
          ) : (
            <Accordion type="single" collapsible>
              {faqFiltrado.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger className="text-left">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {item.categoria}
                      </Badge>
                      <span>{item.pergunta}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground leading-relaxed">
                      {item.resposta}
                    </p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>

      {/* Contato Direto */}
      <Card>
        <CardHeader>
          <CardTitle>Não encontrou sua resposta?</CardTitle>
          <p className="text-muted-foreground">
            Envie sua dúvida diretamente para nossa equipe
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Descreva sua dúvida ou problema..."
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            rows={4}
          />
          <Button onClick={handleEnviarMensagem} className="w-full">
            <MessageCircle className="h-4 w-4 mr-2" />
            Enviar Mensagem
          </Button>
        </CardContent>
      </Card>

      {/* Tutoriais Rápidos */}
      <Card>
        <CardHeader>
          <CardTitle>Tutoriais Rápidos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
            <ShoppingBag className="h-5 w-5 text-primary" />
            <div>
              <p className="font-medium">Como fazer sua primeira compra</p>
              <p className="text-sm text-muted-foreground">Guia passo a passo</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
            <CreditCard className="h-5 w-5 text-primary" />
            <div>
              <p className="font-medium">Comparando preços efetivamente</p>
              <p className="text-sm text-muted-foreground">Dicas para economizar mais</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
            <MapPin className="h-5 w-5 text-primary" />
            <div>
              <p className="font-medium">Configurando sua localização</p>
              <p className="text-sm text-muted-foreground">Encontre supermercados próximos</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
            <Bell className="h-5 w-5 text-primary" />
            <div>
              <p className="font-medium">Configurando notificações</p>
              <p className="text-sm text-muted-foreground">Não perca ofertas especiais</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}