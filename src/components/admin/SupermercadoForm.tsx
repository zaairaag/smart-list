
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Supermercado } from "@/types";
import { Loader2, MapPin, ExternalLink } from "lucide-react";

interface SupermercadoFormProps {
  supermercado?: Supermercado | null;
  onSubmit: (data: Omit<Supermercado, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  onCancel: () => void;
}

export function SupermercadoForm({ supermercado, onSubmit, onCancel }: SupermercadoFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nome: supermercado?.nome || "",
    logo_url: supermercado?.logo_url || "",
    endereco: supermercado?.endereco || "",
    cidade: supermercado?.cidade || "",
    telefone: supermercado?.telefone || "",
    website: supermercado?.website || "",
    horario_abertura: supermercado?.horario_abertura || "",
    horario_fechamento: supermercado?.horario_fechamento || "",
    latitude: supermercado?.latitude || undefined,
    longitude: supermercado?.longitude || undefined,
    ativo: supermercado?.ativo ?? true
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showCoordinatesHelp, setShowCoordinatesHelp] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.nome.trim()) {
      newErrors.nome = "Nome é obrigatório";
    }

    if (formData.telefone && !/^[\d\s\-\(\)]+$/.test(formData.telefone)) {
      newErrors.telefone = "Formato de telefone inválido";
    }

    if (formData.horario_abertura && !/^\d{2}:\d{2}$/.test(formData.horario_abertura)) {
      newErrors.horario_abertura = "Formato: HH:MM (ex: 08:00)";
    }

    if (formData.horario_fechamento && !/^\d{2}:\d{2}$/.test(formData.horario_fechamento)) {
      newErrors.horario_fechamento = "Formato: HH:MM (ex: 22:00)";
    }

    // Validar coordenadas se fornecidas
    if (formData.latitude !== undefined && formData.latitude !== null) {
      const lat = Number(formData.latitude);
      if (isNaN(lat) || lat < -90 || lat > 90) {
        newErrors.latitude = "Latitude deve estar entre -90 e 90";
      }
    }

    if (formData.longitude !== undefined && formData.longitude !== null) {
      const lng = Number(formData.longitude);
      if (isNaN(lng) || lng < -180 || lng > 180) {
        newErrors.longitude = "Longitude deve estar entre -180 e 180";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;

    try {
      setLoading(true);
      await onSubmit(formData);
    } catch (error) {
      // Error handling is done in parent component
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: string | boolean | number | undefined) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const handleCoordinateChange = (field: 'latitude' | 'longitude', value: string) => {
    const numValue = value === '' ? undefined : Number(value);
    handleChange(field, numValue);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Nome */}
      <div className="space-y-2">
        <Label htmlFor="nome">Nome do Supermercado *</Label>
        <Input
          id="nome"
          value={formData.nome}
          onChange={(e) => handleChange("nome", e.target.value)}
          placeholder="Ex: Continente, Pingo Doce..."
          className={errors.nome ? "border-destructive" : ""}
        />
        {errors.nome && (
          <p className="text-sm text-destructive">{errors.nome}</p>
        )}
      </div>

      {/* Logo URL */}
      <div className="space-y-2">
        <Label htmlFor="logo_url">Logo (URL)</Label>
        <Input
          id="logo_url"
          value={formData.logo_url}
          onChange={(e) => handleChange("logo_url", e.target.value)}
          placeholder="https://exemplo.com/logo.png"
        />
        <p className="text-xs text-muted-foreground">
          URL da logo do supermercado
        </p>
      </div>

      {/* Endereço */}
      <div className="space-y-2">
        <Label htmlFor="endereco">Endereço</Label>
        <Textarea
          id="endereco"
          value={formData.endereco}
          onChange={(e) => handleChange("endereco", e.target.value)}
          placeholder="Rua, número..."
          rows={3}
        />
      </div>

      {/* Cidade */}
      <div className="space-y-2">
        <Label htmlFor="cidade">Cidade</Label>
        <Input
          id="cidade"
          value={formData.cidade}
          onChange={(e) => handleChange("cidade", e.target.value)}
          placeholder="Nome da cidade"
        />
      </div>

      {/* Coordenadas */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Coordenadas (para rota otimizada)
          </Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowCoordinatesHelp(!showCoordinatesHelp)}
            className="text-xs"
          >
            <ExternalLink className="h-3 w-3 mr-1" />
            Como obter?
          </Button>
        </div>

        {showCoordinatesHelp && (
          <div className="bg-muted/50 p-3 rounded-md text-sm space-y-2">
            <p className="font-medium">Como obter coordenadas do Google Maps:</p>
            <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
              <li>Abra o Google Maps no navegador</li>
              <li>Encontre o supermercado no mapa</li>
              <li>Clique com o botão direito no local exato</li>
              <li>Copie as coordenadas que aparecem no topo</li>
            </ol>
            <p className="text-xs text-muted-foreground">
              Exemplo: -23.550520, -46.633308
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="latitude">Latitude</Label>
            <Input
              id="latitude"
              type="number"
              step="any"
              value={formData.latitude || ''}
              onChange={(e) => handleCoordinateChange("latitude", e.target.value)}
              placeholder="-23.550520"
              className={errors.latitude ? "border-destructive" : ""}
            />
            {errors.latitude && (
              <p className="text-sm text-destructive">{errors.latitude}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="longitude">Longitude</Label>
            <Input
              id="longitude"
              type="number"
              step="any"
              value={formData.longitude || ''}
              onChange={(e) => handleCoordinateChange("longitude", e.target.value)}
              placeholder="-46.633308"
              className={errors.longitude ? "border-destructive" : ""}
            />
            {errors.longitude && (
              <p className="text-sm text-destructive">{errors.longitude}</p>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Coordenadas são necessárias para gerar rotas otimizadas para os clientes
        </p>
      </div>

      {/* Telefone */}
      <div className="space-y-2">
        <Label htmlFor="telefone">Telefone</Label>
        <Input
          id="telefone"
          value={formData.telefone}
          onChange={(e) => handleChange("telefone", e.target.value)}
          placeholder="(11) 1234-5678"
          className={errors.telefone ? "border-destructive" : ""}
        />
        {errors.telefone && (
          <p className="text-sm text-destructive">{errors.telefone}</p>
        )}
      </div>

      {/* Website */}
      <div className="space-y-2">
        <Label htmlFor="website">Website</Label>
        <Input
          id="website"
          value={formData.website}
          onChange={(e) => handleChange("website", e.target.value)}
          placeholder="https://www.exemplo.com"
        />
      </div>

      {/* Horários */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="horario_abertura">Horário Abertura</Label>
          <Input
            id="horario_abertura"
            value={formData.horario_abertura}
            onChange={(e) => handleChange("horario_abertura", e.target.value)}
            placeholder="08:00"
            className={errors.horario_abertura ? "border-destructive" : ""}
          />
          {errors.horario_abertura && (
            <p className="text-sm text-destructive">{errors.horario_abertura}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="horario_fechamento">Horário Fechamento</Label>
          <Input
            id="horario_fechamento"
            value={formData.horario_fechamento}
            onChange={(e) => handleChange("horario_fechamento", e.target.value)}
            placeholder="22:00"
            className={errors.horario_fechamento ? "border-destructive" : ""}
          />
          {errors.horario_fechamento && (
            <p className="text-sm text-destructive">{errors.horario_fechamento}</p>
          )}
        </div>
      </div>

      {/* Status Ativo */}
      <div className="flex items-center space-x-2">
        <Switch
          id="ativo"
          checked={formData.ativo}
          onCheckedChange={(checked) => handleChange("ativo", checked)}
        />
        <Label htmlFor="ativo">Supermercado ativo</Label>
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-3 pt-6">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={loading}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {supermercado ? "Atualizar" : "Criar"} Supermercado
        </Button>
      </div>
    </form>
  );
}
