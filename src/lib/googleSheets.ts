import { toDate, toNumber, toBool } from './parseUtils';
import type { VendaRow, ParcelaRow, AtividadeRow } from './types';

export async function fetchSheetData<T>(url: string): Promise<T[]> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Falha ao buscar planilha: ${res.status}`);
  }
  const json = await res.json();
  if (!Array.isArray(json)) {
    throw new Error('Resposta inválida: esperado array');
  }
  return json as T[];
}

function getStr(r: Record<string, unknown>, key: string): string {
  const v = r[key];
  return v != null && v !== '' ? String(v) : '';
}

export function parseVendasFromJson(raw: unknown[]): VendaRow[] {
  const rows = raw.filter((r): r is Record<string, unknown> => r != null && typeof r === 'object');
  return rows
    .filter(r => {
      const vendedor = getStr(r, 'vendedor');
      const dataVenda = r.data_venda;
      return vendedor.trim() !== '' && (dataVenda != null && dataVenda !== '');
    })
    .map(r => {
      let pct = toNumber(r.percentual_comissao) ?? 0;
      if (pct > 1) pct = pct / 100;
      const valorVgv = toNumber(r.valor_vgv) ?? 0;
      return {
        data_venda: toDate(r.data_venda) ?? new Date(),
        vendedor: getStr(r, 'vendedor'),
        closer: getStr(r, 'closer'),
        cliente_telefone: getStr(r, 'cliente_telefone'),
        representacao: getStr(r, 'representacao'),
        valor_vgv: valorVgv,
        percentual_comissao: pct,
        comissao_prevista: toNumber(r.comissao_prevista) ?? valorVgv * pct,
        etapa: getStr(r, 'etapa'),
        pac: r.pac ? String(r.pac) : undefined,
      };
    });
}

export function parseParcelasFromJson(raw: unknown[]): ParcelaRow[] {
  const rows = raw.filter((r): r is Record<string, unknown> => r != null && typeof r === 'object');
  return rows
    .filter(r => getStr(r, 'vendedor').trim() !== '')
    .map(r => ({
      data_repasse: toDate(r.data_repasse) ?? new Date(),
      vendedor: getStr(r, 'vendedor'),
      cliente_telefone: getStr(r, 'cliente_telefone'),
      representacao: getStr(r, 'representacao'),
      numero_parcela: toNumber(r.numero_parcela) ?? 0,
      comissao_recebida: toNumber(r.comissao_recebida) ?? 0,
      pago: toBool(r.pago),
    }));
}

export function parseAtividadeFromJson(raw: unknown[]): AtividadeRow[] {
  const rows = raw.filter((r): r is Record<string, unknown> => r != null && typeof r === 'object');
  return rows
    .filter(r => getStr(r, 'vendedor').trim() !== '')
    .map(r => ({
      periodo_inicio: toDate(r.periodo_inicio) ?? new Date(),
      periodo_fim: toDate(r.periodo_fim) ?? new Date(),
      vendedor: getStr(r, 'vendedor'),
      anuncios: toNumber(r.anuncios) ?? 0,
      ligacoes: toNumber(r.ligacoes) ?? 0,
      agendamentos: toNumber(r.agendamentos) ?? 0,
      visitas: toNumber(r.visitas) ?? 0,
    }));
}
