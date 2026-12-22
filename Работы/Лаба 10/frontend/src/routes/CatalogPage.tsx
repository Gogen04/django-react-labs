import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { productsQuery } from '../api/queries'
import Filters from '../components/Filters'
import Pagination from '../components/Pagination'
import ProductCard from '../components/ProductCard'
import ProductGridSkeleton from '../components/ProductGridSkeleton'
import { parseCatalogParams } from '../lib/catalogParams'

export default function CatalogPage() {
  const [searchParams] = useSearchParams()
  const query = parseCatalogParams(searchParams)
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery(
    productsQuery(query),
  )

  const suggestedParams = new URLSearchParams(searchParams)
  if (data?.suggestion) suggestedParams.set('q', data.suggestion)
  suggestedParams.delete('page')

  return (
    <>
      <Filters key={`${query.category ?? ''}:${query.q ?? ''}`} />
      {isPending ? (
        <ProductGridSkeleton />
      ) : isError ? (
        <div className="load-error" role="alert">
          <p>Не удалось загрузить каталог: {error.message}</p>
          <button type="button" onClick={() => void refetch()}>
            Повторить
          </button>
        </div>
      ) : data.results.length === 0 ? (
        <div>
          <p className="muted">Ничего не найдено. Измените условия поиска.</p>
          {data.suggestion && <p>Возможно, вы искали: <Link to={`/?${suggestedParams}`}>{data.suggestion}</Link></p>}
        </div>
      ) : (
        <>
          <p className="muted">Найдено: {data.count}</p>
          <div className={isPlaceholderData ? 'grid stale' : 'grid'}>
            {data.results.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination count={data.count} />
        </>
      )}
    </>
  )
}
