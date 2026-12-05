import { useEffect, useState } from 'react'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { CalendarDays, Clock3, Menu as MenuIcon, MapPin, Phone, Star, Users, UtensilsCrossed, Wifi, X } from 'lucide-react'

const api = async (path, options = {}) => {
  const response = await fetch(path, { headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, credentials: 'include', ...options })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'Произошла ошибка')
  return data
}

function Header({ user, onLogout }) {
  const [open, setOpen] = useState(false)
  const links = [['Главная', '/'], ['Меню', '/menu'], ['О кафе', '/about'], ['Галерея', '/gallery'], ['Бронирование', '/booking'], ['Отзывы', '/reviews'], ['Контакты', '/contacts']]
  return (
    <header className="header">
      <Link className="brand" to="/" aria-label="KRAFT главная"><span>K</span>RAFT</Link>
      <nav className={`nav ${open ? 'nav-open' : ''}`} aria-label="Основная навигация">
        {links.map(([label, path]) => <NavLink key={path} to={path} onClick={() => setOpen(false)}>{label}</NavLink>)}
      </nav>
      <div className="header-actions">
        {user ? <Link className="account-link" to="/profile">{user.name}</Link> : <Link className="login-link" to="/login">Войти</Link>}
        <Link className="button button-green header-book" to="/booking">Забронировать столик</Link>
      </div>
      <button className="burger" type="button" onClick={() => setOpen(!open)} aria-label="Открыть меню">{open ? <X /> : <MenuIcon />}</button>
    </header>
  )
}

function Home() {
  const [categories, setCategories] = useState([])
  useEffect(() => { api('/api/menu').then(setCategories).catch(() => setCategories([])) }, [])
  const dishes = categories.flatMap((category) => category.dishes.map((dish) => ({ ...dish, category: category.name }))).slice(0, 6)
  return (
    <>
      <section className="hero-section">
        <div className="hero-shade" />
        <div className="hero-content">
          <p className="eyebrow">Кафе в сердце города Кант</p>
          <h1><span>K</span>RAFT</h1>
          <p className="hero-lead">Современное кафе для встречи с друзьями, семейного ужина и спортивных вечеров.</p>
          <div className="hero-actions"><Link className="button button-green" to="/booking">Забронировать столик</Link><Link className="button button-outline" to="/menu">Посмотреть меню</Link></div>
        </div>
      </section>

      <section className="features section">
        <div className="feature"><UtensilsCrossed /><h3>До 50 гостей</h3><p>Комфортная вместимость для встреч и компаний</p></div>
        <div className="feature"><CalendarDays /><h3>Летняя веранда</h3><p>Свежий воздух и особая атмосфера</p></div>
        <div className="feature"><Wifi /><h3>Wi-Fi</h3><p>Бесплатный интернет для гостей</p></div>
        <div className="feature"><Clock3 /><h3>Спорт на экране</h3><p>Трансляции важных спортивных событий</p></div>
      </section>

      <section className="section popular">
        <div className="section-heading"><p className="eyebrow">Меню KRAFT</p><h2>Блюда и напитки</h2></div>
        {dishes.length ? <div className="dish-grid">{dishes.map((dish) => <article className="dish-card" key={dish.id}><div className="dish-photo">{dish.imageUrl ? <img src={dish.imageUrl} alt={dish.name} /> : <UtensilsCrossed />}</div><div><p className="dish-category">{dish.category}</p><h3>{dish.name}</h3><p>{dish.description}</p><strong>{Number(dish.price).toFixed(2)} сом</strong></div></article>)}</div> : <div className="empty-state">Меню скоро будет дополнено блюдами администрацией кафе.</div>}
      </section>

      <section className="split-section section">
        <div className="split-image image-veranda" role="img" aria-label="Летняя веранда" />
        <div className="split-copy"><p className="eyebrow">На свежем воздухе</p><h2>Летняя веранда</h2><p>Уютное пространство для неспешных встреч и вечерних посиделок.</p><Link className="text-link" to="/booking">Забронировать место →</Link></div>
      </section>

      <section className="sport-band"><div><p className="eyebrow">Болейте вместе с нами</p><h2>Спортивные трансляции</h2><p>Насыщенная атмосфера, удобные места и вкусная кухня во время главных матчей.</p></div><Link className="button button-outline" to="/booking">Занять столик</Link></section>

      <section className="contact-strip section"><div><MapPin /><p><strong>KRAFT</strong><br />Кыргызстан, Чуйская область, г. Кант, ул. Максима Горького, 1/2, 1 этаж</p></div><a href="tel:+996500983441"><Phone /><span>+996 500 983 441</span></a></section>
    </>
  )
}

