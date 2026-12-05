import { networkInterfaces } from 'node:os'

export function getCaptureAddress(request: Request) {
  const host = request.headers.get('host') || ''
  const port = /:(\d+)$/.exec(host)?.[1] || process.env.PORT || '3100'
  const network = Object.values(networkInterfaces()).flat()
  const lab = network.find(address =>
    address?.family === 'IPv4' && /^192\.168\.4\.(?!1$)\d+$/.test(address.address)
  )
  return lab ? `http://${lab.address}:${port}/capture` : process.env.SDART_CAPTURE_URL || ''
}
