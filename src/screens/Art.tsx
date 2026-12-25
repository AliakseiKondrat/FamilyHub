import { memo } from 'react'
import { ART } from '../lib/art'

/** One of our drawings, as tall as the text around it. Plain signs that are not emoji («●», «✦») stay text. */
export const Art = memo(function Art({ g }: { g: string }) {
  const d = ART[g]
  return d ? <svg className="art" viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{ __html: d }} /> : <>{g}</>
})

/** The flame in three colours: outside, middle, heart. */
export const Fire = memo(function Fire({ c: [a, b, c] }: { c: [string, string, string] }) {
  return (
    <svg className="art" viewBox="0 0 64 64" aria-hidden>
      <path d="M35 2C38 14 54 22 54 40C54 53 44 62 32 62C20 62 10 53 10 40C10 31 15 26 18 19C20 24 22 27 26 28C24 18 28 8 35 2Z" fill={a} />
      <path d="M35 20C38 29 47 32 47 43C47 53 40 60 32 60C24 60 17 53 17 44C17 38 20 35 22 31C24 35 26 37 29 37C28 30 30 24 35 20Z" fill={b} />
      <path d="M33 37C35 43 40 45 40 51C40 57 36 60 32 60C28 60 24 57 24 51C24 47 26 45 27 43C28 45 29 46 31 46C30 43 31 39 33 37Z" fill={c} />
      <ellipse cx="17" cy="37" rx="2.2" ry="6" fill="#fff" opacity="0.4" transform="rotate(16 17 37)" />
    </svg>
  )
})
