
import { useEffect } from "react";
import { OfertaFormDinamico } from "./OfertaFormDinamico";
import { OfertaCompleta } from "@/services/ofertaService";

interface OfertaFormProps {
  oferta?: OfertaCompleta | null;
  onSave: () => void;
  onCancel: () => void;
}

export function OfertaForm({ oferta, onSave, onCancel }: OfertaFormProps) {
  // Use the dynamic form with similarity features
  return (
    <OfertaFormDinamico
      oferta={oferta}
      onSave={onSave}
      onCancel={onCancel}
    />
  );
}
