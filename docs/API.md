# KRAFT API

## Authentication
- `POST /api/auth/register` - create an account
- `POST /api/auth/login` - create HTTP-only session
- `POST /api/auth/logout` - end session
- `GET /api/auth/me` - current account
- `GET /api/auth/providers` - configured OAuth provider status

## Menu
- `GET /api/menu` - public available menu
- `POST /api/menu/categories` - create category; staff roles
- `POST /api/menu` - create dish; staff roles
- `PUT /api/menu/:id` - update dish
- `DELETE /api/menu/:id` - delete dish

## Bookings
- `POST /api/bookings` - public booking request
- `GET /api/bookings` - search/filter; employee roles
- `PATCH /api/bookings/:id` - update status/table

Statuses: `PENDING`, `CONFIRMED`, `REJECTED`, `CANCELLED`, `COMPLETED`.

## Reviews
- `GET /api/reviews` - approved reviews
- `POST /api/reviews` - create review for authenticated users

## Administration
- `GET /api/admin/stats`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id`
- `POST /api/ownership/transfers`
- `POST /api/ownership/transfers/:id/confirm`

Employee changes are written to the audit log.
