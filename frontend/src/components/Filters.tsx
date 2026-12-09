import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { orderingOptions } from '../lib/catalogParams'

const SEARCH_DELAY = 300

export default function Filters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const searchTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(searchTimer.current), [])

  const pending = useRef<Record<string, string>>({})

  function update(name: string, value: string, delay = false) {
    pending.current[name] = value
    window.clearTimeout(searchTimer.current)
    const apply = () => {
      const changes = pending.current
      pending.current = {}
      setSearchParams(prev => {
        const next = new URLSearchParams(prev)
        Object.entries(changes).forEach(([key, text]) => {
          if (text) next.set(key, text)
          else next.delete(key)
        })
        next.delete('page')
        return next
      }, { replace: delay })
    }
    if (delay) searchTimer.current = window.setTimeout(apply, SEARCH_DELAY)
    else apply()
  }

  return (
    <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
      <label>
        Поиск
        <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); update('q', e.target.value.trim(), true) }} />
      </label>
      <label>
        Цена от
        <input
          type="number"
          min={0}
          defaultValue={searchParams.get('price_min') ?? ''}
          onChange={(e) => update('price_min', e.target.value, true)}
        />
      </label>
      <label>
        до
        <input
          type="number"
          min={0}
          defaultValue={searchParams.get('price_max') ?? ''}
          onChange={(e) => update('price_max', e.target.value, true)}
        />
      </label>
      <label className="inline">
        <input
          type="checkbox"
          checked={searchParams.get('in_stock') === 'true'}
          onChange={(e) => update('in_stock', e.target.checked ? 'true' : '')}
        />
        В наличии
      </label>
      <label className="inline">
        <input
          type="checkbox"
          checked={searchParams.get('on_sale') === 'true'}
          onChange={(e) => update('on_sale', e.target.checked ? 'true' : '')}
        />
        Со скидкой
      </label>
      <label>
        Сортировка
        <select
          value={searchParams.get('ordering') ?? ''}
          onChange={(e) => update('ordering', e.target.value)}
        >
          {orderingOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </form>
  )
}
