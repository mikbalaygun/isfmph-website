import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import BoardMemberDetail from '../components/board/BoardMemberDetail'
import NotFoundPage from './NotFoundPage'
import Breadcrumb from '../components/ui/Breadcrumb'
import { fetchBoardMemberBySlug } from '../lib/publicContent'
import type { BoardMemberFull } from '../types'

export default function BoardMemberPage() {
  const { slug } = useParams<{ slug: string }>()
  const [member, setMember] = useState<BoardMemberFull | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    if (!slug) {
      setLoading(false)
      return () => {
        isMounted = false
      }
    }

    fetchBoardMemberBySlug(slug)
      .then((data) => {
        if (isMounted) setMember(data)
      })
      .catch(() => {
        if (isMounted) setMember(null)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [slug])

  if (loading) {
    return <div className="pt-28 pb-24 text-center text-neutral-500">Loading board member...</div>
  }
  if (!member) return <NotFoundPage />

  return (
    <div className="pt-28 pb-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Board', href: '/board' }, { label: member.fullName }]} />
        <BoardMemberDetail member={member} />
      </div>
    </div>
  )
}
