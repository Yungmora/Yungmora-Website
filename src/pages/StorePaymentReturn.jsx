
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function StorePaymentReturn() {
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState('checking')
  const [message, setMessage] = useState('Checking your payment with Paystack...')
  const [orderNumber, setOrderNumber] = useState('')
  const [reference, setReference] = useState('')

  const verificationStarted = useRef(false)

  useEffect(() => {
    if (verificationStarted.current) return

    verificationStarted.current = true

    async function verifyPayment() {
      const callbackSearchParams = new URLSearchParams(window.location.search)
      const paymentReference =
        searchParams.get('reference') ||
        searchParams.get('trxref') ||
        callbackSearchParams.get('reference') ||
        callbackSearchParams.get('trxref')

      if (!paymentReference) {
        setStatus('error')
        setMessage(
          'We could not find a payment reference in the return URL. If you completed a payment, please contact us before trying again.'
        )
        return
      }

      setReference(paymentReference)

      try {
        const { error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          throw sessionError
        }

        const isLocalTest =
          window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1'

        const verifyFunction = isLocalTest
          ? 'verify-paystack-test'
          : 'verify-paystack'

        const { data, error } = await supabase.functions.invoke(
          verifyFunction,
          {
            body: {
              reference: paymentReference,
            },
          }
        )

        if (error) {
          console.error('Payment verification request error:', error)
          throw new Error(
            data?.message ||
            'We could not verify your payment right now. Please try again.'
          )
        }

        if (!data?.success) {
          setStatus('unconfirmed')
          setMessage(
            data?.message ||
            'Paystack has not confirmed this payment as successful.'
          )
          return
        }

        setOrderNumber(data.order_number || '')
        setStatus('success')
        setMessage(
          data.message || 'Your payment has been verified successfully.'
        )
      } catch (err) {
        console.error('Store payment return error:', err)
        setStatus('error')
        setMessage(
          err.message ||
          'Something went wrong while checking your payment. Please contact us if you were charged.'
        )
      }
    }

    verifyPayment()
  }, [searchParams])

  return (
    <main className="store-page store-payment-return">
      <section className="store-payment-result">
        {status === 'checking' && (
          <>
            <p className="store-eyebrow">PAYMENT CONFIRMATION</p>
            <h1>Verifying your payment</h1>
            <p>{message}</p>
            <p>Please keep this page open while we check the transaction.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <p className="store-eyebrow">PAYMENT CONFIRMED</p>
            <h1>Thank you for your purchase.</h1>
            <p>{message}</p>

            {orderNumber && (
              <p>
                <strong>Order number:</strong> {orderNumber}
              </p>
            )}

            <p>
              Your payment has been confirmed and your licence entitlement
              has been processed.
            </p>

            <Link className="store-action-button" to="/store/account">
              Go to your store account
            </Link>

            <p>
              If you checked out as a guest, keep your payment reference
              for support enquiries.
            </p>
          </>
        )}

        {status === 'unconfirmed' && (
          <>
            <p className="store-eyebrow">PAYMENT NOT CONFIRMED</p>
            <h1>We couldn't confirm your payment yet.</h1>
            <p role="status">{message}</p>
            <p>
              Do not make another payment immediately if your account may
              already have been charged. Contact us with your reference
              so we can investigate.
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <p className="store-eyebrow">VERIFICATION ISSUE</p>
            <h1>We couldn't complete the verification.</h1>
            <p role="alert">{message}</p>
            <p>
              If Paystack charged you, please contact us before attempting
              another payment.
            </p>
          </>
        )}

        {reference && (
          <p className="store-payment-reference">
            <strong>Payment reference:</strong> {reference}
          </p>
        )}

        {status !== 'checking' && (
          <div className="store-payment-actions">
            <Link to="/store">Return to the store</Link>
            {' · '}
            <Link to="/contact">Contact support</Link>
          </div>
        )}
      </section>
    </main>
  )
}

export default StorePaymentReturn
