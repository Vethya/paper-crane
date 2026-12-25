import { useState } from 'react'

interface Props {
  user: { name?: string | null; email?: string | null; image?: string | null }
}

/** The user's profile picture, or their initials when there is none. */
export function UserAvatar({ user }: Props) {
  const [failedImage, setFailedImage] = useState<string | null>(null)

  if (user.image && user.image !== failedImage)
    return (
      <img
        src={user.image}
        alt={user.name ?? ''}
        onError={() => setFailedImage(user.image ?? null)}
        className="h-8 w-8 shrink-0 rounded-full object-cover"
      />
    )

  const initials = user.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : (user.email?.[0]?.toUpperCase() ?? '?')
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-app-background">
      {initials}
    </span>
  )
}
