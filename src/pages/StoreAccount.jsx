
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './Store.css'

function StoreAccount() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const [downloadingFile, setDownloadingFile] = useState('')
  const [downloadFeedback, setDownloadFeedback] = useState(null)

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

  async function handleDownload(item, file) {
    setDownloadingFile(file.id)
    setDownloadFeedback(null)

    try {
      const { data, error: downloadError } =
        await supabase.functions.invoke('create-download-url', {
          body: {
            entitlement_id: item.entitlement.id,
            product_file_id: file.id,
          },
        })

      if (downloadError) {
        const errorBody = downloadError.context?.json
          ? await downloadError.context.json().catch(() => null)
          : null
        throw new Error(errorBody?.error || downloadError.message)
      }

      if (!data?.success || !data.download_url) {
        throw new Error(data?.error || 'Unable to authorize this download.')
      }

      if (data.download_log_id && data.authorized_at) {
        const authorization = {
          id: data.download_log_id,
          product_file_id: file.id,
          requested_at: data.authorized_at,
          status: 'authorized',
        }

        setPurchases((currentPurchases) =>
          currentPurchases.map((purchase) => ({
            ...purchase,
            store_order_items: (purchase.store_order_items || []).map(
              (purchaseItem) => {
                if (purchaseItem.id !== item.id) {
                  return purchaseItem
                }

                const history = purchaseItem.download_history || []

                return {
                  ...purchaseItem,
                  download_history: history.some(
                    (entry) => entry.id === authorization.id
                  )
                    ? history
                    : [authorization, ...history],
                }
              }
            ),
          }))
        )
      }

      setDownloadFeedback({
        fileId: file.id,
        type: 'success',
        message: 'Temporary download link authorized. Starting file request.',
      })
      window.location.assign(data.download_url)
    } catch (downloadError) {
      console.error('Store download error:', downloadError)
      setDownloadFeedback({
        fileId: file.id,
        type: 'error',
        message:
          downloadError.message ||
          'Unable to start this download. Please try again.',
      })
    } finally {
      setDownloadingFile('')
    }
  }

  if (loading) {
    return (
      <main className="store-page store-account">
        <p>Loading your account...</p>
      </main>
    )
  }

  return (
    <main className="store-page store-account">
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
            <p>
              Payment status: {purchase.payment_status || purchase.status}
            </p>

            <h4>Products</h4>

            {purchase.store_order_items?.map((item) => (
              <div className="store-account-item" key={item.id}>
                <p>{item.product_name}</p>
                <p>Licence: {item.licence_name}</p>
                <p>Quantity: {item.quantity}</p>
                <p>
                  Purchase amount: {item.currency} {item.line_total}
                </p>
                {item.download_unavailable && (
                  <p className="store-download-error" role="status">
                    This purchased package is not yet available for download.
                    Your purchase and licence remain valid.
                  </p>
                )}
                {item.download_eligible && (
                  <>
                    <p>
                      Download links authorized: {item.download_history?.length || 0}
                    </p>
                    {item.download_files?.map((file) => (
                      <div className="store-account-download" key={file.id}>
                        <span>{file.file_label || file.file_name}</span>
                        <button
                          className="store-action-button"
                          type="button"
                          disabled={Boolean(downloadingFile)}
                          onClick={() => handleDownload(item, file)}
                        >
                          {downloadingFile === file.id
                            ? 'Preparing download...'
                            : 'Download'}
                        </button>
                        {downloadFeedback?.fileId === file.id && (
                          <p
                            className={
                              downloadFeedback.type === 'error'
                                ? 'store-download-error'
                                : 'store-download-success'
                            }
                            role={downloadFeedback.type === 'error' ? 'alert' : 'status'}
                          >
                            {downloadFeedback.message}
                          </p>
                        )}
                      </div>
                    ))}
                  </>
                )}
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
