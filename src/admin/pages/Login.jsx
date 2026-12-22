
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Turnstile } from '@marsidev/react-turnstile'
import { useAuth } from '../context/AuthContext'

function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const captchaRef = useRef(null)

  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!siteKey) {
      setError('CAPTCHA configuration is missing.')
      return
    }

    if (!captchaToken) {
      setError('Please complete the security verification.')
      return
    }

    setSubmitting(true)

    try {
      const { error } = await signIn(
        email,
        password,
        captchaToken
      )

      if (error) {
        setError(error.message)
        return
      }

      navigate('/admin', { replace: true })
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
      setCaptchaToken('')
      captchaRef.current?.reset()
    }
  }

  return (
    <main className="admin-login">
      <div className="admin-login-card">
        <h1>YUNG MORA</h1>
        <p>Administrator Login</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="admin-email">Email address</label>
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {siteKey ? (
            <Turnstile
              ref={captchaRef}
              siteKey={siteKey}
              onSuccess={(token) => {
                setCaptchaToken(token)
                setError('')
              }}
              onExpire={() => setCaptchaToken('')}
              onError={() => {
                setCaptchaToken('')
                setError('Security verification failed. Please try again.')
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
            disabled={submitting || !captchaToken || !siteKey}
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  )
}

export default Login
