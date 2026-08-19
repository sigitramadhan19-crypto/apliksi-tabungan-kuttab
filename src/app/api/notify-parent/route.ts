import { createClient } from '@/utils/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    // 1. Validate authenticated user (must be a bendahara)
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user is a bendahara
    const { data: treasurer } = await supabase
      .from('treasurers')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (!treasurer) {
      return NextResponse.json(
        { error: 'Forbidden: Only bendahara can trigger notifications' },
        { status: 403 }
      )
    }

    // 2. Get request body
    const body = await request.json()
    const { student_id, nominal, jenis, metode, keterangan } = body

    if (!student_id || !nominal || !jenis || !metode) {
      return NextResponse.json(
        { error: 'Missing required fields: student_id, nominal, jenis, metode' },
        { status: 400 }
      )
    }

    // 3. Get student data
    const { data: student } = await supabase
      .from('students')
      .select('id, nama_lengkap, kelas, rombel')
      .eq('id', student_id)
      .single()

    if (!student) {
      return NextResponse.json(
        { error: 'Student not found' },
        { status: 404 }
      )
    }

    // 4. Get parent data via student_parent relation
    const { data: parentLinks } = await supabase
      .from('student_parent')
      .select('parent_id')
      .eq('student_id', student_id)

    if (!parentLinks || parentLinks.length === 0) {
      return NextResponse.json(
        { message: 'No parents linked to this student, skipping notification' },
        { status: 200 }
      )
    }

    const parentIds = parentLinks.map(link => link.parent_id)
    const { data: parents } = await supabase
      .from('parents')
      .select('id, nama, no_hp')
      .in('id', parentIds)

    if (!parents || parents.length === 0) {
      return NextResponse.json(
        { message: 'No parent data found, skipping notification' },
        { status: 200 }
      )
    }

    // 5. Calculate current balance for the student
    const { data: allTransactions } = await supabase
      .from('transactions')
      .select('jenis, nominal')
      .eq('student_id', student_id)
      .eq('status', 'aktif')

    let saldo = 0
    if (allTransactions) {
      for (const t of allTransactions) {
        if (t.jenis === 'setor') {
          saldo += Number(t.nominal)
        } else if (t.jenis === 'tarik') {
          saldo -= Number(t.nominal)
        }
      }
    }

    // 6. Send WhatsApp message via Fonnte for each parent with a phone number
    const fonnteToken = process.env.FONNTE_TOKEN
    if (!fonnteToken) {
      console.error('FONNTE_TOKEN is not configured')
      return NextResponse.json(
        { error: 'Fonnte Token not configured' },
        { status: 500 }
      )
    }

    const formatRupiah = (num: number) =>
      new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }).format(num)

    const tanggal = new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

    const results: { parent: string; status: string; error?: string }[] = []

    for (const parent of parents) {
      if (!parent.no_hp) {
        results.push({ parent: parent.nama, status: 'skipped', error: 'No phone number' })
        continue
      }

      const message =
        `Assalamualaikum Bapak/Ibu ${parent.nama},\n\n` +
        `Alhamdulillah, ada transaksi tabungan baru untuk ananda *${student.nama_lengkap}*:\n\n` +
        `📋 Jenis: *${jenis === 'setor' ? 'Setor' : 'Penarikan'}*\n` +
        `💰 Nominal: *${formatRupiah(Number(nominal))}*\n` +
        `💳 Metode: *${metode === 'cash' ? 'Tunai (Cash)' : 'Transfer'}*\n` +
        `📅 Tanggal: ${tanggal}\n` +
        (keterangan ? `📝 Keterangan: ${keterangan}\n` : '') +
        `\n💼 Saldo terkini: *${formatRupiah(saldo)}*\n\n` +
        `Terima kasih.\n` +
        `— Bendahara SD Qu Kuttab Zad`

      try {
        const fonnteResponse = await fetch('https://api.fonnte.com/send', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': fonnteToken
          },
          body: JSON.stringify({
            target: parent.no_hp,
            message: message,
            countryCode: '62'
          }),
        })

        const responseData = await fonnteResponse.json().catch(() => ({}))
        console.log("Fonnte Response:", fonnteResponse.status, responseData);

        if (fonnteResponse.ok && responseData.status !== false) {
          results.push({ parent: parent.nama, status: 'sent' })
        } else {
          const errText = responseData.reason || responseData.detail || 'Unknown Fonnte error'
          console.log("Fonnte failed for", parent.nama, errText);
          results.push({ parent: parent.nama, status: 'failed', error: errText })
        }
      } catch (fetchError) {
        console.error("Fonnte fetch error:", fetchError);
        results.push({
          parent: parent.nama,
          status: 'failed',
          error: fetchError instanceof Error ? fetchError.message : 'Unknown error',
        })
      }
    }

    return NextResponse.json({
      message: 'Notification process completed',
      results,
    })
  } catch (error) {
    console.error('Error in notify-parent:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
