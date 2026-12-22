import { NavLink, Outlet } from 'react-router'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export default function ManagerLayout() {
  useDocumentTitle('Панель сотрудника')
  return (
    <section>
      <nav className="manager-nav" aria-label="Рабочее место сотрудника">
        <NavLink to="/manager/orders">Заказы</NavLink>
        <NavLink to="/manager/products">Каталог</NavLink>
        <NavLink to="/manager/sales">Отчёты</NavLink>
      </nav>
      <Outlet />
    </section>
  )
}
