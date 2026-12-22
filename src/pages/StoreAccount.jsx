
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function StoreAccount() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    let active = true

    async function loadCustomer() {
      try {
        // 1. Confirm the signed-in user.
        const { data: authData, error: authError } =
          await supabase.auth.getUser()

        if (authError || !authData.user) {
          navigate('/store/login', { replace: true })
          return
        }

        if (!active) return

        setEmail(authData.user.email || '')

        // 2. Retrieve purchases through the secure Edge Function.
        const { data, error: purchasesError } =
          await supabase.functions.invoke('get-store-purchases', {
            method: 'GET',
          })

        if (purchasesError) {
          throw purchasesError
        }

        if (!data?.success) {
          throw new Error(
            data?.error || 'Unable to retrieve purchase history.'
          )
        }

        if (!active) return

        setPurchases(data.purchases || [])
      } catch (err) {
        console.error('Store account error:', err)

        if (active) {
          setError(
            err.message || 'Unable to load your purchase history.'
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadCustomer()

    return () => {
      active = false
    }
  }, [navigate])

  async function handleSignOut() {
    setSigningOut(true)
    setError('')

    const { error: signOutError } =
      await supabase.auth.signOut()

    if (signOutError) {
      setError('Unable to sign out. Please try again.')
      setSigningOut(false)
      return
    }

    navigate('/store/login', { replace: true })
  }

  if (loading) {
    return (
      <main className="store-account">
        <p>Loading your account...</p>
      </main>
    )
  }

  return (
    <main className="store-account">
      <h1>My Digital Store Account</h1>

      <p>Welcome back.</p>
      <p>Email: {email}</p>

      <section>
        <h2>Purchase History</h2>

        {error && <p role="alert">{error}</p>}

        {!error && purchases.length === 0 && (
          <p>You haven't made any purchases yet.</p>
        )}

        {purchases.map((purchase) => (
          <article key={purchase.id}>
            <h3>Order #{purchase.order_number}</h3>

            <p>
              Status: {purchase.status}
            </p>

            <p>
              Total: {purchase.currency} {purchase.total_amount}
            </p>

            <p>
              Date: {new Date(purchase.created_at).toLocaleDateString()}
            </p>

            <h4>Products</h4>

            {purchase.store_order_items?.map((item) => (
              <div key={item.id}>
                <p>{item.product_name}</p>
                <p>Licence: {item.licence_name}</p>
                <p>Quantity: {item.quantity}</p>
                <p>
                  {item.currency} {item.line_total}
                </p>
              </div>
            ))}
          </article>
        ))}
      </section>

      <button onClick={handleSignOut} disabled={signingOut}>
        {signingOut ? 'Signing out...' : 'Sign out'}
      </button>
    </main>
  )
}

export default StoreAccount
