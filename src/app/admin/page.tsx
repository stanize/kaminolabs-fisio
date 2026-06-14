import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import AdminPanel from './AdminPanel'
import Link from 'next/link'

async function login(formData: FormData) {
  'use server'

  const username = formData.get('username')
  const password = formData.get('password')

  if (
    username === process.env.ADMIN_USERNAME &&
    password === process.env.ADMIN_PASSWORD
  ) {
    const cookieStore = await cookies()  // 👈 await first
    cookieStore.set('admin_auth', 'true', { httpOnly: true })
    redirect('/admin')
  } else {
    redirect('/admin?error=1')
  }
}


async function logout() {
  'use server'
  const cookieStore = await cookies()  // 👈 await first
  cookieStore.delete('admin_auth')
  redirect('/admin')
}

export const metadata = { title: 'Admin' }

export default async function AdminPage({
  searchParams,
}: {
  searchParams: { error?: string }
}) {
  const cookieStore = await cookies()       // 👈 await cookies()
  const isAuthenticated = cookieStore.get('admin_auth')?.value === 'true'


  if (isAuthenticated) {
    return (
      <div>
        <form action={logout} className="flex justify-end p-4">
          <button type="submit" className="text-sm text-gray-500 hover:text-red-500">
            Logout
          </button>
        </form>
        <AdminPanel />
      </div>
    )
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-bold">Admin Login</h1>

      {searchParams.error && (
        <p className="text-red-500 text-sm">Invalid credentials</p>
      )}

      <form action={login} className="flex flex-col gap-3 w-64">
        <input
          name="username"
          type="text"
          placeholder="Username"
          className="border rounded px-3 py-2"
        />
        <input
          name="password"
          type="password"
          placeholder="Password"
          className="border rounded px-3 py-2"
        />
        <button
          type="submit"
          className="bg-gray-800 text-white rounded px-4 py-2 hover:bg-gray-900"
        >
          Login
        </button>
      </form>

        <Link href="/" className="text-sm text-gray-500 hover:text-blue-500">
      ← Back to Home
      </Link>

    </main>
  )
}