function MenuPage() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => { api('/api/menu').then(setCategories).catch(() => setCategories([])).finally(() => setLoading(false)) }, [])
  return <main className="inner-page"><div className="page-heading"><p className="eyebrow">Кухня KRAFT</p><h1>Меню</h1></div>{loading ? <div className="empty-state">Загрузка меню…</div> : categories.every((category) => !category.dishes.length) ? <div className="empty-state">Администратор ещё не добавил блюда. Доступные позиции появятся здесь автоматически.</div> : categories.map((category) => category.dishes.length > 0 && <section className="menu-category" key={category.id}><h2>{category.name}</h2><div className="menu-list">{category.dishes.map((dish) => <article className="menu-item" key={dish.id}><div><h3>{dish.name}</h3><p>{dish.description}</p></div><strong>{Number(dish.price).toFixed(2)} сом</strong></article>)}</div></section>)}</main>
}

function BookingPage({ user }) {
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', guests: 2, date: '', time: '', comment: '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [fallback, setFallback] = useState('')
  const submit = async (event) => {
    event.preventDefault(); setError(''); setMessage(''); setFallback('')
    try { const result = await api('/api/bookings', { method: 'POST', body: JSON.stringify({ ...form, guests: Number(form.guests) }) }); setMessage('Ваша заявка отправлена! Ожидайте подтверждения администратора'); setFallback(result.whatsappFallback || '') } catch (requestError) { setError(requestError.message) }
  }
  const today = new Date().toISOString().slice(0, 10)
  return <main className="inner-page booking-page"><div className="booking-intro"><p className="eyebrow">Бронирование</p><h1>Забронируйте столик</h1><p>Заявка отправляется сотрудникам кафе и не подтверждается автоматически.</p></div><form className="booking-form" onSubmit={submit}>{[['name','Имя и фамилия','text'],['phone','Номер телефона','tel']].map(([key, label, type]) => <label key={key}>{label}<input required type={type} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></label>)}<label>Количество гостей<select value={form.guests} onChange={(event) => setForm({ ...form, guests: event.target.value })}>{[1,2,3,4,5,6,7,8,9,10].map((value) => <option key={value} value={value}>{value}</option>)}</select></label><label>Дата посещения<input required type="date" min={today} value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></label><label>Время посещения<input required type="time" value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} /></label><label className="full">Пожелания или комментарий<textarea rows="4" value={form.comment} onChange={(event) => setForm({ ...form, comment: event.target.value })} /></label>{error && <p className="form-error full">{error}</p>}{message && <p className="form-success full">{message}</p>}<button className="button button-green full" type="submit">Отправить заявку</button>{fallback && <a className="text-link full" href={fallback} target="_blank" rel="noreferrer">Продолжить общение в WhatsApp →</a>}</form></main>
}

function AuthPage({ mode, setUser }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [error, setError] = useState('')
  const submit = async (event) => {
    event.preventDefault(); setError('')
    try { const path = mode === 'login' ? '/api/auth/login' : '/api/auth/register'; const data = await api(path, { method: 'POST', body: JSON.stringify(form) }); setUser(data.user); navigate(data.user.role === 'STAFF' ? '/profile' : '/admin') } catch (requestError) { setError(requestError.message) }
  }
  return <main className="auth-page"><form className="auth-card" onSubmit={submit}><p className="eyebrow">Личный кабинет KRAFT</p><h1>{mode === 'login' ? 'Вход' : 'Регистрация'}</h1>{mode === 'register' && <label>Имя<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>}<label>Email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>{mode === 'register' && <label>Телефон<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>}<label>Пароль<input required type="password" minLength="8" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>{error && <p className="form-error">{error}</p>}<button className="button button-green" type="submit">{mode === 'login' ? 'Войти' : 'Создать аккаунт'}</button><p className="auth-switch">{mode === 'login' ? 'Нет аккаунта?' : 'Уже есть аккаунт?' } <Link to={mode === 'login' ? '/register' : '/login'}>{mode === 'login' ? 'Регистрация' : 'Войти'}</Link></p></form></main>
}

