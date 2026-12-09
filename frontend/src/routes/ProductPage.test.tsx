import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, test } from 'vitest'
import { queryClient } from '../queryClient'
import { routes } from '../router'
import { server } from '../test/server'

test('загрузчик карточки показывает страницу «Не найдено» при HTTP 404', async () => {
  server.use(http.get('/api/catalog/products/missing/', () => HttpResponse.json({ detail: 'Нет товара' }, { status: 404 })))
  const router = createMemoryRouter(routes, { initialEntries: ['/products/missing'] })
  render(<QueryClientProvider client={queryClient}><RouterProvider router={router} /></QueryClientProvider>)
  expect(await screen.findByRole('heading', { name: 'Не найдено' })).toBeVisible()
})
