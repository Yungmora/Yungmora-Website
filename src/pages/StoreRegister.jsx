
import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Turnstile } from '@marsidev/react-turnstile'
import { supabase } from '../lib/supabase'

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY

function StoreRegister() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)

  const captchaRef = useRef(null)

  function resetCaptcha() {
    setCaptchaToken('')
    captchaRef.current?.reset()
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.')
      return
    }

    if (!captchaToken) {
      setError('Please complete the CAPTCHA verification.')
      return
    }

    setSubmitting(true)

    try {
      const { data, error: registerError } =
        await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
            emailRedirectTo: window.location.origin,
            captchaToken,
          },
        })

      if (registerError) {
        setError(registerError.message)
        return
      }

      if (data.session) {
        await supabase.auth.signOut()
      }

      setSuccess(
        'Registration successful! Please check your email for a verification link before signing in.'
      )

      setFullName('')
      setPassword('')
      setConfirmPassword('')

    } catch (err) {
      console.error('Store registration error:', err)
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
      resetCaptcha()
    }
  }

  async function handleResend() {
    setError('')
    setSuccess('')

    if (!email.trim()) {
      setError('Enter your registered email address first.')
      return
    }

    if (!captchaToken) {
      setError('Please complete the CAPTCHA verification first.')
      return
    }

    setResending(true)

    try {
      const { error: resendError } =
        await supabase.auth.resend({
          type: 'signup',
          email: email.trim(),
          options: {
            emailRedirectTo: window.location.origin,
            captchaToken,
          },
        })

      if (resendError) {
        setError(resendError.message)
        return
      }

      setSuccess(
        'If this email has a pending signup, a fresh verification email has been requested. Check your inbox and spam folder.'
      )

    } catch (err) {
      console.error('Resend verification error:', err)
      setError(
        'Unable to request a new verification email. Please try again.'
      )
    } finally {
      setResending(false)
      resetCaptcha()
    }
  }

  return (
    <main className="store-register">
      <div className="store-register-card">
        <h1>Create Your Store Account</h1>

        <p>
          Use the same email you used at guest checkout. After verifying your
          email and signing in, eligible guest purchases will appear in your
          account.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="register-name">
            Full name
          </label>

          <input
            id="register-name"
            type="text"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            autoComplete="name"
            required
          />

          <label htmlFor="register-email">
            Email address
          </label>

          <input
            id="register-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="register-password">
            Password
          </label>

          <input
            id="register-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />

          <label htmlFor="confirm-password">
            Confirm password
          </label>

          <input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            minLength={8}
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
                setError('CAPTCHA verification failed. Please try again.')
              }}
            />
          ) : (
            <p role="alert">
              CAPTCHA configuration is missing.
            </p>
          )}

          {error && <p role="alert">{error}</p>}

          {success && <p role="status">{success}</p>}

          <button
            type="submit"
            disabled={submitting || !siteKey || !captchaToken}
          >
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p>Already registered but haven't verified your email?</p>

        <button
          type="button"
          onClick={handleResend}
          disabled={resending || !siteKey || !captchaToken}
        >
          {resending ? 'Requesting email...' : 'Resend verification email'}
        </button>

        <p>
          Already registered? <Link to="/store/login">Sign in</Link>
        </p>
      </div>
    </main>
  )
}

export default StoreRegister
