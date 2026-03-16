import React, { useState, useMemo } from 'react';
import AppHeader from '@/components/AppHeader';
import FileUpload from '@/components/FileUpload';
import DataPreview from '@/components/DataPreview';
import KPICard from '@/components/KPICard';
import DashboardFilters from '@/components/DashboardFilters';
import { parseVendas, formatCurrency, formatDate } from '@/lib/parseUtils';
import { parseVendasFromJson } from '@/lib/googleSheets';
import { useGoogleSheetData } from '@/hooks/useGoogleSheetData';
import type { VendaRow, ValidationError } from '@/lib/types';
import { DollarSign, ShoppingCart, TrendingUp, Target, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#03c355', '#0c6c34', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899'];

const SHEET_VENDAS_URL = import.meta.env.VITE_SHEET_VENDAS_URL as string | undefined;

const VendasPage: React.FC = () => {
  const sheetData = useGoogleSheetData(SHEET_VENDAS_URL ?? null, parseVendasFromJson);
  const [fileOverride, setFileOverride] = useState<VendaRow[] | null>(null);
  const [preview, setPreview] = useState<Record<string, unknown>[]>([]);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [fileLoading, setFileLoading] = useState(false);

  const data = fileOverride ?? sheetData.data;
  const hasSheetUrl = !!SHEET_VENDAS_URL;
  const uploaded = fileOverride !== null || (hasSheetUrl && sheetData.data.length > 0);

  const [showFileUpload, setShowFileUpload] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const handleFile = async (file: File) => {
    setFileLoading(true);
    setErrors([]);
    try {
      const result = await parseVendas(file);
      if (result.errors.length > 0) {
        setErrors(result.errors);
        setPreview(result.preview);
        setFileOverride(null);
      } else {
        setPreview(result.preview);
        setFileOverride(result.data);
      }
    } catch {
      setErrors([{ type: 'invalid_data', message: 'Erro ao processar o arquivo. Verifique o formato.' }]);
    }
    setFileLoading(false);
  };

  const handleRefetch = async () => {
    setFileOverride(null);
    await sheetData.refetch();
  };

  const filteredData = useMemo(() => {
    let d = data;
    if (filters.vendedor && filters.vendedor !== 'all') d = d.filter(r => r.vendedor === filters.vendedor);
    if (filters.representacao && filters.representacao !== 'all') d = d.filter(r => r.representacao === filters.representacao);
    if (filters.etapa && filters.etapa !== 'all') d = d.filter(r => r.etapa === filters.etapa);
    if (dateFrom) d = d.filter(r => r.data_venda >= new Date(dateFrom));
    if (dateTo) d = d.filter(r => r.data_venda <= new Date(dateTo + 'T23:59:59'));
    if (search) {
      const s = search.toLowerCase();
      d = d.filter(r => r.vendedor.toLowerCase().includes(s) || r.cliente_telefone.includes(s) || r.representacao.toLowerCase().includes(s));
    }
    return d;
  }, [data, filters, dateFrom, dateTo, search]);

  const vendedores = useMemo(() => [...new Set(data.map(r => r.vendedor))].sort(), [data]);
  const representacoes = useMemo(() => [...new Set(data.map(r => r.representacao))].sort(), [data]);
  const etapas = useMemo(() => [...new Set(data.map(r => r.etapa))].sort(), [data]);

  const kpis = useMemo(() => {
    const vgv = filteredData.reduce((a, r) => a + r.valor_vgv, 0);
    const comissao = filteredData.reduce((a, r) => a + r.comissao_prevista, 0);
    const count = filteredData.length;
    const ticket = count > 0 ? vgv / count : 0;
    return { vgv, comissao, count, ticket };
  }, [filteredData]);

  const chartVGVVendedor = useMemo(() => {
    const map = new Map<string, number>();
    filteredData.forEach(r => map.set(r.vendedor, (map.get(r.vendedor) || 0) + r.valor_vgv));
    return Array.from(map, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [filteredData]);

  const chartComissaoVendedor = useMemo(() => {
    const map = new Map<string, number>();
    filteredData.forEach(r => map.set(r.vendedor, (map.get(r.vendedor) || 0) + r.comissao_prevista));
    return Array.from(map, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [filteredData]);

  const chartVGVRep = useMemo(() => {
    const map = new Map<string, number>();
    filteredData.forEach(r => map.set(r.representacao, (map.get(r.representacao) || 0) + r.valor_vgv));
    return Array.from(map, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [filteredData]);

  const chartEtapa = useMemo(() => {
    const map = new Map<string, number>();
    filteredData.forEach(r => map.set(r.etapa, (map.get(r.etapa) || 0) + 1));
    return Array.from(map, ([name, value]) => ({ name, value }));
  }, [filteredData]);

  const expected = ['data_venda', 'vendedor', 'closer', 'cliente_telefone', 'representacao', 'valor_vgv', 'percentual_comissao', 'comissao_prevista', 'etapa'];

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="container py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-2xl font-display font-bold">Vendas</h1>
          {uploaded && hasSheetUrl && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              {fileOverride ? (
                <Button variant="outline" size="sm" onClick={() => { setFileOverride(null); setErrors([]); }}>
                  Voltar ao Google Sheets
                </Button>
              ) : (
                <>
                  {sheetData.lastUpdated && (
                    <span>Atualizado às {sheetData.lastUpdated.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                  )}
                  <Button variant="outline" size="sm" onClick={handleRefetch} disabled={sheetData.loading}>
                    <RefreshCw className={`h-4 w-4 mr-1 ${sheetData.loading ? 'animate-spin' : ''}`} />
                    Atualizar
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setShowFileUpload(v => !v)}>
                    Carregar planilha local
                  </Button>
                </>
              )}
            </div>
          )}
        </div>

        {uploaded && showFileUpload && (
          <FileUpload
            label="Planilha de Vendas (local)"
            expectedColumns={expected}
            onFileSelected={(file) => { handleFile(file); setShowFileUpload(false); }}
            isLoading={fileLoading}
            error={errors.length > 0 ? errors.map(e => e.message).join('; ') : null}
            success={!!fileOverride}
          />
        )}

        {!hasSheetUrl && !uploaded && (
          <>
            <FileUpload
              label="Planilha de Vendas"
              expectedColumns={expected}
              onFileSelected={handleFile}
              isLoading={fileLoading}
              error={errors.length > 0 ? errors.map(e => e.message).join('; ') : null}
              success={!!fileOverride}
            />
            {preview.length > 0 && <DataPreview data={preview} />}
          </>
        )}

        {hasSheetUrl && !uploaded && sheetData.loading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-2 border-primary border-t-transparent" />
          </div>
        )}

        {hasSheetUrl && !uploaded && sheetData.error && (
          <div className="space-y-4">
            <div className="rounded-md bg-destructive/10 p-4 text-sm text-destructive">{sheetData.error}</div>
            <FileUpload
              label="Carregar planilha local"
              expectedColumns={expected}
              onFileSelected={handleFile}
              isLoading={fileLoading}
              error={errors.length > 0 ? errors.map(e => e.message).join('; ') : null}
              success={!!fileOverride}
            />
          </div>
        )}

        {hasSheetUrl && !uploaded && !sheetData.loading && !sheetData.error && sheetData.data.length === 0 && (
          <FileUpload
            label="Carregar planilha local"
            expectedColumns={expected}
            onFileSelected={handleFile}
            isLoading={fileLoading}
            error={errors.length > 0 ? errors.map(e => e.message).join('; ') : null}
            success={!!fileOverride}
          />
        )}


        {uploaded && (
          <div className="space-y-6 animate-fade-in">
            <DashboardFilters
              filters={[
                { key: 'vendedor', label: 'Vendedor', options: vendedores },
                { key: 'representacao', label: 'Representação', options: representacoes },
                { key: 'etapa', label: 'Etapa', options: etapas },
              ]}
              values={filters}
              onChange={(k, v) => setFilters(prev => ({ ...prev, [k]: v }))}
              dateFrom={dateFrom}
              dateTo={dateTo}
              onDateFromChange={setDateFrom}
              onDateToChange={setDateTo}
              onClear={() => { setFilters({}); setDateFrom(''); setDateTo(''); setSearch(''); }}
              searchValue={search}
              onSearchChange={setSearch}
            />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <KPICard title="VGV Total" value={formatCurrency(kpis.vgv)} icon={DollarSign} />
              <KPICard title="Comissão Prevista" value={formatCurrency(kpis.comissao)} icon={TrendingUp} />
              <KPICard title="Qtd de Vendas" value={String(kpis.count)} icon={ShoppingCart} />
              <KPICard title="Ticket Médio" value={formatCurrency(kpis.ticket)} icon={Target} />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">VGV por Vendedor</CardTitle></CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartVGVVendedor} layout="vertical" margin={{ left: 80 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} fontSize={11} />
                      <YAxis type="category" dataKey="name" fontSize={11} width={75} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Bar dataKey="value" fill="#03c355" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Comissão por Vendedor</CardTitle></CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartComissaoVendedor} layout="vertical" margin={{ left: 80 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} fontSize={11} />
                      <YAxis type="category" dataKey="name" fontSize={11} width={75} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Bar dataKey="value" fill="#0c6c34" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">VGV por Representação</CardTitle></CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartVGVRep} layout="vertical" margin={{ left: 100 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} fontSize={11} />
                      <YAxis type="category" dataKey="name" fontSize={11} width={95} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Bar dataKey="value" fill="#03c355" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Distribuição por Etapa</CardTitle></CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={chartEtapa} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`} fontSize={11}>
                        {chartEtapa.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Detalhamento</CardTitle></CardHeader>
              <CardContent className="overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Data</TableHead>
                      <TableHead className="text-xs">Vendedor</TableHead>
                      <TableHead className="text-xs">Closer</TableHead>
                      <TableHead className="text-xs">Telefone</TableHead>
                      <TableHead className="text-xs">Representação</TableHead>
                      <TableHead className="text-xs text-right">VGV</TableHead>
                      <TableHead className="text-xs text-right">% Com.</TableHead>
                      <TableHead className="text-xs text-right">Comissão Prev.</TableHead>
                      <TableHead className="text-xs">Etapa</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredData.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-xs">{formatDate(r.data_venda)}</TableCell>
                        <TableCell className="text-xs">{r.vendedor}</TableCell>
                        <TableCell className="text-xs">{r.closer}</TableCell>
                        <TableCell className="text-xs">{r.cliente_telefone}</TableCell>
                        <TableCell className="text-xs">{r.representacao}</TableCell>
                        <TableCell className="text-xs text-right">{formatCurrency(r.valor_vgv)}</TableCell>
                        <TableCell className="text-xs text-right">{(r.percentual_comissao * 100).toFixed(1)}%</TableCell>
                        <TableCell className="text-xs text-right">{formatCurrency(r.comissao_prevista)}</TableCell>
                        <TableCell className="text-xs">
                          <span className="px-2 py-0.5 rounded-full text-xs bg-secondary text-secondary-foreground">{r.etapa}</span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default VendasPage;
