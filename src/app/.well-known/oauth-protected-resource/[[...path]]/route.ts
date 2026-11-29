import { auth } from '@/lib/auth'

// RFC 9728 metadata for the /api/mcp resource. The mcp() plugin builds it when
// Better Auth sees this path, so pass the request through unchanged.
export const GET = (request: Request) => auth.handler(request)
