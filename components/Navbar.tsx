'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export type NavLink = { href: string; label: string }

type NavbarProps = {
  links: NavLink[]
  userName: string
  roleLabel: string
}

export default function Navbar({ links, userName, roleLabel }: NavbarProps) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  function isActive(href: string) {
    if (pathname === href) return true
    if (!pathname.startsWith(href + '/')) return false
    // Don't highlight a parent route when a more specific nav link matches
    return !links.some(
      (other) =>
        other.href !== href &&
        other.href.startsWith(href + '/') &&
        (pathname === other.href || pathname.startsWith(other.href + '/'))
    )
  }

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="flex h-16 items-center justify-between px-6 md:grid md:grid-cols-3">
        {/* Wordmark (left) */}
        <div className="flex items-center">
        <Image
        src="/kosmo-wordmark.png"
        alt="KOSMO | Shore Global Initiative"
        width={1200}
        height={230}
        className="-ml-6 h-9 w-auto"
        priority
        />
        </div>

        {/* Links (centre, wide screens) */}
        <nav className="hidden items-stretch justify-center gap-2 self-stretch md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center border-b-2 px-3 text-sm font-medium ${
                isActive(link.href)
                  ? 'border-kosmo-green font-semibold text-kosmo-green-dark'
                  : 'border-transparent text-gray-600 hover:text-kosmo-navy'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* User + sign out (right, wide screens) */}
        <div className="hidden items-center justify-end gap-4 md:flex">
          <div className="text-right leading-tight">
            <p className="text-sm font-semibold text-kosmo-navy">{userName}</p>
            <p className="text-xs text-gray-500">{roleLabel}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="rounded-lg bg-kosmo-green px-3 py-1.5 text-sm font-semibold text-kosmo-navy transition-colors hover:bg-kosmo-green-dark hover:text-white"
          >
            Sign out
          </button>
        </div>

        {/* Menu button (phones) */}
        <button
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
          className="rounded px-3 py-1 text-kosmo-navy md:hidden"
        >
          {open ? '✕' : '☰'}
        </button>
      </div>

      {/* Dropdown (phones) */}
      {open && (
        <div className="border-t border-gray-200 px-6 pb-4 md:hidden">
          <nav className="mt-3 space-y-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive(link.href)
                    ? 'bg-kosmo-green/10 text-kosmo-green-dark'
                    : 'text-kosmo-navy hover:bg-gray-100'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 border-t border-gray-200 pt-3">
            <p className="text-sm font-semibold text-kosmo-navy">{userName}</p>
            <p className="mb-3 text-xs text-gray-500">{roleLabel}</p>
            <button
              onClick={handleSignOut}
              className="w-full rounded-lg bg-kosmo-green px-3 py-2 text-sm font-semibold text-kosmo-navy transition-colors hover:bg-kosmo-green-dark hover:text-white"
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </header>
  )
}