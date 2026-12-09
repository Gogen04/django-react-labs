import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { api, toApiError } from '../api/client'
import { z } from '../lib/zod'

const schema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().trim().min(1, 'Напишите отзыв.').max(3000),
})

export default function ReviewForm({ slug }: { slug: string }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { rating: '5', text: '' },
  })
  const client = useQueryClient()
  const send = useMutation({
    mutationFn: async (body: z.output<typeof schema>) => {
      const result = await api.POST('/api/catalog/products/{slug}/reviews/', { params: { path: { slug } }, body })
      if (!result.data) throw toApiError(result.response, result.error)
      return result.data
    },
    onSuccess: async () => {
      reset()
      await client.invalidateQueries({ queryKey: ['products'] })
    },
  })
  return (
    <form className="form" onSubmit={handleSubmit(values => send.mutate(values))}>
      <fieldset>
        <legend>Ваша оценка</legend>
        {[1, 2, 3, 4, 5].map(value => (
          <label key={value} className="inline">
            <input type="radio" value={value} aria-label={`Оценка ${value} из 5`} {...register('rating')} />
            <span aria-hidden="true">{value} ★</span>
          </label>
        ))}
      </fieldset>
      <label>Отзыв<textarea required maxLength={3000} {...register('text')} /></label>
      {errors.text && <p role="alert">{errors.text.message}</p>}
      {send.error && <p role="alert">{send.error.message}</p>}
      <button type="submit" disabled={send.isPending}>Отправить отзыв</button>
    </form>
  )
}
