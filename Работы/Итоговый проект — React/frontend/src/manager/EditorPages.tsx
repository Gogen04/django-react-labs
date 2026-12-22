import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { api, ApiError, toApiError } from '../api/client'
import { categoriesQuery } from '../api/queries'
import type { components } from '../api/schema'
import { formatPrice } from '../lib/format'
import { applyServerErrors } from '../lib/serverErrors'
import { usePreview } from '../lib/usePreview'

type Product = components['schemas']['ManagedProduct']
type ProductRequest = components['schemas']['ManagedProductRequest']
type Fields = Omit<ProductRequest, 'image'> & { photo?: FileList }

export function ManagedCatalog() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['manager-products', page],
    queryFn: async ({ signal }) => {
      const result = await api.GET('/api/manager/products/', { signal, params: { query: { page } } })
      if (!result.data) throw toApiError(result.response, result.error)
      return result.data
    },
  })
  return (
    <>
      <h1>Каталог игр</h1>
      <Link to="/manager/products/new">Добавить игру</Link>
      {isPending && <p>Загрузка каталога…</p>}
      {error && <p role="alert">{error.message} <button onClick={() => void refetch()}>Повторить</button></p>}
      {data && (
        <>
          <ul className="managed-products">
            {data.results.map(item => (
              <li key={item.id}>
                <Link to={`/manager/products/${item.id}/edit`}>{item.name}</Link>
                <span>{formatPrice(item.price)} · {item.stock} шт.</span>
              </li>
            ))}
          </ul>
          {data.previous && <button onClick={() => setParams({ page: String(page - 1) })}>Назад</button>}
          {data.next && <button onClick={() => setParams({ page: String(page + 1) })}>Дальше</button>}
        </>
      )}
    </>
  )
}

const fieldNames = ['category', 'name', 'sku', 'slug', 'price', 'description', 'stock', 'is_active', 'pickup_only', 'photo'] as const

function ProductEditor({ product }: { product?: Product }) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const categories = useQuery(categoriesQuery()).data ?? []
  const { register, control, handleSubmit, setError, formState: { errors } } = useForm<Fields>({
    defaultValues: product ? {
      category: product.category, name: product.name, sku: product.sku,
      slug: product.slug, price: product.price, description: product.description,
      stock: product.stock, is_active: product.is_active, pickup_only: product.pickup_only,
    } : { stock: 0, is_active: true, pickup_only: false, description: '' },
  })
  const photo = useWatch({ control, name: 'photo' })?.[0]
  const preview = usePreview(photo)
  const save = useMutation({
    mutationFn: async ({ photo, ...body }: Fields) => {
      const file = photo?.[0]
      const bodySerializer = () => {
        const data = new FormData()
        for (const [key, value] of Object.entries(body)) {
          if (value !== undefined) data.append(key, String(value))
        }
        if (file) data.append('image', file)
        return data
      }
      const result = product
        ? await api.PATCH('/api/manager/products/{id}/', { params: { path: { id: product.id } }, body, bodySerializer })
        : await api.POST('/api/manager/products/', { body, bodySerializer })
      if (!result.data) throw toApiError(result.response, result.error)
      return result.data
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['manager-products'] }),
        client.invalidateQueries({ queryKey: ['products'] }),
      ])
      navigate('/manager/products')
    },
  })
  const submit = handleSubmit(async values => {
    try {
      await save.mutateAsync(values)
    } catch (error) {
      applyServerErrors(error, setError, fieldNames)
      if (error instanceof ApiError && error.fields.image?.length) {
        setError('photo', { message: error.fields.image.join(' ') })
      }
    }
  })
  return (
    <form className="form" onSubmit={submit}>
      <h1>{product ? 'Редактировать игру' : 'Добавить игру'}</h1>
      <label>Категория
        <select required {...register('category', { valueAsNumber: true })}>
          <option value="">Выберите категорию</option>
          {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        {errors.category && <small role="alert">{errors.category.message}</small>}
      </label>
      <label>Название<input required maxLength={200} {...register('name')} />{errors.name && <small role="alert">{errors.name.message}</small>}</label>
      <label>Артикул<input required maxLength={32} {...register('sku')} />{errors.sku && <small role="alert">{errors.sku.message}</small>}</label>
      <label>Адрес (slug)<input required pattern="[a-zA-Z0-9_-]+" {...register('slug')} />{errors.slug && <small role="alert">{errors.slug.message}</small>}</label>
      <label>Цена<input required type="number" step="0.01" min="0.01" {...register('price')} />{errors.price && <small role="alert">{errors.price.message}</small>}</label>
      <label>Остаток<input required type="number" min="0" step="1" {...register('stock', { valueAsNumber: true })} />{errors.stock && <small role="alert">{errors.stock.message}</small>}</label>
      <label>Описание<textarea {...register('description')} /></label>
      <label className="inline"><input type="checkbox" {...register('is_active')} /> В каталоге</label>
      <label className="inline"><input type="checkbox" {...register('pickup_only')} /> Только самовывоз</label>
      <label>Фото<input type="file" accept="image/*" {...register('photo')} />{errors.photo && <small role="alert">{errors.photo.message}</small>}</label>
      {(preview || product?.image) && <img className="preview" alt="Предпросмотр товара" src={preview || product?.image || undefined} />}
      {errors.root && <p role="alert">{errors.root.message}</p>}
      <button disabled={save.isPending} type="submit">Сохранить</button>
    </form>
  )
}

export default function EditProductPage() {
  const { id } = useParams()
  const productId = Number(id)
  const result = useQuery({
    enabled: Boolean(id),
    queryKey: ['manager-products', 'detail', productId],
    queryFn: async ({ signal }) => {
      const result = await api.GET('/api/manager/products/{id}/', { params: { path: { id: productId } }, signal })
      if (!result.data) throw toApiError(result.response, result.error)
      return result.data
    },
  })
  if (!id) return <ProductEditor />
  if (result.error) return <p role="alert">{result.error.message}</p>
  if (!result.data) return <p>Загрузка игры…</p>
  return <ProductEditor key={result.data.id} product={result.data} />
}
