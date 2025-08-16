import { useState, useEffect, useCallback } from 'react';
import { getServiceData } from '@/utils/serviceHelpers';
import { produtoService, Produto } from '@/services/produtoService';
import { OfertaCompleta } from '@/services/ofertaService';

interface FormData {
  nome_produto: string;
  categoria: string;
  unidade: string;
  marca: string;
  codigo_barras: string;
  supermercado_id: string;
  preco_original: number;
  preco_oferta: number;
  data_inicio: string;
  data_fim: string;
  destaque: boolean;
  ativo: boolean;
  quantidade_disponivel?: number;
}

interface ChangeDetection {
  temMudancas: boolean;
  mudancasProduto: Array<{ campo: string; valorOriginal: any; valorNovo: any }>;
  mudancasOferta: boolean;
  precisaConfirmacao: boolean;
}

export const useFormChanges = (oferta: OfertaCompleta | null | undefined, formData: FormData) => {
  const [changeDetection, setChangeDetection] = useState<ChangeDetection>({
    temMudancas: false,
    mudancasProduto: [],
    mudancasOferta: false,
    precisaConfirmacao: false
  });

  const [outrasOfertas, setOutrasOfertas] = useState<any[]>([]);

  const detectarMudancas = useCallback(async () => {
    if (!oferta || !oferta.produtos) {
      setChangeDetection({
        temMudancas: false,
        mudancasProduto: [],
        mudancasOferta: false,
        precisaConfirmacao: false
      });
      return;
    }

    // Detectar mudanças no produto
    const produtoModificado = {
      nome: formData.nome_produto,
      categoria: formData.categoria,
      unidade: formData.unidade,
      marca: formData.marca,
      codigo_barras: formData.codigo_barras
    };

    const mudancasProduto = produtoService.compararProduto(oferta.produtos, produtoModificado);

    // Detectar mudanças na oferta
    const mudancasOferta = 
      Number(formData.preco_original) !== Number(oferta.preco_original) ||
      Number(formData.preco_oferta) !== Number(oferta.preco_oferta) ||
      formData.supermercado_id !== oferta.supermercado_id ||
      formData.data_inicio !== oferta.data_inicio?.split('T')[0] ||
      formData.data_fim !== (oferta.data_fim?.split('T')[0] || '') ||
      formData.destaque !== Boolean(oferta.destaque) ||
      formData.ativo !== Boolean(oferta.ativo) ||
      formData.quantidade_disponivel !== oferta.quantidade_disponivel;

    const temMudancasProduto = mudancasProduto.length > 0;
    const precisaConfirmacao = temMudancasProduto;

    // Se há mudanças no produto, verificar impacto em outras ofertas
    if (temMudancasProduto) {
      try {
        const outrasResult = await produtoService.verificarImpactoMudancas(oferta.produto_id);
        const outras = getServiceData(outrasResult, []);
        setOutrasOfertas(outras.filter(o => o.id !== oferta.id));
      } catch (error) {
        console.error('Erro ao verificar impacto:', error);
      }
    }

    setChangeDetection({
      temMudancas: temMudancasProduto || mudancasOferta,
      mudancasProduto,
      mudancasOferta,
      precisaConfirmacao
    });
  }, [oferta, formData]);

  useEffect(() => {
    detectarMudancas();
  }, [detectarMudancas]);

  const getFieldLabel = (campo: string) => {
    const labels: Record<string, string> = {
      nome: 'Nome do produto',
      categoria: 'Categoria',
      unidade: 'Unidade',
      marca: 'Marca',
      codigo_barras: 'Código de barras'
    };
    return labels[campo] || campo;
  };

  return {
    ...changeDetection,
    outrasOfertas,
    getFieldLabel,
    detectarMudancas
  };
};