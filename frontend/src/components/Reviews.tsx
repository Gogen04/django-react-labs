import { lazy, Suspense } from 'react'
import { meQuery } from '../auth/session'
import { useQuery } from '@tanstack/react-query'
import { reviewsQuery } from '../api/queries'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long' })

const ReviewForm = lazy(() => import('./ReviewForm'))

export default function Reviews({ slug }: { slug: string }) {
  const { data, isPending, isError } = useQuery(reviewsQuery(slug))

  const { data: user } = useQuery(meQuery())

  if (isPending) return <p className="muted">Отзывы загружаются…</p>
  if (isError) return <p className="error">Не удалось загрузить отзывы</p>


  return (
    <>
    {data.length === 0 && <p className="muted">Отзывов пока нет.</p>}
    <ul className="reviews">
      {data.map((review) => (
        <li key={review.id}>
          <b>{'★'.repeat(review.rating)}</b> {review.author},{' '}
          {dateFormat.format(new Date(review.created_at))}
          <p>{review.text}</p>
        </li>
      ))}
    </ul>
    {user && <Suspense fallback={<p>Загрузка формы отзыва…</p>}><ReviewForm slug={slug} /></Suspense>}
    </>
  )
}