function AboutPage() {
  const services = [['Бронирование столиков','Выберите удобную дату и время через форму сайта'],['Летняя веранда','Комфортное пространство для встреч на свежем воздухе'],['Спортивные трансляции','Следите за матчами вместе с гостями кафе'],['Wi-Fi','Бесплатный интернет для посетителей'],['Оплата','Наличный расчёт или перевод с банковской карты']]
  return <main className="inner-page"><div className="page-heading"><p className="eyebrow">О кафе</p><h1>KRAFT в Канте</h1></div><section className="about-grid"><div><h2>Встречи, спорт и вкусная кухня</h2><p>KRAFT — кафе в городе Кант с атмосферой для семейных ужинов, встреч с друзьями и просмотра спорта.</p><p>Адрес: Кыргызстан, Чуйская область, город Кант, улица Максима Горького, 1/2, 1 этаж.</p></div><div className="about-image" /></section><section className="services-grid">{services.map(([title, text]) => <article key={title}><h3>{title}</h3><p>{text}</p></article>)}</section></main>
}

function GalleryPage() {
  const images = [
    ['Интерьер','https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=85'],
    ['Атмосфера','https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1200&q=85'],
    ['Барная зона','https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=1200&q=85'],
    ['Летняя веранда','https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1200&q=85'],
  ]
  return <main className="inner-page"><div className="page-heading"><p className="eyebrow">Атмосфера</p><h1>Галерея</h1></div><div className="gallery-grid">{images.map(([title, src]) => <figure key={title}><img src={src} alt={title} /><figcaption>{title}</figcaption></figure>)}</div></main>
}

function ReviewsPage({ user }) {
  const [reviews, setReviews] = useState([])
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const load = () => api('/api/reviews').then(setReviews).catch(() => setReviews([]))
  useEffect(load, [])
  const submit = async (event) => { event.preventEvent?.(); event.preventDefault(); setMessage(''); try { await api('/api/reviews', { method: 'POST', body: JSON.stringify({ rating, text }) }); setText(''); setMessage('Отзыв отправлен на модерацию') } catch (error) { setMessage(error.message) } }
  return <main className="inner-page"><div className="page-heading"><p className="eyebrow">Отзывы гостей</p><h1>Что говорят о KRAFT</h1></div><div className="review-layout"><div className="review-list">{reviews.length ? reviews.map((review) => <article className="review-card" key={review.id}><div>{[1,2,3,4,5].map((star) => <Star key={star} fill={star <= review.rating ? 'currentColor' : 'none'} />)}<strong>{review.user?.name || 'Гость'}</strong></div><p>{review.text}</p></article>) : <div className="empty-state">Опубликованных отзывов пока нет.</div>}</div>{user ? <form className="review-form" onSubmit={submit}><h2>Оставить отзыв</h2><label>Оценка<select value={rating} onChange={(event) => setRating(Number(event.target.value))}>{[5,4,3,2,1].map((value) => <option key={value} value={value}>{value} из 5</option>)}</select></label><label>Текст<textarea required rows="5" value={text} onChange={(event) => setText(event.target.value)} /></label><button className="button button-green" type="submit">Отправить отзыв</button>{message && <p>{message}</p>}</form> : <div className="review-login"><p>Чтобы оставить отзыв, войдите в профиль.</p><Link className="button button-outline" to="/login">Войти</Link></div>}</div></main>
}

