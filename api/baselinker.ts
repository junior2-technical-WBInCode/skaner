/**
 * API Proxy do BaseLinker - chroni token API po stronie serwera.
 * POST /api/baselinker
 * Body: { method: string, parameters: object }
 */

const BASELINKER_URL = 'https://api.baselinker.com/connector.php'

export default async function handler(req: any, res: any) {
  // CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  )

  if (req.method === 'OPTIONS') {
    res.status(200).end()
    return
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const token = process.env.BASELINKER_API_TOKEN
  if (!token) {
    res.status(500).json({ error: 'BASELINKER_API_TOKEN not configured' })
    return
  }

  const { method, parameters } = req.body

  if (!method || typeof method !== 'string') {
    res.status(400).json({ error: 'Missing "method" field' })
    return
  }

  // Whitelist dozwolonych metod BaseLinker
  const allowedMethods = [
    'getInventories',
    'getInventoryProductsList',
    'getInventoryProductsData',
    'getInventoryProductsStock',
    'addInventoryProduct',
    'updateInventoryProductsStock',
    'getInventoryWarehouses',
    'getInventoryCategories',
    'getInventoryPriceGroups',
    'getInventoryManufacturers',
    'getInventoryExtraFields',
  ]

  if (!allowedMethods.includes(method)) {
    res.status(403).json({ error: `Method "${method}" is not allowed` })
    return
  }

  try {
    const body = new URLSearchParams()
    body.append('method', method)
    body.append('parameters', JSON.stringify(parameters || {}))

    const response = await fetch(BASELINKER_URL, {
      method: 'POST',
      headers: {
        'X-BLToken': token,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    })

    const data = await response.json()
    res.status(200).json(data)
  } catch (error: any) {
    console.error('BaseLinker API error:', error)
    res.status(502).json({ error: 'BaseLinker API request failed', details: error.message })
  }
}
