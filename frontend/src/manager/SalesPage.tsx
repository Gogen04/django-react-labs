import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { api, toApiError } from '../api/client'
import { formatPrice } from '../lib/format'
import { useDocumentTitle } from '../lib/useDocumentTitle'

type SortKey = 'product_name' | 'units' | 'revenue'

export default function SalesPage() {
  useDocumentTitle('Отчёт продаж')
  const [params, setParams] = useSearchParams()
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({ key: 'revenue', descending: true })
  const start = params.get('start') || undefined
  const end = params.get('end') || undefined
  const period = { start, end }
  const report = useQuery({
    queryKey: ['manager-sales', period],
    queryFn: async ({ signal }) => {
      const result = await api.GET('/api/manager/sales/', { params: { query: period }, signal })
      if (!result.data) throw toApiError(result.response, result.error)
      return result.data
    },
  })
  const download = useMutation({
    mutationFn: async () => {
      const result = await api.GET('/api/manager/sales/export/', { params: { query: period }, parseAs: 'blob' })
      if (!result.data) throw toApiError(result.response, result.error)
      const url = URL.createObjectURL(result.data)
      const link = document.createElement('a')
      link.href = url
      link.download = 'sales.csv'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    },
  })
  const updateSort = (key: SortKey) => {
    setSort(current => ({ key, descending: current.key === key ? !current.descending : key !== 'product_name' }))
  }
  const rows = [...(report.data?.top_revenue ?? [])].sort((a, b) => {
    const order = sort.key === 'product_name' ? a.product_name.localeCompare(b.product_name, 'ru') : Number(a[sort.key]) - Number(b[sort.key])
    return sort.descending ? -order : order
  })
  const days = report.data?.daily ?? []
  const maxRevenue = Math.max(1, ...days.map(day => Number(day.revenue)))
  return (
    <>
      <h1>Отчёт продаж</h1>
      <form className="period" key={params.toString()} onSubmit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const next = new URLSearchParams()
        for (const key of ['start', 'end']) {
          const value = data.get(key)
          if (typeof value === 'string' && value) next.set(key, value)
        }
        setParams(next)
      }}>
        <label>Начало <input type="date" name="start" defaultValue={start} /></label>
        <label>Окончание <input type="date" name="end" defaultValue={end} /></label>
        <button type="submit">Показать</button>
        <button type="button" disabled={download.isPending} onClick={() => download.mutate()}>Скачать CSV</button>
      </form>
      {!start && !end && <p>Период по умолчанию — 30 дней.</p>}
      {report.isPending && <p>Загрузка отчёта…</p>}
      {report.error && <p role="alert">{report.error.message}</p>}
      {download.error && <p role="alert">{download.error.message}</p>}
      {report.data && (
        <>
          <p>Заказов {report.data.summary.orders} · Выручка {formatPrice(report.data.summary.revenue)} · Средний чек {formatPrice(report.data.summary.average)}</p>
          <h2>Выручка по дням</h2>
          {days.length ? (
            <ul className="report-bars">{days.map(day => (
              <li key={day.day}>
                <span>{new Date(day.day).toLocaleDateString('ru-RU')}</span>
                <meter aria-label="Доля максимальной дневной выручки" min={0} max={maxRevenue} value={Number(day.revenue)} />
                <span>{formatPrice(day.revenue)}</span>
              </li>
            ))}</ul>
          ) : <p>Продаж за период нет.</p>}
          <h2>Заказы по статусам</h2>
          <ul className="report-bars">{report.data.statuses.map(item => (
            <li key={item.status}><span>{item.status}</span><meter aria-label="Доля заказов по статусу" min={0} max={Math.max(1, report.data.summary.orders)} value={item.count} /><span>{item.count}</span></li>
          ))}</ul>
          <h2>Топ-10 игр по выручке</h2>
          <table className="table">
            <thead><tr>
              <th><button onClick={() => updateSort('product_name')}>Игра</button></th>
              <th><button onClick={() => updateSort('units')}>Количество</button></th>
              <th><button onClick={() => updateSort('revenue')}>Выручка</button></th>
            </tr></thead>
            <tbody>{rows.map((row, index) => <tr key={`${row.product_name}-${index}`}><td>{row.product_name}</td><td>{row.units}</td><td>{formatPrice(row.revenue)}</td></tr>)}</tbody>
          </table>
        </>
      )}
    </>
  )
}
