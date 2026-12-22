import AddToCartButton from '../components/AddToCartButton'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { categoriesQuery, productQuery } from '../api/queries'
import Reviews from '../components/Reviews'
import { formatPrice } from '../lib/format'

export default function ProductPage() {
  const { slug } = useParams() as { slug: string }
  const { data: product } = useSuspenseQuery(productQuery(slug))

  const categories = useQuery(categoriesQuery()).data ?? []
  const bySlug = new Map(categories.map(item => [item.slug, item]))
  const crumbs = [product.category]
  const seen = new Set([product.category.slug])
  let parent = product.category.parent
  while (parent && !seen.has(parent)) {
    const category = bySlug.get(parent)
    if (!category) break
    seen.add(parent)
    crumbs.unshift(category)
    parent = category.parent
  }

  return (
    <article className="details">
      <nav aria-label="Хлебные крошки">
        <Link to="/">Каталог</Link>
        {crumbs.map(category => <span key={category.slug}> / <Link to={`/?category=${category.slug}`}>{category.name}</Link></span>)}
      </nav>
      <h1>{product.name}</h1>
      {product.image && <img className="product-image" src={product.image} alt={product.name} />}
      <p className="muted">Артикул {product.sku}</p>
      <p className="price">
        {formatPrice(product.price)}
        {product.old_price && <s className="old-price">{formatPrice(product.old_price)}</s>}
      </p>
      <p className={product.in_stock ? 'muted' : 'error'}>
        {product.in_stock ? `В наличии: ${product.stock} шт.` : 'Нет в наличии'}
      </p>
      <p>{product.description}</p>
      <h2>Отзывы ({product.reviews_count})</h2>
      <AddToCartButton product={product} />
      <Reviews slug={slug} />
    </article>
  )
}