function ProfilePage({ user, setUser }) {
  const [bookings, setBookings] = useState([])
  useEffect(() => { if (user) api('/api/bookings').then(setBookings).catch(() => setBookings([])) }, [user])
  const logout = async () => { await api('/api/auth/logout', { method: 'POST' }); setUser(null) }
  if (!user) return <Navigate to="/login" replace />
  return <main className="inner-page"><div className="page-heading"><p className="eyebrow">Профиль</p><h1>{user.name}</h1></div><div className="profile-layout"><aside><p><strong>Email:</strong> {user.email}</p>{user.phone && <p><strong>Телефон:</strong> {user.phone}</p>}<button className="button button-outline" onClick={logout}>Выйти</button></aside><section><h2>История бронирований</h2>{bookings.length ? bookings.filter((booking) => booking.userId === user.id).map((booking) => <article className="profile-booking" key={booking.id}><div><strong>{new Date(booking.date).toLocaleDateString('ru-RU')} в {booking.time}</strong><p>{booking.guests} гостей — {booking.status}</p></div></article>) : <div className="empty-state">Бронирований пока нет.</div>}</section></div></main>
}

function ContactsPage() {
  const address = 'Кыргызстан, Чуйская область, город Кант, улица Максима Горького, 1/2, 1 этаж'
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
  const routeUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`
  return <main className="inner-page"><div className="page-heading"><p className="eyebrow">Связаться</p><h1>Контакты</h1></div><div className="contacts-grid"><div><h2>KRAFT</h2><p><MapPin /> {address}</p><p><Phone /> <a href="tel:+996500983441">+996 500 983 441</a></p><p><Users /> До 50 человек</p><div className="contact-actions"><a className="button button-green" href={routeUrl} target="_blank" rel="noreferrer">Построить маршрут</a><a className="button button-outline" href={mapUrl} target="_blank" rel="noreferrer">Открыть Google Maps</a></div></div><iframe title="Карта KRAFT в городе Кант" src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div></main>
}

function AdminPage({ user }) {
  const [tab, setTab] = useState('bookings')
  const [bookings, setBookings] = useState([])
  const [stats, setStats] = useState(null)
  const [categories, setCategories] = useState([])
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [dishForm, setDishForm] = useState({ name: '', description: '', price: '', categoryId: '', available: true })
  const loadBookings = () => api(`/api/bookings?${new URLSearchParams({ ...(search && { search }), ...(status && { status }) })}`).then(setBookings).catch(() => setBookings([]))
  useEffect(() => { if (!user) return; api('/api/admin/stats').then(setStats).catch(() => setStats(null)); api('/api/menu').then(setCategories).catch(() => setCategories([])); if (user.role === 'OWNER') api('/api/admin/users').then(setUsers).catch(() => setUsers([])) }, [user])
  useEffect(loadBookings, [search, status])
  if (!user || !['OWNER','ADMIN','MANAGER','STAFF'].includes(user.role)) return <Navigate to="/login" replace />
  const changeStatus = async (id, nextStatus) => { await api(`/api/bookings/${id}`, { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) }); loadBookings() }
  const addDish = async (event) => { event.preventEvent?.(); event.preventDefault(); await api('/api/menu', { method: 'POST', body: JSON.stringify({ ...dishForm, price: Number(dishForm.price) }) }); setDishForm({ name: '', description: '', price: '', categoryId: '', available: true }); api('/api/menu').then(setCategories) }
  const removeDish = async (id) => { await api(`/api/menu/${id}`, { method: 'DELETE' }); api('/api/menu').then(setCategories) }
  return <main className="admin-page"><aside className="admin-sidebar"><Link className="admin-brand" to="/">KRAFT</Link><button className={tab === 'bookings' ? 'active' : ''} onClick={() => setTab('bookings')}>Бронирования</button><button className={tab === 'menu' ? 'active' : ''} onClick={() => setTab('menu')}>Меню</button>{user.role === 'OWNER' && <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>Сотрудники</button>}</aside><section className="admin-content">{tab === 'bookings' && <><h1>Бронирования</h1>{stats && <div className="stats-grid">{[['Всего',stats.total],['Ожидают',stats.pending],['Подтверждены',stats.confirmed],['Отклонены',stats.rejected],['За день',stats.today],['За неделю',stats.week],['За месяц',stats.month]].map(([label,value]) => <article key={label}><strong>{value}</strong><span>{label}</span></article>)}</div>}<div className="admin-filters"><input placeholder="Поиск по имени или телефону" value={search} onChange={(event) => setSearch(event.target.value)} /><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Все статусы</option>{['PENDING','CONFIRMED','REJECTED','CANCELLED','COMPLETED'].map((value) => <option key={value} value={value}>{value}</option>)}</select></div><div className="booking-table">{bookings.map((booking) => <article key={booking.id}><div><strong>{booking.name}</strong><p>{booking.phone} · {booking.guests} гостей</p><p>{new Date(booking.date).toLocaleDateString('ru-RU')} в {booking.time}</p></div><span className={`status status-${booking.status.toLowerCase()}`}>{booking.status}</span>{['OWNER','ADMIN','MANAGER'].includes(user.role) && <div className="row-actions"><button onClick={() => changeStatus(booking.id,'CONFIRMED')}>Подтвердить</button><button onClick={() => changeStatus(booking.id,'REJECTED')}>Отклонить</button><button onClick={() => changeStatus(booking.id,'CANCELLED')}>Отменить</button></div>}</article>)}</div></>} {tab === 'menu' && <><h1>Управление меню</h1>{['OWNER','ADMIN','MANAGER'].includes(user.role) && <form className="dish-form" onSubmit={addDish}><input required placeholder="Название" value={dishForm.name} onChange={(event) => setDishForm({...dishForm,name:event.target.value})} /><input required type="number" min="1" placeholder="Цена" value={dishForm.price} onChange={(event) => setDishForm({...dishForm,price:event.target.value})} /><select required value={dishForm.categoryId} onChange={(event) => setDishForm({...dishForm,categoryId:event.target.value})}><option value="">Категория</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><textarea placeholder="Описание" value={dishForm.description} onChange={(event) => setDishForm({...dishForm,description:event.target.value})} /><button className="button button-green" type="submit">Добавить блюдо</button></form>}<div className="admin-dishes">{categories.flatMap((category) => category.dishes.map((dish) => <article key={dish.id}><div><strong>{dish.name}</strong><p>{Number(dish.price).toFixed(2)} сом</p></div><button onClick={() => removeDish(dish.id)}>Удалить</button></article>))}</div></>} {tab === 'users' && <><h1>Сотрудники</h1><div className="admin-users">{users.map((staff) => <article key={staff.id}><div><strong>{staff.name}</strong><p>{staff.email}</p></div><select value={staff.role} onChange={async (event) => { await api(`/api/admin/users/${staff.id}`, { method: 'PATCH', body: JSON.stringify({ role: event.target.value }) }); setUsers(users.map((item) => item.id === staff.id ? { ...item, role: event.target.value } : item)) }}><option value="OWNER">OWNER</option><option value="ADMIN">ADMIN</option><option value="MANAGER">MANAGER</option><option value="STAFF">STAFF</option></select></article>)}</div></>}</section></main>
}

function AppShell() {
  const [user, setUser] = useState(null)
  useEffect(() => { api('/api/auth/me').then((data) => setUser(data.user)).catch(() => setUser(null)) }, [])
  return <><Header user={user} /><Routes><Route path="/" element={<Home />} /><Route path="/menu" element={<MenuPage />} /><Route path="/about" element={<AboutPage />} /><Route path="/gallery" element={<GalleryPage />} /><Route path="/booking" element={<BookingPage user={user} />} /><Route path="/reviews" element={<ReviewsPage user={user} />} /><Route path="/contacts" element={<ContactsPage />} /><Route path="/profile" element={<ProfilePage user={user} setUser={setUser} />} /><Route path="/login" element={<AuthPage mode="login" setUser={setUser} />} /><Route path="/register" element={<AuthPage mode="register" setUser={setUser} />} /><Route path="/admin" element={<AdminPage user={user} />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes><footer className="footer"><Link className="brand" to="/"><span>K</span>RAFT</Link><p>Кафе в городе Кант</p><a href="tel:+996500983441">+996 500 983 441</a></footer></>
}

export default function App() {
  return <BrowserRouter><AppShell /></BrowserRouter>
}
