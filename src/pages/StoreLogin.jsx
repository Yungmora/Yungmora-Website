
import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Turnstile } from '@marsidev/react-turnstile'
import { supabase } from '../lib/supabase'

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY

function StoreLogin() {
  const navigate = useNavigate()
  const captchaRef = useRef(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')

    if (!captchaToken) {
      setError('Please complete the CAPTCHA verification.')
      return
    }

    setSubmitting(true)

    try {
      // 1. Authenticate the customer.
      const { error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
          options: {
            captchaToken,
          },
        })

      if (loginError) {
        setError(loginError.message)
        return
      }

      // 2. Verify the customer through the Edge Function.
      const { data, error: verificationError } =
        await supabase.functions.invoke('verify-store-customer')

      if (verificationError || !data?.success) {
        let message =
          'This account is not registered for the Digital Store.'

        try {
          const response = verificationError?.context
          const result = response
            ? await response.clone().json()
            : null

          if (result?.error) {
            message = result.error
          }
        } catch {
          // Retain the default error message.
        }

        setError(message)
        return
      }

      // 3. Redirect verified customers to their account.
      navigate('/store', { replace: true })

    } catch (err) {
      console.error('Store login error:', err)
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
      setCaptchaToken('')
      captchaRef.current?.reset()
    }
  }

  return (
    <main className="store-login">
      <div className="store-login-card">
        <h1>Digital Store</h1>
        <p>Sign in to access your purchases.</p>
        <p>
          Purchased as a guest?{' '}
          <Link to="/store/register">
            Create an account with the same email you used at checkout
          </Link>
          . Verify that email to access eligible purchases.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="store-email">
            Email address
          </label>

          <input
            id="store-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="store-password">
            Password
          </label>

          <input
            id="store-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />

          {siteKey ? (
            <Turnstile
              ref={captchaRef}
              siteKey={siteKey}
              onSuccess={(token) => setCaptchaToken(token)}
              onExpire={() => setCaptchaToken('')}
              onError={() => {
                setCaptchaToken('')
                setError('CAPTCHA verification failed. Please try again.')
              }}
            />
          ) : (
            <p role="alert">
              CAPTCHA configuration is missing.
            </p>
          )}

          {error && <p role="alert">{error}</p>}

          <button
            type="submit"
            disabled={submitting || !siteKey || !captchaToken}
          >
            {submitting ? 'Verifying...' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  )
}

export default StoreLogin
