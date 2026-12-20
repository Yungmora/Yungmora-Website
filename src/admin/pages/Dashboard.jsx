
import { useState } from 'react'
import { supabase } from '../../lib/supabase'

function Dashboard() {
  const [result, setResult] = useState('')
  const [testing, setTesting] = useState(false)

  async function testAdminAccess() {
    setTesting(true)
    setResult('Testing administrator permissions...')

    const testKey = `security-test-${Date.now()}`

    try {
      const { data, error } = await supabase
        .from('site_settings')
        .insert({
          setting_key: testKey,
          setting_value: { test: true },
          description: 'Temporary security test'
        })
        .select()
        .single()

      if (error) throw error

      const { error: updateError } = await supabase
        .from('site_settings')
        .update({ setting_value: { test: true, updated: true } })
        .eq('setting_key', testKey)

      if (updateError) throw updateError

      const { error: deleteError } = await supabase
        .from('site_settings')
        .delete()
        .eq('setting_key', testKey)

      if (deleteError) throw deleteError

      setResult('SUCCESS: Administrator can create, update and delete CMS records.')
    } catch (error) {
      setResult(`FAILED: ${error.message}`)
    } finally {
      setTesting(false)
    }
  }

  return (
    <main className="admin-dashboard">
      <header>
        <p>YUNG MORA CMS</p>
        <h1>Dashboard</h1>
        <p>Welcome to your website management system.</p>
      </header>

      <section className="dashboard-overview">
        <h2>Content Management</h2>
        <p>
          Manage your music, portfolio, media, services,
          homepage content, and client enquiries from here.
        </p>
      </section>
    </main>
  )
}

export default Dashboard
