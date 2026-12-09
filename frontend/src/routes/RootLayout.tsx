import { Link, NavLink, Outlet, useNavigate, useNavigation } from 'react-router'
import { logout } from '../auth/session'
import { useAuth } from '../auth/useAuth'
import { useCart } from '../cart/useCart'
import CategoryNav from '../components/CategoryNav'
import { formatPrice } from '../lib/format'

export default function RootLayout() {
  const navigation = useNavigation()
  const navigate = useNavigate()
  const me = useAuth()
  const cart = useCart()

  return (
    <>
      <header className="header">
        <Link to="/" className="brand">
          Настольная полка
        </Link>
        {navigation.state === 'loading' && <span className="progress">Загрузка…</span>}
        <nav className="nav" aria-label="Основное меню">
          <NavLink to="/cart">
            Корзина{cart.count > 0 && `: ${cart.count} шт. на ${formatPrice(cart.total)}`}
          </NavLink>
          {me ? (
            <>
              {me.is_manager && <NavLink to="/manager/orders">Заказы магазина</NavLink>}
              <NavLink to="/orders" end>
                Мои заказы
              </NavLink>
              <span>{me.username}</span>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  logout()
                  navigate('/')
                }}
              >
                Выйти
              </button>
            </>
          ) : (
            <NavLink to="/login" onMouseEnter={() => void import("../auth/LoginPage")}>Войти</NavLink>
          )}
        </nav>
      </header>
      <div className="layout">
        <aside>
          <CategoryNav />
        </aside>
        <main>
          <Outlet />
        </main>
      </div>
      <footer className="version">Версия {import.meta.env.VITE_APP_VERSION || "2.0.0"}</footer>
    </>
  )
}
